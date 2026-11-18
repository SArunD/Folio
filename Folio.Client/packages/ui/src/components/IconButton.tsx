import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const iconButtonCVA = cva(
  [
    'ui-icon-btn relative',
    'inline-flex flex-none items-center justify-center aspect-square p-0 rounded-full',
    'border border-transparent bg-transparent text-[var(--ui-text-dim)] cursor-pointer select-none',
    'transition-colors duration-150 ease-out',
    'disabled:opacity-55 disabled:cursor-not-allowed hover:text-[var(--ui-text)] hover:bg-white/12',
    '[[data-theme=light]_&]:hover:bg-zinc-900/12',
  ],
  {
    variants: {
      variant: {
        ghost: '',
        outline: 'border-[var(--ui-border)]',
      },
      size: {
        sm: 'w-7 h-7',
        md: 'w-[34px] h-[34px]',
      },
    },
    defaultVariants: {
      variant: 'ghost',
      size: 'md',
    },
  },
)

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof iconButtonCVA> {
  tooltip?: string
  tooltipAlign?: 'center' | 'end'
  'aria-label': string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    variant,
    size,
    tooltip,
    tooltipAlign = 'center',
    className,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={rest.type ?? 'button'}
      className={cn(iconButtonCVA({ variant, size, className }))}
      data-tooltip={tooltip}
      data-tooltip-align={tooltipAlign === 'end' ? 'end' : undefined}
      {...rest}
    />
  )
})
