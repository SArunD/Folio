import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { AnimationEvent } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './IconButton'
import { cn } from '../lib/cn'

const CLOSE_FALLBACK_MS = 300

export interface SideMenuItem {
  label: string
  icon?: string
  group?: string
  href?: string
  onClick?: () => void
  disabled?: boolean
  active?: boolean
}

export interface SideMenuProps {
  items: SideMenuItem[]
  title?: string
  triggerLabel?: string
  className?: string
}

export function SideMenu({
  items,
  title = 'Menu',
  triggerLabel = 'Open menu',
  className,
}: SideMenuProps) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    const trigger = triggerRef.current
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') requestClose()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      trigger?.focus()
    }
  }, [open])

  function requestClose() {
    setClosing(true)
  }

  useEffect(() => {
    if (!closing) return

    const timer = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
    }, CLOSE_FALLBACK_MS)

    return () => window.clearTimeout(timer)
  }, [closing])

  function finishClose(event: AnimationEvent<HTMLElement>) {
    if (!closing || event.target !== event.currentTarget) return
    setOpen(false)
    setClosing(false)
  }

  function select(item: SideMenuItem) {
    if (item.disabled) return
    item.onClick?.()
    requestClose()
  }

  return (
    <>
      <IconButton
        ref={triggerRef}
        size="sm"
        className={className}
        onClick={() => {
          setClosing(false)
          setOpen(true)
        }}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        tooltip="Menu"
      >
        <span className="material-icons">menu</span>
      </IconButton>

      {(open || closing) &&
        createPortal(
          <div className={`
            ui-side-menu${closing ? ' ui-side-menu--closing' : ''}
          `}>
            <div
              className="ui-side-menu__backdrop"
              onClick={requestClose}
              aria-hidden="true"
            />
            <aside
              id={panelId}
              className="ui-side-menu__panel"
              role="dialog"
              aria-modal="true"
              aria-label={title}
              onAnimationEnd={closing ? finishClose : undefined}
            >
              <header className="ui-side-menu__header">
                <span className="ui-side-menu__title">{title}</span>
                <IconButton
                  ref={closeRef}
                  size="sm"
                  onClick={requestClose}
                  aria-label="Close Menu"
                  tooltip="Close Menu"
                  tooltipAlign="end"
                >
                  <span className="material-icons">close</span>
                </IconButton>
              </header>

              <nav className="ui-side-menu__nav ui-scroll" aria-label={title}>
                {items.map((item, index) => {
                  const content = (
                    <>
                      {item.icon && (
                        <span className="material-icons" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span>{item.label}</span>
                    </>
                  )
                  const showGroup =
                    Boolean(item.group) && item.group !== items[index - 1]?.group

                  const itemNode = item.href ? (
                    <a
                      className={cn(
                        'ui-side-menu__item',
                        item.active && 'ui-side-menu__item--active',
                      )}
                      href={item.href}
                      aria-current={item.active ? 'page' : undefined}
                      aria-disabled={item.disabled || undefined}
                      onClick={(event) => {
                        if (item.disabled) {
                          event.preventDefault()
                          return
                        }
                        select(item)
                      }}
                    >
                      {content}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className={cn(
                        'ui-side-menu__item',
                        item.active && 'ui-side-menu__item--active',
                      )}
                      aria-current={item.active ? 'page' : undefined}
                      disabled={item.disabled}
                      onClick={() => select(item)}
                    >
                      {content}
                    </button>
                  )

                  return (
                    <Fragment key={item.label}>
                      {showGroup && (
                        <div className="ui-side-menu__group">{item.group}</div>
                      )}
                      {itemNode}
                    </Fragment>
                  )
                })}
              </nav>
            </aside>
          </div>,
          document.body,
        )}
    </>
  )
}
