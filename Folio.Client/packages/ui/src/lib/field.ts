import { cva } from 'class-variance-authority'

export const fieldControlCVA = cva(
  [
    'w-full outline-none',
    `border border-(--ui-border) bg-black/30 [font-family:var(--ui-font)] text-(--ui-text)`,
    'transition-colors duration-150 ease-out',
    'placeholder:text-white/35',
    'focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)]',
    'aria-invalid:border-red-400',
    'in-data-[theme=light]:bg-white/90',
    'in-data-[theme=light]:placeholder:text-zinc-900/40',
  ],
  {
    variants: {
      size: {
        sm: 'rounded-[8px] p-2 text-sm',
        md: 'rounded-(--ui-radius) p-3 text-base',
        lg: 'rounded-(--ui-radius-lg) p-4 text-lg',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  },
)

export type FieldSize = 'sm' | 'md' | 'lg'
