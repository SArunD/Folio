import type { ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Spinner } from './Spinner'
import { cn } from '../lib/cn'

const buttonCVA = cva(
  [
    'ui-btn relative',
    `inline-flex items-center justify-center gap-1.5 font-sans leading-none font-medium`,
    `cursor-pointer rounded-(--ui-radius) border border-transparent tracking-wide select-none`,
    'transition-colors duration-150 ease-out',
    `active:not-disabled:translate-y-px disabled:cursor-not-allowed disabled:opacity-55`,
  ],
  {
    variants: {
      variant: {
        primary: [
          `bg-[#2563eb] text-white shadow-[0_10px_30px_-14px_rgba(37,99,235,0.6)] hover:bg-(--ui-primary-bg-hover)`,
        ],
        secondary: [
          `border-(--ui-border) bg-white/6 text-(--ui-text) hover:bg-white/11`,
          `in-data-[theme=light]:bg-zinc-900/5 in-data-[theme=light]:hover:bg-zinc-900/10`,
        ],
        ghost: [
          `bg-transparent text-(--ui-text-dim) hover:bg-white/6 hover:text-(--ui-text)`,
          'in-data-[theme=light]:hover:bg-zinc-900/6',
        ],
        danger: [
          `bg-red-600 text-white shadow-[0_10px_30px_-14px_rgba(220,38,38,0.55)] hover:bg-red-700`,
        ],
      },
      size: {
        sm: 'px-3.5 py-2 text-sm',
        md: 'px-4.5 py-2.5 text-[15px]',
        lg: 'px-5.5 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonCVA> {
  block?: boolean
  loading?: boolean
  /** Material icon name rendered next to the label. */
  icon?: string
  iconPosition?: 'start' | 'end'
  tooltip?: string
  tooltipAlign?: 'center' | 'end'
}

export function Button({
  variant,
  size,
  block,
  loading = false,
  icon,
  iconPosition = 'start',
  tooltip,
  tooltipAlign = 'center',
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const iconNode = icon ? (
    <span className="material-icons" aria-hidden="true">
      {icon}
    </span>
  ) : null

  return (
    <button
      type={rest.type ?? 'button'}
      className={cn(buttonCVA({ variant, size, className }), block && 'w-full')}
      data-tooltip={tooltip}
      data-tooltip-align={tooltipAlign === 'end' ? 'end' : undefined}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Spinner size="sm" />}
      {!loading && iconPosition === 'start' && iconNode}
      {children}
      {iconPosition === 'end' && iconNode}
    </button>
  )
}
