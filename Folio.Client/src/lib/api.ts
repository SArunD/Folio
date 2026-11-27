import { createApi, createQueryClient, createQuery } from '@sarund/api'

export const queryClient = createQueryClient()

let refreshing: Promise<boolean> | null = null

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
