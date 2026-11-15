import { useEffect, useState, type ReactNode } from 'react'
import { ThemeContext, type Theme } from '../hooks/useTheme'

interface ThemeProviderProps {
  children: ReactNode
  storageKey?: string
}

function readInitialTheme(storageKey: string): Theme {
  const stored = localStorage.getItem(storageKey)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function ThemeProvider({ children, storageKey = 'ui-theme' }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => readInitialTheme(storageKey))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(storageKey, theme)
  }, [theme, storageKey])

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
