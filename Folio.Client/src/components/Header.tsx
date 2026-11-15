import { IconButton, useTheme } from '@sarund/ui'
import { SquareLibraryIcon } from './SquareLibraryIcon'

export function Header() {
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'Light' : 'Dark'

  return (
    <header className="relative z-2 flex items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.1)] px-4 py-1.5 backdrop-blur-[8px] in-data-[theme=light]:border-[rgba(15,23,42,0.12)]">
      <a
        className="inline-flex cursor-pointer items-center gap-2 text-inherit no-underline"
        href="/"
      >
        <SquareLibraryIcon size={20} className="block text-(--ui-accent)" />
        <span className="[font-family:var(--ui-font-signature)] text-base font-normal tracking-[0.01em]">
          Folio
        </span>
      </a>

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
    </header>
  )
}
