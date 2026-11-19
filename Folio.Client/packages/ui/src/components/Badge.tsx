import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const badgeCVA = cva(
  [
    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5',
    'font-sans [font-family:var(--ui-font)] text-[11px] font-medium leading-none whitespace-nowrap',
  ],
  {
    variants: {
      tone: {
        neutral:
          'border-zinc-400/30 bg-zinc-500/15 text-zinc-300 [[data-theme=light]_&]:text-zinc-600',
        accent:
          'border-indigo-400/30 bg-indigo-500/15 text-indigo-300 [[data-theme=light]_&]:text-indigo-700',
        info:
          'border-sky-400/30 bg-sky-500/15 text-sky-300 [[data-theme=light]_&]:text-sky-700',
        success:
          'border-emerald-400/30 bg-emerald-500/15 text-emerald-300 [[data-theme=light]_&]:text-emerald-700',
        warning:
          'border-amber-400/30 bg-amber-500/15 text-amber-300 [[data-theme=light]_&]:text-amber-700',
        danger:
          'border-rose-400/30 bg-rose-500/15 text-rose-300 [[data-theme=light]_&]:text-rose-700',
      },
      size: {
        sm: 'px-1.5 py-px text-[10px]',
        md: '',
      },
    },
    defaultVariants: {
      tone: 'neutral',
      size: 'md',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeCVA> {
  icon?: string
  dot?: boolean
}

export function Badge({ tone, size, icon, dot, className, children, ...rest }: BadgeProps) {
  return (
    <span className={cn(badgeCVA({ tone, size }), className)} {...rest}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {icon && (
        <span className="material-icons text-[13px] leading-none" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}
