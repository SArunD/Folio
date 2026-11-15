import { useId, useState, type InputHTMLAttributes } from 'react'
import { IconButton } from './IconButton'
import { cva, type VariantProps } from 'class-variance-authority'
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
  align?: 'left' | 'center' | 'right'
  size?: 'sm' | 'md' | 'lg'
}

export function Input({
  label,
  hint,
  error,
  id,
  type = 'text',
  size,
  align,
  className,
  ...rest
}: InputProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const [revealed, setRevealed] = useState(false)

  const isPassword = type === 'password'
  const inputType = isPassword && revealed ? 'text' : type
  const describedBy = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined

  return (
    <div className={cn(fieldWrapperCVA({ align }), className)}>
      {label && (
        <label
          className="text-[12px] font-medium tracking-widest uppercase text-(--ui-text-dim)"
          htmlFor={fieldId}
        >
          {label}
        </label>
      )}
      <div className="relative flex">
        <input
          id={fieldId}
          className={cn(inputCVA({ size }), isPassword && 'pr-10')}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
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
