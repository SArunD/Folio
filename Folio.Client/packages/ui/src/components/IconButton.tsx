import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const iconButtonCVA = cva(
  [
    'ui-icon-btn relative',
    `inline-flex aspect-square flex-none items-center justify-center rounded-full p-0`,
    `cursor-pointer border border-transparent bg-transparent text-(--ui-text-dim) select-none`,
    'transition-colors duration-150 ease-out',
    `hover:bg-white/12 hover:text-(--ui-text) disabled:cursor-not-allowed disabled:opacity-55`,
    'in-data-[theme=light]:hover:bg-zinc-900/12',
  ],
  {
    variants: {
      variant: {
        ghost: '',
        outline: 'border-(--ui-border)',
      },
      size: {
        sm: 'size-7',
        md: 'size-[34px]',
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
