import { createServer } from 'node:http'
import { config } from './config.js'
import { applyHeaders, clientIp, requestId, sendJson } from './core/http.js'
import { RateLimiter } from './core/rate-limit.js'
import { MongoDatabase } from './database/mongo.js'
import { AccountRepository } from './repositories/account-repository.js'
import { AwardsRepository } from './repositories/awards-repository.js'
import { PlayerRepository } from './repositories/player-repository.js'
import { SessionRepository } from './repositories/session-repository.js'
import { TeamPageRepository } from './repositories/team-page-repository.js'
import { TeamRepository } from './repositories/team-repository.js'
import { VerifySessionRepository } from './repositories/verify-session-repository.js'
import { Router } from './router.js'
import { AuthService } from './services/auth-service.js'
import { LeaderboardService } from './services/leaderboard-service.js'
import { PlayerService } from './services/player-service.js'
import { SeasonService } from './services/season-service.js'
import { TeamService } from './services/team-service.js'

const mongo = new MongoDatabase()
await mongo.connect()

const playerRepository = new PlayerRepository(mongo)
const teamRepository = new TeamRepository(mongo)
const accountRepository = new AccountRepository(mongo)
const sessionRepository = new SessionRepository(mongo)
const verifySessionRepository = new VerifySessionRepository(mongo)
const teamPageRepository = new TeamPageRepository(mongo)
const awardsRepository = new AwardsRepository(mongo)

await Promise.all([
  accountRepository.ensureIndexes(),
  sessionRepository.ensureIndexes(),
  verifySessionRepository.ensureIndexes(),
  teamPageRepository.ensureIndexes(),
])

const playerService = new PlayerService(playerRepository, awardsRepository, accountRepository)
const teamService = new TeamService(teamRepository, playerRepository, awardsRepository, teamPageRepository)
const leaderboardService = new LeaderboardService(playerRepository, teamRepository, teamService)
const seasonService = new SeasonService(mongo)
const authService = new AuthService(
  accountRepository,
  sessionRepository,
  verifySessionRepository,
  playerRepository,
)
const router = new Router(
  mongo,
  playerService,
  teamService,
  leaderboardService,
  seasonService,
  authService,
  sessionRepository,
  accountRepository,
  awardsRepository,
  teamPageRepository,
  teamRepository,
)
const limiter = new RateLimiter(config.rateLimit, 60000)

const server = createServer(async (req, res) => {
  const id = requestId(req)
  applyHeaders(req, res, id)
  const rate = limiter.consume(clientIp(req))
  res.setHeader('X-RateLimit-Limit', String(config.rateLimit))
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining))
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(rate.resetAt / 1000)))
  if (!rate.allowed) {
    sendJson(req, res, 429, { error: 'rate_limited', requestId: id })
    return
  }
  const timeout = setTimeout(() => {
    if (!res.writableEnded) sendJson(req, res, 504, { error: 'request_timeout', requestId: id })
  }, config.requestTimeoutMs)
  try {
    await router.route(req, res)
  } catch {
    if (!res.writableEnded) sendJson(req, res, 500, { error: 'internal_error', requestId: id })
  } finally {
    clearTimeout(timeout)
  }
})

server.requestTimeout = config.requestTimeoutMs + 1000
server.headersTimeout = config.requestTimeoutMs + 2000
server.keepAliveTimeout = 5000
server.listen(config.port, config.host)

async function shutdown(): Promise<void> {
  server.close()
  await mongo.close()
}

process.once('SIGINT', () => void shutdown().finally(() => process.exit(0)))
process.once('SIGTERM', () => void shutdown().finally(() => process.exit(0)))
