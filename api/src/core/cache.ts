interface CacheEntry<V> {
  value: V
  expiresAt: number
  touchedAt: number
}

export class AsyncCache<V> {
  private readonly values = new Map<string, CacheEntry<V>>()
  private readonly pending = new Map<string, Promise<V>>()

  constructor(private readonly maxEntries: number) {}

  async get(key: string, ttlMs: number, loader: () => Promise<V>): Promise<V> {
    const now = Date.now()
    const current = this.values.get(key)
    if (current && current.expiresAt > now) {
      current.touchedAt = now
      return current.value
    }
    const inflight = this.pending.get(key)
    if (inflight) return inflight
    const promise = loader()
      .then((value) => {
        this.values.set(key, { value, expiresAt: Date.now() + ttlMs, touchedAt: Date.now() })
        this.trim()
        return value
      })
      .finally(() => this.pending.delete(key))
    this.pending.set(key, promise)
    return promise
  }

  delete(prefix: string): void {
    for (const key of this.values.keys()) {
      if (key.startsWith(prefix)) this.values.delete(key)
    }
  }

  size(): number {
    return this.values.size
  }

  private trim(): void {
    if (this.values.size <= this.maxEntries) return
    const expiredBefore = Date.now()
    for (const [key, entry] of this.values) {
      if (entry.expiresAt <= expiredBefore) this.values.delete(key)
    }
    if (this.values.size <= this.maxEntries) return
    const ordered = [...this.values.entries()].sort((a, b) => a[1].touchedAt - b[1].touchedAt)
    const overflow = this.values.size - this.maxEntries
    for (let i = 0; i < overflow; i += 1) {
      const item = ordered[i]
      if (item) this.values.delete(item[0])
    }
  }
}
