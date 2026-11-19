import { cva } from 'class-variance-authority'

export const fieldControlCVA = cva(
  [
    'w-full font-sans outline-none',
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

export type FieldSize = 'sm' | 'md' | 'lg'
