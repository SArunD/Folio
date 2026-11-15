import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const cardCVA = cva(
  [
    'font-sans rounded-[var(--ui-radius-lg)] backdrop-blur-[18px] bg-opacity-72 select-none',
    '[font-family:var(--ui-font)] text-[var(--ui-text)] bg-[var(--ui-surface)] border border-[var(--ui-border)]',
    'shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] [backdrop-filter:blur(18px)]',
  ],
  {
    variants: {
      variant: {
        default: '',
        elevated: 'shadow-[0_40px_100px_-30px_rgba(0,0,0,0.95)]',
        ghost: 'bg-transparent border-dashed shadow-none',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface CardProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardCVA> {}

export function Card({ variant, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(cardCVA({ variant }), className)}
      {...rest}
    />
  )
}
