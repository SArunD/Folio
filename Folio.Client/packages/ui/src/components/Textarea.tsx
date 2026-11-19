import { useId, type TextareaHTMLAttributes } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { Label } from './Label'
import { cn } from '../lib/cn'
import { fieldControlCVA, type FieldSize } from '../lib/field'

const textareaCVA = fieldControlCVA

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaCVA> {
  label?: string
  hint?: string
  error?: string
  size?: FieldSize
}

export function Textarea({
  label,
  hint,
  error,
  required,
  id,
  size,
  className,
  ...rest
}: TextareaProps) {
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
      <textarea
        id={fieldId}
        className={cn(textareaCVA({ size }), 'min-h-24 resize-y ui-scroll')}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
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
}
