import { useSyncExternalStore } from 'react'
import { ApiError } from '@sarund/api'
import { api } from './api'

export interface CurrentUser {
  id: string
  username: string
  email: string
  role: 'User' | 'Admin'
  createdAt: string
}

let currentUser: CurrentUser | null = null
const listeners = new Set<() => void>()

export function setCurrentUser(user: CurrentUser | null) {
  currentUser = user
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useUser() {
  return useSyncExternalStore(
    subscribe,
    () => currentUser,
    () => null,
  )
}

/** @deprecated Use {@link useUser} instead. */
export const useCurrentUser = useUser

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    return await api.method.get<CurrentUser>('/users/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}
