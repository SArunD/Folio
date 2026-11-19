import type { FormHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { Label, labelClass } from '../components/Label'
import { cn } from '../lib/cn'

export function Form({ className, ...rest }: FormHTMLAttributes<HTMLFormElement>) {
  return (
    <form
      className={cn('flex flex-col gap-3.5 font-sans [font-family:var(--ui-font)]', className)}
      {...rest}
    />
  )
}

export interface FormRowProps extends HTMLAttributes<HTMLDivElement> {
  columns?: 2 | 3
}

export function FormRow({ columns = 2, className, ...rest }: FormRowProps) {
  return (
    <div
      className={cn(
        'grid gap-3',
        columns === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2',
        className,
      )}
      {...rest}
    />
  )
}

export interface FormFieldProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode
  htmlFor?: string
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
  ...rest
}: FormFieldProps) {
  return (
    <div
      className={cn('flex flex-col gap-[7px] font-sans [font-family:var(--ui-font)]', className)}
      {...rest}
    >
      {label && htmlFor ? (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      ) : label ? (
        <span className={labelClass}>
          {label}
          {required && (
            <span className="ml-0.5 text-red-400" aria-hidden="true">
              *
            </span>
          )}
        </span>
      ) : null}
      {children}
      {error ? <FormError>{error}</FormError> : hint ? <FormHint>{hint}</FormHint> : null}
    </div>
  )
}

export function FormHint({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('m-0 text-sm text-(--ui-text-dim)', className)} {...rest} />
  )
}

export function FormError({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('m-0 text-sm text-[#f87171]', className)} role="alert" {...rest} />
  )
}

export function FormSuccess({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('m-0 text-sm text-[#4ade80] [[data-theme=light]_&]:text-emerald-600', className)}
      role="status"
      {...rest}
    />
  )
}

export function FormActions({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-end gap-2', className)}
      {...rest}
    />
  )
}
