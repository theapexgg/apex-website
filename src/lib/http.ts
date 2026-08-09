import { API_BASE } from '../config'

export class ApiError extends Error {
  constructor(readonly status: number, readonly path: string) {
    super(`API ${status} for ${path}`)
  }
}

class ApiClient {
  private readonly inflight = new Map<string, Promise<unknown>>()

  async get<T>(path: string): Promise<T> {
    const key = `GET:${path}`
    const pending = this.inflight.get(key)
    if (pending) return pending as Promise<T>
    const request = this.request<T>(path).finally(() => this.inflight.delete(key))
    this.inflight.set(key, request)
    return request
  }

  private async request<T>(path: string): Promise<T> {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        mode: 'cors',
        credentials: 'omit',
      })
      if (!response.ok) throw new ApiError(response.status, path)
      return (await response.json()) as T
    } finally {
      window.clearTimeout(timeout)
    }
  }
}

export const apiClient = new ApiClient()
