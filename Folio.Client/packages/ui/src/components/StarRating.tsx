import { forwardRef, useCallback } from 'react'
import { labelClass } from './Label'
import { cn } from '../lib/cn'

export interface StarRatingProps {
  label?: string
  value: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
  className?: string
}

const STARS = [1, 2, 3, 4, 5] as const

export const StarRating = forwardRef<HTMLDivElement, StarRatingProps>(function StarRating(
  { label, value, onChange, disabled, className },
  ref,
) {
  const selected = value ? Number.parseInt(value, 10) : null

  const select = useCallback(
    (star: number) => {
      onChange(selected === star ? null : String(star))
    },
    [onChange, selected],
  )

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label ?? 'Rating'}
      className={cn(`flex flex-col gap-1.75 [font-family:var(--ui-font)]`, className)}
    >
      {label && <span className={labelClass}>{label}</span>}
      <div
        className={cn(
          'flex items-center gap-1 rounded-(--ui-radius) border border-(--ui-border) bg-black/30 p-3 [font-family:var(--ui-font)] in-data-[theme=light]:bg-white/90',
          disabled ? 'cursor-not-allowed opacity-50' : '',
        )}
        aria-orientation="horizontal"
      >
        {STARS.map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={selected === star || undefined}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            disabled={disabled}
            className={cn(
              'material-icons shrink-0 text-lg leading-none transition-colors',
              selected !== null && selected >= star
                ? 'text-amber-400'
                : 'text-(--ui-text-muted)',
              disabled
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-pointer hover:text-amber-400',
            )}
            onClick={() => select(star)}
          >
            {selected !== null && selected >= star ? 'star' : 'star_border'}
          </button>
        ))}
      </div>
    </div>
  )
})