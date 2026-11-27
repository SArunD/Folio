import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const spinnerCVA = cva(
  `inline-block flex-none animate-spin rounded-full border-current border-t-transparent motion-reduce:animate-none`,
  {
    variants: {
      size: {
        sm: 'size-3.5 border-2',
        md: 'size-5 border-2',
        lg: 'size-7 border-[3px]',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
)

export interface SpinnerProps extends VariantProps<typeof spinnerCVA> {
  className?: string
  label?: string
}

export function Spinner({ size, className, label }: SpinnerProps) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      className={cn(spinnerCVA({ size }), className)}
    >
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}
