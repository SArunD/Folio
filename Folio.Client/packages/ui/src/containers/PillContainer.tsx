import type { Key, ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface PillContainerProps<T> {
  items: readonly T[]
  getKey: (item: T) => Key
  renderAvatar: (item: T) => ReactNode
  renderContent: (item: T) => ReactNode
  renderActions?: (item: T) => ReactNode
  renderTrailing?: (item: T) => ReactNode
  className?: string
}

export function PillContainer<T>({
  items,
  getKey,
  renderAvatar,
  renderContent,
  renderActions,
  renderTrailing,
  className,
}: PillContainerProps<T>) {
  return (
    <ul className={cn('grid grid-cols-1 gap-3 md:grid-cols-2', className)}>
      {items.map((item) => {
        const actions = renderActions?.(item)
        const trailing = renderTrailing?.(item)

        return (
          <li key={getKey(item)} className="min-w-0">
            <div className="group flex min-h-18 min-w-0 items-center gap-3 rounded-full border border-(--ui-border) bg-(--ui-surface) px-3 py-2.5 shadow-(--ui-card-shadow) transition-[border-color,background-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-(--ui-accent)/45 hover:bg-(--ui-surface-solid) hover:shadow-lg motion-reduce:transform-none">
              {renderAvatar(item)}
              <div className="min-w-0 flex-1">{renderContent(item)}</div>
              {trailing ? <div className="flex flex-none items-center">{trailing}</div> : null}
              {actions ? (
                <div className="flex flex-none items-center justify-center gap-0.5 self-center rounded-full border border-transparent bg-black/4 p-0.5 transition-colors group-hover:border-(--ui-border) group-hover:bg-black/8 in-data-[theme=light]:bg-white/35 in-data-[theme=light]:group-hover:bg-white/70">
                  {actions}
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
