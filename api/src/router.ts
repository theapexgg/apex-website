import type { IncomingMessage, ServerResponse } from 'node:http'
import { intParam, sendJson, textParam } from './core/http.js'
import type { MongoDatabase } from './database/mongo.js'
import type { LeaderboardService } from './services/leaderboard-service.js'
import type { PlayerService } from './services/player-service.js'
import type { SeasonService } from './services/season-service.js'
import type { TeamService } from './services/team-service.js'

export class Router {
  constructor(
    private readonly mongo: MongoDatabase,
    private readonly players: PlayerService,
    private readonly teams: TeamService,
    private readonly leaderboards: LeaderboardService,
    private readonly seasons: SeasonService,
  ) {}

  async route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url || '/', 'http://localhost')
    const path = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }
    if (req.method !== 'GET') {
      sendJson(req, res, 405, { error: 'method_not_allowed' })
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
}
