import { createApi, createQueryClient, createQuery } from '@sarund/api'

export const queryClient = createQueryClient()

let refreshing: Promise<boolean> | null = null

/**
 * Tries the refresh-token endpoint once per wave of 401s. Resolves `true` when
 * a new access token was issued (cookies updated), `false` when the refresh
 * token is expired or revoked.
 */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Use-Cookie': 'true',
    },
  })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })

  return refreshing
}

const method = createApi('/api', { refresh: refreshSession })

export const api = createQuery({ queryClient, method })
