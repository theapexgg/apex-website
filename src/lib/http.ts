import { API_BASE } from '../config'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    readonly body?: unknown,
  ) {
    super(`API ${status} for ${path}`)
  }
}

class ApiClient {
  private readonly inflight = new Map<string, Promise<unknown>>()

  async get<T>(path: string, opts?: { credentials?: RequestCredentials }): Promise<T> {
    const key = `GET:${path}:${opts?.credentials || 'omit'}`
    const pending = this.inflight.get(key)
    if (pending) return pending as Promise<T>
    const request = this.request<T>('GET', path, undefined, opts?.credentials).finally(() =>
      this.inflight.delete(key),
    )
    this.inflight.set(key, request)
    return request
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body, 'include')
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body, 'include')
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    credentials: RequestCredentials = 'omit',
  ): Promise<T> {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        mode: 'cors',
        credentials,
      })
      let parsed: unknown = null
      const text = await response.text()
      if (text) {
        try {
          parsed = JSON.parse(text)
        } catch {
          parsed = text
        }
      }
      if (!response.ok) throw new ApiError(response.status, path, parsed)
      return parsed as T
    } finally {
      window.clearTimeout(timeout)
    }
  }
}

export const apiClient = new ApiClient()
