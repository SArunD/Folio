import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode
  description?: ReactNode
  error?: string
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, error, id, disabled, className, ...rest },
  ref,
) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const errorId = `${fieldId}-error`

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={fieldId}
        className={cn(
          'inline-flex items-start gap-2 text-[13px]',
          disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
        )}
      >
        <input
          ref={ref}
          id={fieldId}
          type="checkbox"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-px size-[15px] flex-none cursor-pointer accent-(--ui-accent) disabled:cursor-not-allowed"
          {...rest}
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-(--ui-text)">{label}</span>
          {description && (
            <span className="text-xs text-(--ui-text-dim)">{description}</span>
          )}
        </span>
      </label>
      {error && (
        <span id={errorId} className="text-sm text-[#f87171]" role="alert">
          {error}
        </span>
      )}
    </div>
  )
})
