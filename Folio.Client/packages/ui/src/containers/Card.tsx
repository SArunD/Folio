import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'

const cardCVA = cva(
  [
    'ui-card font-sans rounded-[var(--ui-radius-lg)] backdrop-blur-[18px] bg-opacity-72 select-none',
    '[font-family:var(--ui-font)] text-[var(--ui-text)] bg-[var(--ui-surface)] border border-[var(--ui-border)]',
    'shadow-[var(--ui-card-shadow)] [backdrop-filter:blur(18px)]',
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
  return <div className={cn(cardCVA({ variant }), className)} {...rest} />
}

export function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 px-5 pt-5', className)} {...rest} />
}

export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('m-0 text-lg font-medium leading-snug [font-family:var(--ui-font)]', className)}
      {...rest}
    />
  )
}

export function CardDescription({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('m-0 text-sm text-(--ui-text-dim)', className)} {...rest} />
}

export function CardContent({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 py-4', className)} {...rest} />
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-end gap-2 px-5 pt-0 pb-5', className)}
      {...rest}
    />
  )
}
