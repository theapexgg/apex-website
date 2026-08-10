import { MongoClient, type Db } from 'mongodb'
import { config } from '../config.js'

export class MongoDatabase {
  private readonly client: MongoClient
  private dbValue: Db | null = null
  private connected = false

  constructor() {
    this.client = new MongoClient(config.mongoUri, {
      maxPoolSize: 30,
      minPoolSize: 2,
      maxIdleTimeMS: 60000,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    })
  }

  async connect(): Promise<void> {
    await this.client.connect()
    this.dbValue = this.client.db(config.database)
    await this.dbValue.command({ ping: 1 })
    this.connected = true
  }

  db(): Db {
    if (!this.dbValue) throw new Error('MongoDB is not connected')
    return this.dbValue
  }

  /** Open another database on the same client (e.g. NetworkCore). */
  dbNamed(name: string): Db {
    if (!this.connected) throw new Error('MongoDB is not connected')
    return this.client.db(name)
  }

  async ping(): Promise<boolean> {
    try {
      await this.db().command({ ping: 1 })
      return true
    } catch {
      return false
    }
  }

  async close(): Promise<void> {
    await this.client.close()
    this.dbValue = null
    this.connected = false
  }
}
