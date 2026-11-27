import type { HTMLAttributes, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const softTone = {
  neutral:
    'border-zinc-400/30 bg-zinc-500/15 text-zinc-300 [[data-theme=light]_&]:text-zinc-600',
  accent:
    'border-indigo-400/30 bg-indigo-500/15 text-indigo-300 [[data-theme=light]_&]:text-indigo-700',
  info: 'border-sky-400/30 bg-sky-500/15 text-sky-300 [[data-theme=light]_&]:text-sky-700',
  success:
    'border-emerald-400/30 bg-emerald-500/15 text-emerald-300 [[data-theme=light]_&]:text-emerald-700',
  warning:
    'border-amber-400/30 bg-amber-500/15 text-amber-300 [[data-theme=light]_&]:text-amber-700',
  danger:
    'border-rose-400/30 bg-rose-500/15 text-rose-300 [[data-theme=light]_&]:text-rose-700',
} as const

const solidTone = {
  neutral: 'border-zinc-600/80 bg-zinc-700 text-white shadow-sm',
  accent: 'border-indigo-500/80 bg-indigo-600 text-white shadow-sm',
  info: 'border-sky-500/80 bg-sky-600 text-white shadow-sm',
  success: 'border-emerald-500/80 bg-emerald-600 text-white shadow-sm',
  warning: 'border-amber-400/80 bg-amber-500 text-amber-950 shadow-sm',
  danger: 'border-rose-500/80 bg-rose-600 text-white shadow-sm',
} as const

const toneClasses = {
  soft: softTone,
  solid: solidTone,
} as const

const pillCVA = cva(
  [
    'ui-pill inline-flex max-w-full items-center justify-center rounded-full border align-middle',
    'font-sans [font-family:var(--ui-font)] font-medium leading-none whitespace-nowrap',
  ],
  {
    variants: {
      size: {
        sm: 'h-5 gap-1 px-2 text-[11px]',
        md: 'h-6 gap-1.5 px-2.5 text-[13px]',
        lg: 'h-7 gap-1.5 px-3 text-sm',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
)

const iconSize = {
  sm: 'text-[12px]',
  md: 'text-[14px]',
  lg: 'text-[16px]',
} as const

const dotSize = {
  sm: 'size-1',
  md: 'size-1.5',
  lg: 'size-1.5',
} as const

export type PillTone = keyof typeof softTone
export type PillVariant = keyof typeof toneClasses

export interface PillProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof pillCVA> {
  /** Semantic color. */
  tone?: PillTone
  /** Fill style. `soft` is translucent; `solid` is opaque. */
  variant?: PillVariant
  /** Material icon name or any custom icon node. */
  icon?: string | ReactNode
  /** Render a small leading status dot. */
  dot?: boolean
}

export function Pill({
  tone = 'neutral',
  variant = 'soft',
  size,
  icon,
  dot,
  className,
  children,
  ...rest
}: PillProps) {
  const resolvedSize = size ?? 'md'

  return (
    <span
      className={cn(pillCVA({ size }), toneClasses[variant][tone], className)}
      {...rest}
    >
      {dot && (
        <span
          className={cn('shrink-0 rounded-full bg-current', dotSize[resolvedSize])}
          aria-hidden="true"
        />
      )}
      {icon != null &&
        (typeof icon === 'string' ? (
          <span
            className={cn(
              'material-icons inline-flex shrink-0 items-center leading-none',
              iconSize[resolvedSize],
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {icon}
          </span>
        ))}
      <span className="inline-flex min-w-0 items-center justify-center">{children}</span>
    </span>
  )
}
