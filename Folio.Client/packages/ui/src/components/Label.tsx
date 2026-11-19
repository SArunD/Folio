import type { LabelHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

export const labelClass =
  'font-sans [font-family:var(--ui-font)] text-[12px] font-medium tracking-widest uppercase text-(--ui-text-dim)'

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
}

export function Label({ required, className, children, ...rest }: LabelProps) {
  return (
    <label className={cn(labelClass, className)} {...rest}>
      {children}
      {required && (
        <span className="ml-0.5 text-red-400" aria-hidden="true">
          *
        </span>
      )}
    </label>
  )
}
