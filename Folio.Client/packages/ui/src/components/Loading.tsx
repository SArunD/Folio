import { cn } from '../lib/cn'

export type LoadingVariant = 'cards' | 'rows'

const containerClass: Record<LoadingVariant, string> = {
  cards: 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  rows: 'flex flex-col gap-2',
}

const itemClass: Record<LoadingVariant, string> = {
  cards: 'h-75 rounded-(--ui-radius-lg)',
  rows: 'h-14 rounded-(--ui-radius)',
}

export interface LoadingProps {
  /** Accessible label announced to screen readers. */
  label?: string
  /** Number of placeholder blocks to render. */
  count?: number
  /** Shape of the placeholders: card grid or stacked rows. */
  variant?: LoadingVariant
  className?: string
}

export function Loading({
  label = 'Loading…',
  count,
  variant = 'rows',
  className,
}: LoadingProps) {
  const items = count ?? (variant === 'cards' ? 10 : 6)

  return (
    <div className={cn(containerClass[variant], className)}>
      <p className="sr-only" role="status">
        {label}
      </p>
      {Array.from({ length: items }, (_, index) => (
        <div
          key={index}
          className={cn(
            'animate-pulse border border-(--ui-border) bg-white/4 in-data-[theme=light]:bg-zinc-900/4 motion-reduce:animate-none',
            itemClass[variant],
          )}
          aria-hidden="true"
        />
      ))}
    </div>
  )
}
