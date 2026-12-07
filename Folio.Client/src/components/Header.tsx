import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Avatar, IconButton, SideMenu, useTheme, type SideMenuItem } from '@sarund/ui'
import { api } from '../lib/api'
import { setCurrentUser, useUser } from '../lib/auth'
import { SquareLibraryIcon } from './SquareLibraryIcon'

export interface HeaderProps {
  menuItems: SideMenuItem[]
}

export function Header({ menuItems }: HeaderProps) {
  const { theme, toggle } = useTheme()
  const currentUser = useUser()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)
  const next = theme === 'dark' ? 'Light' : 'Dark'

  async function logout() {
    if (loggingOut) return
    setLoggingOut(true)

    try {
      await api.post<void>('/auth/logout', {})
    } catch {
      // The session may already be expired; still send the user to login.
    }

    setCurrentUser(null)
    await navigate({ to: '/login', replace: true })
    setLoggingOut(false)
  }

  return (
    <header className="relative z-2 flex flex-none items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.1)] px-4 py-1.5 backdrop-blur-sm in-data-[theme=light]:border-[rgba(15,23,42,0.12)]">
      <div className="flex items-center gap-2">
        {currentUser && <SideMenu items={menuItems} />}
        <a
          className="inline-flex cursor-pointer items-center gap-2 text-inherit no-underline"
          href="/"
        >
          <SquareLibraryIcon size={20} className="block text-(--ui-accent)" />
          <span className="[font-family:var(--ui-font-signature)] text-base font-normal tracking-[0.01em]">
            Folio
          </span>
        </a>
      </div>

      <div className="flex items-center gap-1">
        <IconButton
          size="sm"
          onClick={toggle}
          aria-label={`${next} Theme`}
          tooltip={`${next} Theme`}
          tooltipAlign="end"
        >
          <span className="material-icons">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </IconButton>

        {currentUser && (
          <IconButton
            size="sm"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Logout"
            tooltip={loggingOut ? 'Logging Out…' : 'Logout'}
            tooltipAlign="end"
          >
            <span className="material-icons">logout</span>
          </IconButton>
        )}

        {currentUser && <Avatar name={currentUser.username} size="sm" />}
      </div>
    </header>
  )
}
