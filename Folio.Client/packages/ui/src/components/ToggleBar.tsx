import type { ReactNode } from 'react'
import { IconButton, type IconButtonProps } from './IconButton'
import { cn } from '../lib/cn'

export interface ToggleBarProps {
  /** Accessible name for the group, e.g. "Book view". */
  label: string
  children: ReactNode
  className?: string
}

export function ToggleBar({ label, children, className }: ToggleBarProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        `flex items-center gap-1 self-start rounded-full border border-(--ui-border) bg-white/4 p-1 in-data-[theme=light]:bg-zinc-900/4 sm:self-auto`,
        className,
      )}
    >
      {children}
    </div>
  )
}

export interface ToggleBarItemProps extends Omit<IconButtonProps, 'aria-pressed'> {
  active: boolean
}

export function ToggleBarItem({ active, className, ...rest }: ToggleBarItemProps) {
  return (
    <IconButton
      {...rest}
      aria-pressed={active}
      className={cn(
        active && `bg-white/12 text-(--ui-text) in-data-[theme=light]:bg-zinc-900/12`,
        className,
      )}
    />
  )
}
