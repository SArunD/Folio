export class ApiError extends Error {
  status: number
  body: string

  constructor(status: number, body: string) {
    super(`API ${status}: ${body}`)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export interface ApiMethod {
  get: <T>(path: string) => Promise<T>
  post: <T>(path: string, body: unknown) => Promise<T>
  put: <T>(path: string, body: unknown) => Promise<T>
  patch: <T>(path: string, body: unknown) => Promise<T>
  delete: <T>(path: string) => Promise<T>
}

export interface ApiOptions {
  refresh?: () => Promise<boolean>
}

export function createApi(baseUrl = '/api', options: ApiOptions = {}): ApiMethod {
  async function getResponse<T>(
    path: string,
    init?: RequestInit,
    retried = false,
  ): Promise<T> {
    const res = await fetch(
      `${baseUrl}${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Use-Cookie': 'true',
        ...init?.headers,
      },
    })

    if (
      res.status === 401 &&
      !retried &&
      options.refresh &&
      !path.startsWith('/auth/')
    ) {
      const refreshed = await options.refresh().catch(() => false)
      if (refreshed) return getResponse<T>(path, init, true)
    }

    if (!res.ok) throw new ApiError(res.status, await res.text())
    if (res.status === 204) return undefined as T
    return res.json() as Promise<T>
  }

  return {
    get: <T>(path: string) => getResponse<T>(path),
    post: <T>(path: string, body: unknown) => getResponse<T>(path, { method: 'POST', body: JSON.stringify(body) }),
    put: <T>(path: string, body: unknown) => getResponse<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
    patch: <T>(path: string, body: unknown) => getResponse<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: <T>(path: string) => getResponse<T>(path, { method: 'DELETE' }),
  }
}
