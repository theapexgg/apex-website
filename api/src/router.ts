import type { IncomingMessage, ServerResponse } from 'node:http'
import { config } from './config.js'
import { asRecord, asString, readJsonBody } from './core/body.js'
import { clearSessionCookie, parseCookies, SESSION_COOKIE, setSessionCookie } from './core/cookies.js'
import { clientIp, intParam, sendJson, textParam } from './core/http.js'
import { RateLimiter } from './core/rate-limit.js'
import type { MongoDatabase } from './database/mongo.js'
import type { AccountRepository } from './repositories/account-repository.js'
import type { AwardsRepository } from './repositories/awards-repository.js'
import type { SessionRepository } from './repositories/session-repository.js'
import type { TeamPageRepository } from './repositories/team-page-repository.js'
import type { TeamRepository } from './repositories/team-repository.js'
import type { AuthService } from './services/auth-service.js'
import type { AwardsGrantService } from './services/awards-grant-service.js'
import type { LeaderboardService } from './services/leaderboard-service.js'
import type { PlayerService } from './services/player-service.js'
import type { SeasonService } from './services/season-service.js'
import type { TeamService } from './services/team-service.js'
import type { VotePartyService } from './services/vote-party-service.js'

const WRITE_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])

function isBackgroundAllowed(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
    return config.backgroundUrlAllowlist.some((prefix) => url.startsWith(prefix))
  } catch {
    return false
  }
}

export class Router {
  private readonly authLimiter = new RateLimiter(config.authRateLimit, 60_000)
  private readonly registerLimiter = new RateLimiter(config.registerRateLimit, 60_000)

  constructor(
    private readonly mongo: MongoDatabase,
    private readonly players: PlayerService,
    private readonly teams: TeamService,
    private readonly leaderboards: LeaderboardService,
    private readonly seasons: SeasonService,
    private readonly auth: AuthService,
    private readonly sessions: SessionRepository,
    private readonly accounts: AccountRepository,
    private readonly awards: AwardsRepository,
    private readonly teamPages: TeamPageRepository,
    private readonly teamRepo: TeamRepository,
    private readonly awardsGrant: AwardsGrantService,
    private readonly voteParty: VotePartyService,
  ) {}

  async route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url || '/', 'http://localhost')
    const path = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    const method = (req.method || 'GET').toUpperCase()

    if (method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    if (url.pathname === '/health' || url.pathname === '/api/health') {
      sendJson(req, res, 200, {
        ok: await this.mongo.ping(),
        uptimeSeconds: Math.floor(process.uptime()),
        playerCacheEntries: this.players.cacheSize(),
      })
      return
    }

    if (path[0] !== 'api') {
      sendJson(req, res, 404, { error: 'not_found' })
      return
    }

    if (path[1] === 'auth' || path[1] === 'me' || path[1] === 'internal') {
      await this.routeAuth(req, res, method, path, url)
      return
    }

    if (method === 'PATCH' && path[1] === 'teams' && path[3] === 'page' && path.length === 4) {
      await this.patchTeamPage(req, res, path[2] || '')
      return
    }

    if (method !== 'GET') {
      sendJson(req, res, 405, { error: 'method_not_allowed' })
      return
    }

    if (path[1] === 'seasons' && path.length === 2) {
      sendJson(req, res, 200, await this.seasons.list())
      return
    }

    const seasonParam = url.searchParams.get('season')
    const requestedSeason = seasonParam ? intParam(seasonParam, 0, 1, 99) : null
    const resolved =
      requestedSeason && requestedSeason > 0
        ? await this.seasons.resolveSeason(requestedSeason)
        : await this.seasons.resolveSeason(null)

    if (path[1] === 'players' && path[2] === 'search') {
      const query = textParam(url.searchParams.get('q'), 16)
      if (!query) {
        sendJson(req, res, 400, { error: 'invalid_query' })
        return
      }
      const limit = intParam(url.searchParams.get('limit'), 8, 1, 20)
      sendJson(req, res, 200, { results: await this.players.search(query, limit) })
      return
    }
    if (path[1] === 'players' && path.length === 3) {
      const name = textParam(path[2] || null, 16)
      if (!name) {
        sendJson(req, res, 400, { error: 'invalid_player' })
        return
      }
      if (!resolved.isLive) {
        const archived = await this.seasons.archivePlayer(resolved.season, name)
        if (!archived) {
          sendJson(req, res, 404, { error: 'player_not_found' })
          return
        }
        sendJson(req, res, 200, { ...archived, season: resolved.season })
        return
      }
      const profile = await this.players.profile(name)
      if (!profile) {
        sendJson(req, res, 404, { error: 'player_not_found' })
        return
      }
      sendJson(req, res, 200, { ...profile, season: resolved.season })
      return
    }
    if (path[1] === 'players' && path[3] === 'compare' && path.length === 5) {
      const left = textParam(path[2] || null, 16)
      const right = textParam(path[4] || null, 16)
      if (!left || !right) {
        sendJson(req, res, 400, { error: 'invalid_player' })
        return
      }
      const result = await this.players.compare(left, right)
      if (!result) {
        sendJson(req, res, 404, { error: 'player_not_found' })
        return
      }
      sendJson(req, res, 200, result)
      return
    }
    if (path[1] === 'teams' && path.length === 3) {
      const tag = textParam(path[2] || null, 16)
      if (!tag) {
        sendJson(req, res, 400, { error: 'invalid_team' })
        return
      }
      if (!resolved.isLive) {
        const archived = await this.seasons.archiveTeam(resolved.season, tag)
        if (!archived) {
          sendJson(req, res, 404, { error: 'team_not_found' })
          return
        }
        sendJson(req, res, 200, { ...archived, season: resolved.season })
        return
      }
      const team = await this.teams.profile(tag)
      if (!team) {
        sendJson(req, res, 404, { error: 'team_not_found' })
        return
      }
      sendJson(req, res, 200, { ...team, season: resolved.season })
      return
    }
    if (path[1] === 'vote-party' && path.length === 2) {
      sendJson(req, res, 200, await this.voteParty.status())
      return
    }
    if (path[1] === 'leaderboards' && path.length === 2) {
      if (!resolved.isLive) {
        const archived = await this.seasons.archiveLeaderboards(resolved.season)
        if (!archived) {
          sendJson(req, res, 404, { error: 'season_not_found' })
          return
        }
        sendJson(req, res, 200, { ...archived, season: resolved.season })
        return
      }
      sendJson(req, res, 200, { ...(await this.leaderboards.all()), season: resolved.season })
      return
    }
    if (path[1] === 'leaderboards' && path.length === 3) {
      if (!resolved.isLive) {
        sendJson(req, res, 404, { error: 'metric_unavailable_for_archive' })
        return
      }
      const metric = textParam(path[2] || null, 24)
      const limit = intParam(url.searchParams.get('limit'), 25, 1, 100)
      if (!metric) {
        sendJson(req, res, 400, { error: 'invalid_metric' })
        return
      }
      const board = await this.leaderboards.board(metric, limit)
      if (!board) {
        sendJson(req, res, 404, { error: 'unknown_metric' })
        return
      }
      sendJson(req, res, 200, board)
      return
    }
    sendJson(req, res, 404, { error: 'not_found' })
  }

  private async routeAuth(
    req: IncomingMessage,
    res: ServerResponse,
    method: string,
    path: string[],
    url: URL,
  ): Promise<void> {
    const ip = clientIp(req)

    if (path[1] === 'internal' && path[2] === 'website-verify' && method === 'POST') {
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const secret = asString(req.headers['x-api-secret'], 256) || asString(body.secret, 256) || ''
      const code = asString(body.code, 16)
      const uuid = asString(body.uuid, 64)
      const ign = asString(body.ign, 16)
      if (!code || !uuid || !ign) {
        sendJson(req, res, 400, { error: 'invalid_payload' })
        return
      }
      const result = await this.auth.confirmFromGame(code, uuid, ign, secret)
      sendJson(req, res, result.ok ? 200 : result.error === 'unauthorized' ? 401 : 400, result)
      return
    }

    if (path[1] === 'internal' && path[2] === 'discord-link' && method === 'POST') {
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const secret = asString(req.headers['x-api-secret'], 256) || asString(body.secret, 256) || ''
      const discordId = asString(body.discordId, 32)
      const uuid = asString(body.uuid, 64)
      const ign = asString(body.ign, 16)
      if (!discordId || !uuid || !ign) {
        sendJson(req, res, 400, { error: 'invalid_payload' })
        return
      }
      const result = await this.auth.linkDiscordInternal(discordId, uuid, ign, secret)
      sendJson(req, res, result.ok ? 200 : result.error === 'unauthorized' ? 401 : 400, result)
      return
    }

    if (path[1] === 'internal' && path[2] === 'awards' && path[3] === 'sync' && method === 'POST') {
      let body: Record<string, unknown> = {}
      try {
        const raw = await readJsonBody(req)
        body = asRecord(raw) || {}
      } catch {
        // Empty body is fine — secret may come from header only.
        body = {}
      }
      const secret = asString(req.headers['x-api-secret'], 256) || asString(body.secret, 256) || ''
      if (!config.internalApiSecret || secret !== config.internalApiSecret) {
        sendJson(req, res, 401, { error: 'unauthorized' })
        return
      }
      const result = await this.awardsGrant.sync()
      sendJson(req, res, 200, { ok: true, ...result })
      return
    }

    if (path[1] === 'auth' && path[2] === 'discord' && path[3] === 'url' && method === 'GET') {
      if (!config.discordClientId || !config.discordRedirectUri) {
        sendJson(req, res, 503, { error: 'discord_not_configured' })
        return
      }
      const params = new URLSearchParams({
        client_id: config.discordClientId,
        response_type: 'code',
        scope: 'identify',
        redirect_uri: config.discordRedirectUri,
        prompt: 'none',
      })
      sendJson(req, res, 200, {
        url: `https://discord.com/api/oauth2/authorize?${params.toString()}`,
      })
      return
    }

    if (path[1] === 'auth' && path[2] === 'discord' && method === 'POST') {
      if (!this.consumeAuth(ip, res, req)) return
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const code = asString(body.code, 256)
      if (!code) {
        sendJson(req, res, 400, { error: 'missing_code' })
        return
      }
      const result = await this.auth.exchangeDiscordCode(code)
      if (!result.ok) {
        sendJson(req, res, result.error === 'discord_not_linked' ? 404 : 400, result)
        return
      }
      setSessionCookie(res, result.token, config.sessionTtlSeconds)
      sendJson(req, res, 200, { ok: true, uuid: result.uuid, ign: result.ign })
      return
    }

    if (path[1] === 'auth' && path[2] === 'register' && method === 'POST' && path.length === 3) {
      if (!this.consumeRegister(ip, res, req)) return
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const ign = asString(body.ign, 16)
      const turnstileToken = asString(body.turnstileToken, 2048)
      if (!ign) {
        sendJson(req, res, 400, { error: 'invalid_ign' })
        return
      }
      const result = await this.auth.startRegister(ign, turnstileToken, ip)
      sendJson(req, res, result.ok ? 200 : 400, result)
      return
    }

    if (path[1] === 'auth' && path[2] === 'register' && path[4] === 'status' && method === 'GET') {
      const id = textParam(path[3] || null, 64)
      if (!id) {
        sendJson(req, res, 400, { error: 'invalid_id' })
        return
      }
      const result = await this.auth.registerStatus(id)
      sendJson(req, res, result.ok ? 200 : 404, result)
      return
    }

    if (path[1] === 'auth' && path[2] === 'register' && path[4] === 'complete' && method === 'POST') {
      if (!this.consumeAuth(ip, res, req)) return
      const id = textParam(path[3] || null, 64)
      if (!id) {
        sendJson(req, res, 400, { error: 'invalid_id' })
        return
      }
      const result = await this.auth.completeRegisterLogin(id)
      if (!result.ok) {
        sendJson(req, res, 400, result)
        return
      }
      setSessionCookie(res, result.token, config.sessionTtlSeconds)
      sendJson(req, res, 200, { ok: true, uuid: result.uuid, ign: result.ign })
      return
    }

    if (path[1] === 'auth' && path[2] === 'password' && path[3] === 'login' && method === 'POST') {
      if (!this.consumeAuth(ip, res, req)) return
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const ign = asString(body.ign, 16)
      const password = asString(body.password, 128)
      if (!ign || !password) {
        sendJson(req, res, 400, { error: 'invalid_credentials' })
        return
      }
      const result = await this.auth.loginWithPassword(ign, password)
      if (!result.ok) {
        sendJson(req, res, 401, result)
        return
      }
      setSessionCookie(res, result.token, config.sessionTtlSeconds)
      sendJson(req, res, 200, { ok: true, uuid: result.uuid, ign: result.ign })
      return
    }

    if (path[1] === 'auth' && path[2] === 'password' && path[3] === 'set' && method === 'POST') {
      if (!this.consumeAuth(ip, res, req)) return
      const uuid = await this.requireUser(req, res)
      if (!uuid) return
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const password = asString(body.password, 128)
      const currentPassword = asString(body.currentPassword, 128) || undefined
      if (!password) {
        sendJson(req, res, 400, { error: 'weak_password' })
        return
      }
      const result = await this.auth.setPassword(uuid, password, currentPassword)
      sendJson(req, res, result.ok ? 200 : 400, result)
      return
    }

    if (path[1] === 'auth' && path[2] === 'logout' && method === 'POST') {
      const cookies = parseCookies(req)
      const token = cookies[SESSION_COOKIE]
      if (token) await this.sessions.revokeToken(token)
      clearSessionCookie(res)
      sendJson(req, res, 200, { ok: true })
      return
    }

    if (path[1] === 'me' && method === 'GET' && path.length === 2) {
      const uuid = await this.requireUser(req, res)
      if (!uuid) return
      const me = await this.auth.me(uuid)
      if (!me) {
        sendJson(req, res, 401, { error: 'unauthorized' })
        return
      }
      sendJson(req, res, 200, me)
      return
    }

    if (path[1] === 'me' && path[2] === 'awards' && method === 'PATCH') {
      const uuid = await this.requireUser(req, res)
      if (!uuid) return
      const body = asRecord(await this.safeBody(req, res))
      if (!body) return
      const orderRaw = body.awardOrder
      const order = Array.isArray(orderRaw)
        ? orderRaw.filter((v): v is string => typeof v === 'string').map((v) => v.trim()).filter(Boolean).slice(0, 64)
        : []
      const featured =
        body.featuredAwardId === null
          ? null
          : asString(body.featuredAwardId, 64)
      const owned = await this.awards.forPlayer(uuid)
      const ownedIds = new Set(owned.map((a) => a.id))
      if (featured && !ownedIds.has(featured)) {
        sendJson(req, res, 400, { error: 'invalid_featured' })
        return
      }
      for (const id of order) {
        if (!ownedIds.has(id)) {
          sendJson(req, res, 400, { error: 'invalid_award_order' })
          return
        }
      }
      await this.accounts.setAwardPrefs(uuid, order, featured)
      this.players.invalidatePlayerCache()
      sendJson(req, res, 200, { ok: true, awardOrder: order, featuredAwardId: featured })
      return
    }

    if (WRITE_METHODS.has(method) || method === 'GET') {
      sendJson(req, res, 404, { error: 'not_found' })
      return
    }
    sendJson(req, res, 405, { error: 'method_not_allowed' })
  }

  private async patchTeamPage(req: IncomingMessage, res: ServerResponse, tagRaw: string): Promise<void> {
    const uuid = await this.requireUser(req, res)
    if (!uuid) return
    const tag = textParam(tagRaw, 16)
    if (!tag) {
      sendJson(req, res, 400, { error: 'invalid_team' })
      return
    }
    const clan = await this.teamRepo.findByTag(tag)
    if (!clan) {
      sendJson(req, res, 404, { error: 'team_not_found' })
      return
    }
    const role = clan.members?.[uuid]
    const isLeader = role === 'LEADER' || clan.leader === uuid
    if (!isLeader) {
      sendJson(req, res, 403, { error: 'not_leader' })
      return
    }
    const body = asRecord(await this.safeBody(req, res))
    if (!body) return

    let backgroundUrl: string | null | undefined
    if (body.backgroundUrl === null) backgroundUrl = null
    else if (body.backgroundUrl !== undefined) {
      const url = asString(body.backgroundUrl, 512)
      if (!url || !isBackgroundAllowed(url)) {
        sendJson(req, res, 400, { error: 'invalid_background_url' })
        return
      }
      backgroundUrl = url
    }

    let motd: string | null | undefined
    if (body.motd === null) motd = null
    else if (body.motd !== undefined) {
      const text = asString(body.motd, 280)
      if (text === null && typeof body.motd === 'string' && body.motd.trim() === '') motd = null
      else if (text === null) {
        sendJson(req, res, 400, { error: 'invalid_motd' })
        return
      } else motd = text
    }

    let featuredAwardId: string | null | undefined
    if (body.featuredAwardId === null) featuredAwardId = null
    else if (body.featuredAwardId !== undefined) {
      const id = asString(body.featuredAwardId, 64)
      if (!id) {
        sendJson(req, res, 400, { error: 'invalid_featured' })
        return
      }
      const awards = await this.awards.forTeam(tag, (clan as { awards?: unknown }).awards)
      if (!awards.some((a) => a.id === id)) {
        sendJson(req, res, 400, { error: 'invalid_featured' })
        return
      }
      featuredAwardId = id
    }

    const page = await this.teamPages.upsert(tag, {
      ...(backgroundUrl !== undefined ? { backgroundUrl } : {}),
      ...(motd !== undefined ? { motd } : {}),
      ...(featuredAwardId !== undefined ? { featuredAwardId } : {}),
      updatedByUuid: uuid,
    })
    this.teams.invalidateTeamCache(tag)
    sendJson(req, res, 200, { ok: true, page })
  }

  private async requireUser(req: IncomingMessage, res: ServerResponse): Promise<string | null> {
    const cookies = parseCookies(req)
    const token = cookies[SESSION_COOKIE]
    if (!token) {
      sendJson(req, res, 401, { error: 'unauthorized' })
      return null
    }
    const uuid = await this.sessions.findUuidByToken(token)
    if (!uuid) {
      clearSessionCookie(res)
      sendJson(req, res, 401, { error: 'unauthorized' })
      return null
    }
    return uuid
  }

  private async safeBody(req: IncomingMessage, res: ServerResponse): Promise<unknown> {
    try {
      return await readJsonBody(req)
    } catch {
      sendJson(req, res, 400, { error: 'invalid_json' })
      return null
    }
  }

  private consumeAuth(ip: string, res: ServerResponse, req: IncomingMessage): boolean {
    const rate = this.authLimiter.consume(`auth:${ip}`)
    if (rate.allowed) return true
    sendJson(req, res, 429, { error: 'rate_limited' })
    return false
  }

  private consumeRegister(ip: string, res: ServerResponse, req: IncomingMessage): boolean {
    const rate = this.registerLimiter.consume(`reg:${ip}`)
    if (rate.allowed) return true
    sendJson(req, res, 429, { error: 'rate_limited' })
    return false
  }
}
