interface WindowState {
  count: number
  resetAt: number
}

export class RateLimiter {
  private readonly windows = new Map<string, WindowState>()

  constructor(private readonly limit: number, private readonly windowMs: number) {}

  consume(key: string): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now()
    let state = this.windows.get(key)
    if (!state || state.resetAt <= now) {
      state = { count: 0, resetAt: now + this.windowMs }
      this.windows.set(key, state)
    }
    state.count += 1
    if (this.windows.size > 10000) this.sweep(now)
    return {
      allowed: state.count <= this.limit,
      remaining: Math.max(0, this.limit - state.count),
      resetAt: state.resetAt,
    }
  }

  private sweep(now: number): void {
    for (const [key, state] of this.windows) {
      if (state.resetAt <= now) this.windows.delete(key)
    }
  }
}
