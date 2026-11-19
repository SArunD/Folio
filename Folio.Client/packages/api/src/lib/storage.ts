import { useCallback, useState } from 'react'

export type StorageKind = 'local' | 'session'

export interface StorageOptions {
  storage?: StorageKind
}

function getStorage(kind: StorageKind): Storage | null {
  if (typeof window === 'undefined') return null

  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

export function readStored<T>(key: string, options: StorageOptions = {}): T | undefined {
  const storage = getStorage(options.storage ?? 'local')
  if (!storage) return undefined

  try {
    const raw = storage.getItem(key)
    return raw === null ? undefined : (JSON.parse(raw) as T)
  } catch {
    return undefined
  }
}

export function writeStored<T>(key: string, value: T, options: StorageOptions = {}) {
  const storage = getStorage(options.storage ?? 'local')
  if (!storage) return

  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota/serialization failures; the in-memory value still works.
  }
}

export function removeStored(key: string, options: StorageOptions = {}) {
  getStorage(options.storage ?? 'local')?.removeItem(key)
}

export function clearStored(options: StorageOptions = {}) {
  getStorage(options.storage ?? 'local')?.clear()
}

export function useStoredState<T>(
  key: string,
  initial: T | (() => T),
  options: StorageOptions = {},
) {
  const { storage = 'local' } = options
  const [value, setValue] = useState<T>(
    () =>
      readStored<T>(key, { storage }) ??
      (typeof initial === 'function' ? (initial as () => T)() : initial),
  )

  const set = useCallback(
    (next: T | ((current: T) => T)) => {
      setValue((current) => {
        const resolved = typeof next === 'function' ? (next as (value: T) => T)(current) : next
        writeStored(key, resolved, { storage })
        return resolved
      })
    },
    [key, storage],
  )

  return [value, set] as const
}
