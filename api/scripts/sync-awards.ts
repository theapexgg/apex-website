/**
 * One-shot accolade sync: evaluate live + archived season rules into
 * player_awards / team_awards.
 *
 * Usage (from api/):
 *   npx tsx --env-file=.env scripts/sync-awards.ts
 *   node --env-file=.env scripts/sync-awards.mjs
 */
import { MongoDatabase } from '../src/database/mongo.js'
import { AwardsRepository } from '../src/repositories/awards-repository.js'
import { TeamRepository } from '../src/repositories/team-repository.js'
import { AwardsGrantService } from '../src/services/awards-grant-service.js'
import { SeasonService } from '../src/services/season-service.js'

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is required')
  process.exit(1)
}

const mongo = new MongoDatabase()
await mongo.connect()

const seasons = new SeasonService(mongo)
const awards = new AwardsRepository(mongo)
const teams = new TeamRepository(mongo)
const grant = new AwardsGrantService(mongo, seasons, awards, teams)

try {
  const result = await grant.sync()
  console.log(JSON.stringify({ ok: true, ...result }, null, 2))
} catch (error) {
  console.error('awards sync failed', error)
  process.exitCode = 1
} finally {
  await mongo.close()
}
