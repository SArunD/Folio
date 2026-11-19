import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { Label } from './Label'
import { cn } from '../lib/cn'
import { fieldControlCVA, type FieldSize } from '../lib/field'

const selectCVA = fieldControlCVA

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>,
    VariantProps<typeof selectCVA> {
  label?: string
  hint?: string
  error?: string
  size?: FieldSize
  options?: readonly SelectOption[]
  placeholder?: string
  children?: ReactNode
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    required,
    size,
    options,
    placeholder,
    id,
    className,
    disabled,
    children,
    ...rest
  },
  ref,
) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const errorId = `${fieldId}-error`
  const hintId = `${fieldId}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className={cn('flex flex-col gap-[7px] font-sans [font-family:var(--ui-font)]', className)}>
      {label && (
        <Label htmlFor={fieldId} required={required}>
          {label}
        </Label>
      )}
      <div className="relative flex">
        <select
          ref={ref}
          id={fieldId}
          className={cn(
            selectCVA({ size }),
            'ui-select appearance-none cursor-pointer pr-10',
          )}
          required={required}
          disabled={disabled}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          )}
          {options?.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
          {children}
        </select>
        <span
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-(--ui-text-dim)"
          aria-hidden="true"
        >
          <span className="material-icons text-[20px] leading-none" aria-hidden="true">
            expand_more
          </span>
        </span>
      </div>
      {error ? (
        <span id={errorId} className="text-sm text-[#f87171]" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={hintId} className="text-sm text-(--ui-text-dim)">
          {hint}
        </span>
      ) : null}
    </div>
  )
})
