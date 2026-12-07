import type { HTMLAttributes } from 'react'
import { cn } from '../lib/cn'

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'size-7 text-[10px]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
} as const

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '?'
  )
}

export function Avatar({ name, src, size = 'md', className, ...rest }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex flex-none items-center justify-center overflow-hidden rounded-full border border-(--ui-border) bg-(--ui-accent)/12 font-medium text-(--ui-accent)',
        sizeClasses[size],
        className,
      )}
      {...rest}
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  )
}
