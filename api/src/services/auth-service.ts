import { config } from '../config.js'
import { hashPassword, isValidPassword, verifyPassword } from '../core/password.js'
import { verifyTurnstile } from '../core/turnstile.js'
import type { AccountRepository } from '../repositories/account-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { SessionRepository } from '../repositories/session-repository.js'
import type { VerifySessionRepository } from '../repositories/verify-session-repository.js'
import type { WebsiteAccountDocument } from '../types-auth.js'

const IGN_RE = /^[A-Za-z0-9_]{3,16}$/

export class AuthService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly sessions: SessionRepository,
    private readonly verifySessions: VerifySessionRepository,
    private readonly players: PlayerRepository,
  ) {}

  async startRegister(ignRaw: string, turnstileToken: string | null, ip: string) {
    const ign = ignRaw.trim()
    if (!IGN_RE.test(ign)) return { ok: false as const, error: 'invalid_ign' }
    const turnstileOk = await verifyTurnstile(turnstileToken, ip)
    if (!turnstileOk) return { ok: false as const, error: 'turnstile_failed' }

    const player = await this.players.findByName(ign)
    if (!player?.name) return { ok: false as const, error: 'player_not_found' }

    const existing = await this.accounts.findByUuid(player._id)
    if (existing) return { ok: false as const, error: 'already_registered' }

    const session = await this.verifySessions.createPending(player.name, ip)
    return {
      ok: true as const,
      id: session._id,
      code: session.code,
      ign: player.name,
      expiresAt: session.expiresAt,
      realmsOnly: true as const,
      command: `/website ${session.code}`,
      hint: 'Join a Realms server (Teams or Clash) and run the command. Hub cannot verify website accounts.',
    }
  }

  async registerStatus(id: string) {
    const session = await this.verifySessions.findById(id)
    if (!session) return { ok: false as const, error: 'not_found' }
    if (session.status === 'expired' || (session.status === 'pending' && session.expiresAt <= Date.now())) {
      return { ok: true as const, status: 'expired' as const }
    }
    if (session.status === 'pending') {
      return { ok: true as const, status: 'pending' as const, expiresAt: session.expiresAt, code: session.code }
    }
    return {
      ok: true as const,
      status: 'confirmed' as const,
      uuid: session.uuid,
      ign: session.ign,
    }
  }

  async confirmFromGame(code: string, uuid: string, ign: string, secret: string) {
    if (!config.internalApiSecret || secret !== config.internalApiSecret) {
      return { ok: false as const, error: 'unauthorized' }
    }
    const confirmed = await this.verifySessions.confirm(code, uuid, ign)
    if (!confirmed) return { ok: false as const, error: 'invalid_code' }

    const now = Date.now()
    await this.accounts.upsertAccount({
      _id: uuid,
      ign: ign.trim(),
      ignLower: ign.trim().toLowerCase(),
      createdAt: now,
      lastLoginAt: now,
    })
    return { ok: true as const, uuid, ign: ign.trim(), sessionId: confirmed._id }
  }

  async completeRegisterLogin(sessionId: string) {
    const session = await this.verifySessions.findById(sessionId)
    if (!session || session.status !== 'confirmed' || !session.uuid) {
      return { ok: false as const, error: 'not_confirmed' }
    }
    const token = await this.sessions.create(session.uuid)
    await this.accounts.touchLogin(session.uuid)
    return { ok: true as const, token, uuid: session.uuid, ign: session.ign }
  }

  async loginWithPassword(ignRaw: string, password: string) {
    const ign = ignRaw.trim()
    if (!IGN_RE.test(ign) || !password) return { ok: false as const, error: 'invalid_credentials' }
    const account = await this.accounts.findByIgn(ign)
    if (!account?.passwordHash) return { ok: false as const, error: 'invalid_credentials' }
    const valid = await verifyPassword(password, account.passwordHash)
    if (!valid) return { ok: false as const, error: 'invalid_credentials' }
    const token = await this.sessions.create(account._id)
    await this.accounts.touchLogin(account._id)
    return { ok: true as const, token, uuid: account._id, ign: account.ign }
  }

  async setPassword(uuid: string, password: string, currentPassword?: string) {
    if (!isValidPassword(password)) return { ok: false as const, error: 'weak_password' }
    const account = await this.accounts.findByUuid(uuid)
    if (!account) return { ok: false as const, error: 'not_found' }
    if (account.passwordHash) {
      if (!currentPassword || !(await verifyPassword(currentPassword, account.passwordHash))) {
        return { ok: false as const, error: 'invalid_current_password' }
      }
    }
    await this.accounts.setPasswordHash(uuid, await hashPassword(password))
    return { ok: true as const }
  }

  async exchangeDiscordCode(code: string) {
    if (!config.discordClientId || !config.discordClientSecret || !config.discordRedirectUri) {
      return { ok: false as const, error: 'discord_not_configured' }
    }
    const body = new URLSearchParams({
      client_id: config.discordClientId,
      client_secret: config.discordClientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.discordRedirectUri,
    })
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    if (!tokenRes.ok) return { ok: false as const, error: 'discord_token_failed' }
    const tokenJson = (await tokenRes.json()) as { access_token?: string }
    if (!tokenJson.access_token) return { ok: false as const, error: 'discord_token_failed' }

    const meRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    })
    if (!meRes.ok) return { ok: false as const, error: 'discord_user_failed' }
    const me = (await meRes.json()) as { id?: string }
    if (!me.id) return { ok: false as const, error: 'discord_user_failed' }

    const account = await this.accounts.findByDiscordId(me.id)
    if (!account) {
      const linkedPlayer = await this.players.findByDiscordId(me.id)
      if (!linkedPlayer?.name) {
        return {
          ok: false as const,
          error: 'discord_not_linked',
          discordId: me.id,
          hint: 'Link Discord to your Minecraft account first, or register with your IGN.',
        }
      }
      await this.accounts.setDiscordId(linkedPlayer._id, me.id, linkedPlayer.name)
      const token = await this.sessions.create(linkedPlayer._id)
      await this.accounts.touchLogin(linkedPlayer._id)
      return { ok: true as const, token, uuid: linkedPlayer._id, ign: linkedPlayer.name }
    }
    const token = await this.sessions.create(account._id)
    await this.accounts.touchLogin(account._id)
    return { ok: true as const, token, uuid: account._id, ign: account.ign }
  }

  async linkDiscordInternal(discordId: string, uuid: string, ign: string, secret: string) {
    if (!config.internalApiSecret || secret !== config.internalApiSecret) {
      return { ok: false as const, error: 'unauthorized' }
    }
    if (!discordId || !uuid || !ign) return { ok: false as const, error: 'invalid_payload' }
    const account = await this.accounts.setDiscordId(uuid, discordId, ign.trim())
    return { ok: true as const, account }
  }

  async me(uuid: string) {
    const account = await this.accounts.findByUuid(uuid)
    if (!account) return null
    const player = await this.players.findByName(account.ign)
    const clan = player ? await this.players.findClanForPlayer(player._id, account.ign) : null
    const role = clan ? this.players.clanRoleForPlayer(clan, player!._id, account.ign) : null
    const leaderTag =
      role === 'LEADER' && clan ? (clan.tag?.trim() || clan.name?.trim() || null) : null
    return {
      uuid: account._id,
      ign: account.ign,
      discordLinked: Boolean(account.discordId),
      discordId: account.discordId || null,
      hasPassword: Boolean(account.passwordHash),
      awardOrder: account.awardOrder || [],
      featuredAwardId: account.featuredAwardId || null,
      leaderOfTag: leaderTag,
      clan: clan
        ? {
            name: clan.name || '',
            tag: clan.tag || clan.name || '',
            role: role === 'RECRUIT' ? 'MEMBER' : role || 'MEMBER',
          }
        : null,
    }
  }

  publicAccount(account: WebsiteAccountDocument) {
    return {
      uuid: account._id,
      ign: account.ign,
      discordLinked: Boolean(account.discordId),
      hasPassword: Boolean(account.passwordHash),
    }
  }
}
