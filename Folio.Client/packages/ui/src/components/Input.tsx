import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type InvalidEvent } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { IconButton } from './IconButton'
import { cn } from '../lib/cn'

const inputCVA = cva(
  [
    'w-full rounded-[var(--ui-radius)] p-3 text-base font-sans outline-none',
    '[font-family:var(--ui-font)] text-[var(--ui-text)] bg-black/30 border border-[var(--ui-border)]',
    'transition-colors duration-150 ease-out',
    'placeholder:text-white/[0.35]',
    'focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)]',
    'aria-invalid:border-red-400',
    '[[data-theme=light]_&]:bg-white/90',
    '[[data-theme=light]_&]:placeholder:text-zinc-900/40',
  ],
  {
    variants: {
      size: {
        sm: 'p-2 text-sm rounded-[8px]',
        md: 'p-3 text-base rounded-[var(--ui-radius)]',
        lg: 'p-4 text-lg rounded-[var(--ui-radius-lg)]',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
)

const fieldWrapperCVA = cva(
  [
    'flex flex-col gap-[7px] font-sans',
    '[font-family:var(--ui-font)]',
  ],
  {
    variants: {
      align: {
        left: '',
        right: 'items-end',
        center: 'items-center',
      },
    },
    defaultVariants: {
      align: 'left',
    },
  },
)

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, VariantProps<typeof inputCVA> {
  label?: string
  hint?: string
  error?: string
  requiredMessage?: string
  align?: 'left' | 'center' | 'right'
  size?: 'sm' | 'md' | 'lg'
}

export function Input({
  label,
  hint,
  error,
  required,
  requiredMessage = 'This field is required.',
  id,
  type = 'text',
  size,
  align,
  className,
  value,
  defaultValue,
  disabled,
  onChange,
  onInvalid,
  ...rest
}: InputProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const [revealed, setRevealed] = useState(false)
  const [validationAttempted, setValidationAttempted] = useState(false)
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    String(defaultValue ?? ''),
  )

  const isPassword = type === 'password'
  const inputType = isPassword && revealed ? 'text' : type
  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value) : uncontrolledValue
  const isEmpty = currentValue.length === 0
  const showRequiredWarning = Boolean(
    required && !disabled && isEmpty && !error && validationAttempted,
  )
  const warningId = `${fieldId}-required`
  const describedBy = [
    error ? `${fieldId}-error` : null,
    !error && hint ? `${fieldId}-hint` : null,
    showRequiredWarning ? warningId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) setUncontrolledValue(event.target.value)
    onChange?.(event)
  }

  const handleInvalid = (event: InvalidEvent<HTMLInputElement>) => {
    setValidationAttempted(true)

    // The component renders its own required-field warning, so suppress the
    // browser's native bubble only for the case it replaces.
    if (required && event.currentTarget.value.length === 0) {
      event.preventDefault()
    }

    onInvalid?.(event)
  }

  return (
    <div className={cn(fieldWrapperCVA({ align }), className)}>
      {label && (
        <label
          className="text-[12px] font-medium tracking-widest uppercase text-(--ui-text-dim)"
          htmlFor={fieldId}
        >
          {label}
          {required && (
            <span className="ml-0.5 text-red-400" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex">
        <input
          id={fieldId}
          className={cn(inputCVA({ size }), isPassword && 'pr-10')}
          type={inputType}
          required={required}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          aria-required={required || undefined}
          aria-invalid={error || showRequiredWarning ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
          onInvalid={handleInvalid}
          {...rest}
        />
        {isPassword && (
          <IconButton
            size="sm"
            className="absolute inset-y-0 right-2 my-auto flex items-center justify-center"
            aria-label={revealed ? 'Hide Password' : 'Show Password'}
            tooltip={revealed ? 'Hide Password' : 'Show Password'}
            aria-pressed={revealed}
            onClick={() => setRevealed((v) => !v)}
          >
            <span className="material-icons">
              {revealed ? 'visibility_off' : 'visibility'}
            </span>
          </IconButton>
        )}
        {showRequiredWarning && (
          <span id={warningId} className="ui-field-warning" role="alert">
            {requiredMessage}
          </span>
        )}
      </div>
      {error ? (
        <span id={`${fieldId}-error`} className="text-sm text-red-400" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-sm text-(--ui-text-dim)">
          {hint}
        </span>
      ) : null}
    </div>
  )
}
