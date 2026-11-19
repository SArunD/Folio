import type { ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Spinner } from './Spinner'
import { cn } from '../lib/cn'

const buttonCVA = cva(
  [
    'ui-btn relative',
    'inline-flex items-center justify-center gap-1.5 font-sans font-medium leading-none',
    'tracking-wide border border-transparent rounded-[var(--ui-radius)] cursor-pointer select-none',
    'transition-colors duration-150 ease-out',
    'disabled:opacity-55 disabled:cursor-not-allowed active:not-disabled:translate-y-[1px]',
  ],
  {
    variants: {
      variant: {
        primary: [
          'text-white bg-[#2563eb] shadow-[0_10px_30px_-14px_rgba(37,99,235,0.6)] hover:bg-[var(--ui-primary-bg-hover)]',
        ],
        secondary: [
          'text-[var(--ui-text)] bg-white/6 border-[var(--ui-border)] hover:bg-white/11',
          '[[data-theme=light]_&]:bg-zinc-900/[0.05] [[data-theme=light]_&]:hover:bg-zinc-900/[0.1]',
        ],
        ghost: [
          'text-[var(--ui-text-dim)] bg-transparent hover:text-[var(--ui-text)] hover:bg-white/6',
          '[[data-theme=light]_&]:hover:bg-zinc-900/6',
        ],
        danger: [
          'text-white bg-red-600 shadow-[0_10px_30px_-14px_rgba(220,38,38,0.55)] hover:bg-red-700',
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
