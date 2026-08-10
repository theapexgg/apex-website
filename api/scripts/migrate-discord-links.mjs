/**
 * One-time migration: apex-discord verifications.json → website_accounts.
 *
 * Usage (from api/):
 *   node --env-file=.env scripts/migrate-discord-links.mjs ../path/to/verifications.json
 */
import { readFileSync } from 'node:fs'
import { MongoClient } from 'mongodb'

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is required')
  process.exit(1)
}

const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/migrate-discord-links.mjs <verifications.json>')
  process.exit(1)
}

const dbName = process.env.MONGODB_DATABASE || 'apexcore'
const raw = JSON.parse(readFileSync(file, 'utf8'))
const client = new MongoClient(uri)

await client.connect()
const db = client.db(dbName)
const players = db.collection('players')
const accounts = db.collection('website_accounts')

let linked = 0
let skipped = 0
let missing = 0

for (const [discordId, record] of Object.entries(raw)) {
  if (!record || record.status !== 'verified') {
    skipped += 1
    continue
  }
  const ign = String(record.ign || '').trim()
  if (!ign) {
    skipped += 1
    continue
  }

  let uuid = record.minecraftUuid ? String(record.minecraftUuid) : null
  if (!uuid) {
    const player = await players.findOne({ nameLower: ign.toLowerCase() }, { projection: { _id: 1, name: 1 } })
    if (!player) {
      missing += 1
      console.warn(`No player for IGN ${ign} (discord ${discordId})`)
      continue
    }
    uuid = player._id
  }

  const now = Date.now()
  await accounts.updateOne(
    { _id: uuid },
    {
      $set: {
        discordId: String(discordId),
        ign,
        ignLower: ign.toLowerCase(),
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  )
  linked += 1
}

console.log(JSON.stringify({ linked, skipped, missing }, null, 2))
await client.close()
