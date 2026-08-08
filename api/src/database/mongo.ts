import { MongoClient, type Db } from 'mongodb'
import { config } from '../config.js'

export class MongoDatabase {
  private readonly client: MongoClient
  private dbValue: Db | null = null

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
  }

  db(): Db {
    if (!this.dbValue) throw new Error('MongoDB is not connected')
    return this.dbValue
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
  }
}
