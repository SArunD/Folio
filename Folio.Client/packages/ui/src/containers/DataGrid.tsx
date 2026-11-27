import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { IconButton } from '../components/IconButton'
import { Pill } from '../components/Pill'
import { cn } from '../lib/cn'

export type DataGridAlign = 'left' | 'center' | 'right'
export type DataGridDataType = 'text' | 'number' | 'date' | 'boolean'

export interface DataGridAction<T> {
  /** Short id used by {@link DataGridProps.actionKeys}, e.g. "e", "^". */
  key: string
  /** Tooltip and accessible name. Pass a function for per-row labels. */
  label: string | ((row: T) => string)
  /** Material icon name or a custom node. */
  icon?: string | ReactNode
  onSelect: (row: T) => void
  hidden?: (row: T) => boolean
  tone?: 'default' | 'accent' | 'danger'
}

export interface DataGridColumn<T> {
  key: string
  header?: ReactNode
  cell?: (row: T) => ReactNode
  /** Raw value used for sorting, filtering and searching. Defaults to `row[key]`. */
  value?: (row: T) => unknown
  /** Optional data type; `boolean` columns render as status pills by default. */
  dataType?: DataGridDataType
  align?: DataGridAlign
  /** Width applied to header and body cells, e.g. "6rem" or "120px". */
  width?: string
  /** Per-column cell/header padding override, e.g. "px-6 py-2". */
  padding?: string
  className?: string
  headerClassName?: string
  sortable?: boolean
  filterable?: boolean
  searchable?: boolean
}

/**
 * Compact column shorthand:
 *
 * - `title`            auto header (humanized key), default sizing
 * - `title#`           fit to content (`#`)
 * - `title*`           grow to fill remaining space (`*`)
 * - `pages:6rem>`      fixed width, right aligned (`>`)
 * - `status:40%^`      width, centered (`^`)
 * - `is_active:boolean` boolean data type, rendered as a status pill
 *
 * Flags: `#` fit · `*` grow · `<` left · `^` center · `>` right.
 * Shorthand columns are sortable, filterable and searchable by default.
 */
export type DataGridColumnSpec<T> = string | DataGridColumn<T>

export interface DataGridProps<T> {
  columns: readonly DataGridColumnSpec<T>[]
  rows: readonly T[]
  getRowKey: (row: T) => string
  onRowActivate?: (row: T) => void
  /** Row actions rendered in a generated actions column. */
  actions?: readonly DataGridAction<T>[]
  /**
   * Which actions to show, as a compact key string, e.g. `"ed"` or `"^!#"`.
   * Keys may also be separated by spaces or commas. Omit to show all actions.
   */
  actionKeys?: string
  actionsHeader?: ReactNode
  actionsPosition?: 'start' | 'end'
  /** Let users drag column headers to reorder columns. */
  reorderable?: boolean
  /** Let users drag the column separators to resize columns. */
  resizable?: boolean
  /** Show a table-wide search box. */
  searchable?: boolean
  searchPlaceholder?: string
  /** External term to highlight in cell text (e.g. the page search). */
  highlightTerm?: string
  caption?: string
  /** Accessible label for a row when rows are interactive. */
  rowLabel?: (row: T) => string
  empty?: ReactNode
  className?: string
  minWidth?: string
  /** Scrollable body height before the rows area scrolls. Unset grows with content. */
  maxHeight?: string
  /** Show a footer with row count, page navigation and page-size selector. */
  pagination?: boolean
  /** Page size options offered in the footer selector. */
  pageSizeOptions?: readonly number[]
  defaultPageSize?: number
  /** Controlled page size; pair with {@link DataGridProps.onPageSizeChange}. */
  pageSize?: number
  onPageSizeChange?: (pageSize: number) => void
  /** Default padding for all cells, e.g. "px-4 py-3". */
  cellPadding?: string
  headerPadding?: string
}

type ResolvedColumn<T> = DataGridColumn<T> & {
  fit: boolean
  grow: boolean
  auto: boolean
}

type SortState = { key: string; dir: 'asc' | 'desc' }

const ACTIONS_KEY = '__actions'
const SPEC_RE = /^([^:#*<>^]+?)(?::([^#*<>^]+))?([#*<>^]*)$/
const DATA_TYPES = new Set<DataGridDataType>(['text', 'number', 'date', 'boolean'])

const alignClass = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const

function humanize(key: string) {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/^./, (char) => char.toUpperCase())
}

function resolveColumn<T>(spec: DataGridColumnSpec<T>): ResolvedColumn<T> {
  if (typeof spec !== 'string') {
    return { fit: false, grow: false, auto: false, sortable: false, ...spec }
  }

  const [, key, widthOrType, flags = ''] = spec.match(SPEC_RE) ?? [null, spec, undefined, '']
  const dataType =
    widthOrType && DATA_TYPES.has(widthOrType as DataGridDataType)
      ? (widthOrType as DataGridDataType)
      : undefined

  return {
    key,
    header: humanize(key),
    width: dataType ? undefined : widthOrType,
    dataType,
    align: flags.includes('>') ? 'right' : flags.includes('^') ? 'center' : 'left',
    sortable: true,
    filterable: true,
    searchable: true,
    fit: flags.includes('#'),
    grow: flags.includes('*'),
    auto: true,
  }
}

function columnText<T>(column: ResolvedColumn<T>, row: T): string {
  const value = column.value
    ? column.value(row)
    : (row as Record<string, unknown>)[column.key]

  if (
    value != null &&
    (column.dataType === 'boolean' || typeof value === 'boolean')
  ) {
    return value === true || value === 'true' ? 'Active' : 'Inactive'
  }

  return value == null ? '' : String(value)
}

function columnRawValue<T>(column: ResolvedColumn<T>, row: T): unknown {
  return column.value
    ? column.value(row)
    : (row as Record<string, unknown>)[column.key]
}

function DefaultCell<T>({
  column,
  row,
  terms,
}: {
  column: ResolvedColumn<T>
  row: T
  terms: readonly (string | null | undefined)[]
}) {
  const raw = columnRawValue(column, row)

  if (column.dataType === 'boolean' || typeof raw === 'boolean') {
    const active = raw === true || raw === 'true'
    return (
      <Pill tone={active ? 'success' : 'neutral'}>
        {active ? 'Active' : 'Inactive'}
      </Pill>
    )
  }

  return <HighlightText text={columnText(column, row) || '—'} terms={terms} />
}

function compareValues(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  const left = a == null ? '' : String(a)
  const right = b == null ? '' : String(b)
  return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' })
}

function parseActionKeys(spec: string, available: readonly string[]) {
  const trimmed = spec.trim()
  if (!trimmed) return [...available]

  const known = new Set(available)
  const tokens = trimmed.split(/[\s,|]+/).filter(Boolean)

  if (tokens.some((token) => known.has(token))) return tokens
  if (tokens.length === 1 && [...trimmed].every((char) => known.has(char))) {
    return [...trimmed]
  }

  return tokens
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Wraps matching substrings in a highlighted, underlined mark. */
export function HighlightText({
  text,
  terms,
}: {
  text: string
  terms?: readonly (string | null | undefined)[]
}) {
  const needles = [
    ...new Set(
      (terms ?? [])
        .map((term) => term?.trim().toLowerCase())
        .filter((term): term is string => Boolean(term)),
    ),
  ]

  if (!text || needles.length === 0) return <>{text}</>

  const pattern = new RegExp(`(${needles.map(escapeRegExp).join('|')})`, 'gi')

  return (
    <>
      {text.split(pattern).map((part, index) =>
        needles.includes(part.toLowerCase()) ? (
          <mark
            key={index}
            className="rounded-sm bg-(--ui-accent)/20 text-(--ui-text) underline decoration-(--ui-accent) decoration-2 underline-offset-2"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  )
}

function MenuItem({ children, onClick }: { children: ReactNode; onClick: () => void }) {  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-(--ui-text) transition-colors hover:bg-(--ui-accent)/15 [&_.material-icons]:text-(--ui-text-dim) [&_.material-icons]:text-[16px] [[data-theme=light]_&]:hover:bg-(--ui-accent)/10"
    >
      {children}
    </button>
  )
}

function ActionCell<T>({ row, actions }: { row: T; actions: readonly DataGridAction<T>[] }) {
  const visible = actions.filter((action) => !action.hidden?.(row))

  if (visible.length === 0) {
    return <span className="text-(--ui-text-dim)">—</span>
  }

  return (
    <div className="flex items-center justify-center gap-1">
      {visible.map((action) => {
        const label =
          typeof action.label === 'function' ? action.label(row) : action.label

        return (
          <IconButton
            key={action.key}
            size="sm"
            aria-label={label}
            className={cn(
              action.tone === 'danger' && 'hover:text-red-500',
              action.tone === 'accent' && 'hover:text-(--ui-accent)',
            )}
            onClick={(event) => {
              event.stopPropagation()
              action.onSelect(row)
            }}
          >
            {typeof action.icon === 'string' ? (
              <span className="material-icons">{action.icon}</span>
            ) : (
              (action.icon ?? <span className="material-icons">more_horiz</span>)
            )}
          </IconButton>
        )
      })}
    </div>
  )
}

export function DataGrid<T>({
  columns,
  rows,
  getRowKey,
  onRowActivate,
  actions,
  actionKeys,
  actionsHeader = 'Actions',
  actionsPosition = 'start',
  reorderable = false,
  resizable = false,
  searchable = false,
  searchPlaceholder = 'Search table…',
  highlightTerm,
  caption,
  rowLabel,
  empty,
  className,
  minWidth = '100%',
  maxHeight,
  pagination = false,
  pageSizeOptions = [10, 50, 100],
  defaultPageSize = 10,
  pageSize: controlledPageSize,
  onPageSizeChange,
  cellPadding = 'px-4 py-3',
  headerPadding = 'px-4 py-3',
}: DataGridProps<T>) {
  const [order, setOrder] = useState<string[]>(() =>
    columns.map((column) => (typeof column === 'string' ? resolveColumn(column).key : column.key)),
  )
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [sort, setSort] = useState<SortState | null>(null)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [openFilter, setOpenFilter] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{
    key: string
    side: 'before' | 'after'
  } | null>(null)
  const [resizing, setResizing] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const resizeKeyRef = useRef<string | null>(null)
  const [page, setPage] = useState(0)
  const [internalPageSize, setInternalPageSize] = useState(defaultPageSize)
  const pageSize = controlledPageSize ?? internalPageSize

  function changePageSize(next: number) {
    if (controlledPageSize === undefined) setInternalPageSize(next)
    onPageSizeChange?.(next)
    setPage(0)
  }
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuFor) return

    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement
      if (target.closest?.('[data-column-menu]')) return
      if (!menuRef.current?.contains(target)) setMenuFor(null)
    }

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setMenuFor(null)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuFor])

  const visibleActions = useMemo(() => {
    if (!actions || actions.length === 0) return []
    if (actionKeys === undefined) return actions
    const keys = parseActionKeys(
      actionKeys,
      actions.map((action) => action.key),
    )
    return keys
      .map((key) => actions.find((action) => action.key === key))
      .filter((action): action is DataGridAction<T> => Boolean(action))
  }, [actions, actionKeys])

  const hasActions = visibleActions.length > 0
  const interactive = Boolean(onRowActivate)

  const resolved = useMemo<ResolvedColumn<T>[]>(() => {
    const base = columns.map(resolveColumn)
    const byKey = new Map(base.map((column) => [column.key, column]))
    const keys = [
      ...order.filter((key) => byKey.has(key)),
      ...base.map((column) => column.key).filter((key) => !order.includes(key)),
    ]
    const ordered = keys.map((key) => byKey.get(key) as ResolvedColumn<T>)

    if (!hasActions) return ordered

    const actionsColumn: ResolvedColumn<T> = {
      key: ACTIONS_KEY,
      header: actionsHeader,
      fit: true,
      grow: false,
      auto: false,
      sortable: false,
      align: 'center',
      className: 'whitespace-nowrap',
      headerClassName: 'w-px',
      cell: (row) => <ActionCell row={row} actions={visibleActions} />,
    }

    return actionsPosition === 'start'
      ? [actionsColumn, ...ordered]
      : [...ordered, actionsColumn]
  }, [columns, order, hasActions, actionsHeader, actionsPosition, visibleActions])

  const processed = useMemo(() => {
    const term = search.trim().toLowerCase()
    const activeFilters = resolved
      .map((column) => [column, filters[column.key]?.trim().toLowerCase()] as const)
      .filter(([, needle]) => Boolean(needle))

    let output = rows.filter((row) => {
      if (
        term &&
        !resolved.some(
          (column) =>
            (column.searchable ?? column.auto) &&
            columnText(column, row).toLowerCase().includes(term),
        )
      ) {
        return false
      }

      return activeFilters.every(([column, needle]) =>
        columnText(column, row).toLowerCase().includes(needle as string),
      )
    })

    if (sort) {
      const column = resolved.find((candidate) => candidate.key === sort.key)
      if (column) {
        const factor = sort.dir === 'asc' ? 1 : -1
        output = [...output].sort(
          (a, b) => factor * compareValues(columnRawValue(column, a), columnRawValue(column, b)),
        )
      }
    }

    return output
  }, [rows, resolved, filters, search, sort])

  const pageCount = Math.max(1, Math.ceil(processed.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const rangeStart = currentPage * pageSize
  const visibleRows = pagination
    ? processed.slice(rangeStart, rangeStart + pageSize)
    : processed

  const defaultOrder = columns
    .map((column) =>
      typeof column === 'string' ? resolveColumn(column).key : column.key,
    )
    .filter((key) => key !== ACTIONS_KEY)
  const orderChanged = order.join('|') !== defaultOrder.join('|')
  const isDirty =
    orderChanged ||
    Object.keys(widths).length > 0 ||
    Boolean(sort) ||
    Object.keys(filters).length > 0 ||
    search.trim().length > 0 ||
    page > 0

  if (rows.length === 0 && empty !== undefined) {
    return <>{empty}</>
  }

  function resetGrid() {
    setOrder(defaultOrder)
    setWidths({})
    setSort(null)
    setFilters({})
    setSearch('')
    setOpenFilter(null)
    setPage(0)
  }

  function activate(event: KeyboardEvent<HTMLTableRowElement>, row: T) {
    if (!onRowActivate || event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onRowActivate(row)
    }
  }

  function toggleSort(column: ResolvedColumn<T>) {
    if (!column.sortable) return

    setSort((current) => {
      if (!current || current.key !== column.key) return { key: column.key, dir: 'asc' }
      if (current.dir === 'asc') return { key: column.key, dir: 'desc' }
      return null
    })
  }

  function columnKeys() {
    return resolved.map((column) => column.key).filter((key) => key !== ACTIONS_KEY)
  }

  function moveColumn(source: string, target: string, side: 'before' | 'after') {
    if (source === target) return

    setOrder(() => {
      const keys = columnKeys().filter((key) => key !== source)
      const index = keys.indexOf(target)
      const insertAt =
        index === -1 ? keys.length : side === 'after' ? index + 1 : index
      keys.splice(insertAt, 0, source)
      return keys
    })
  }

  function dragPreview(event: DragEvent<HTMLTableCellElement>, label: string) {
    const ghost = document.createElement('div')
    ghost.textContent = label
    Object.assign(ghost.style, {
      position: 'fixed',
      top: '-1000px',
      left: '-1000px',
      padding: '6px 12px',
      borderRadius: '10px',
      font: '500 12px var(--ui-font)',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      color: 'var(--ui-accent)',
      background: 'var(--ui-surface-solid)',
      border: '1px solid var(--ui-grid-border)',
      boxShadow: '0 12px 28px -14px rgba(0, 0, 0, 0.65)',
    })
    document.body.appendChild(ghost)
    event.dataTransfer.setDragImage(ghost, 16, 14)
    window.setTimeout(() => ghost.remove(), 0)
  }

  function dropOn(event: DragEvent<HTMLTableCellElement>, target: string) {
    if (!dragging) return
    event.preventDefault()

    const rect = event.currentTarget.getBoundingClientRect()
    const side =
      dropTarget?.key === target
        ? dropTarget.side
        : event.clientX < rect.left + rect.width / 2
          ? 'before'
          : 'after'

    moveColumn(dragging, target, side)
    setDragging(null)
    setDropTarget(null)
  }

  function startResize(event: ReactPointerEvent<HTMLSpanElement>, key: string) {
    event.preventDefault()
    event.stopPropagation()

    const handle = event.currentTarget
    const header = handle.closest('th')
    if (!header) return

    const container = header.closest('[data-datagrid-scroll]') as HTMLElement | null
    const startX = event.clientX
    const startWidth = header.getBoundingClientRect().width
    const maxWidth = Math.max(56, container?.clientWidth ?? window.innerWidth)

    resizeKeyRef.current = key
    setResizing(key)

    try {
      handle.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture can fail for synthetic events; window listeners still work.
    }

    function move(moveEvent: PointerEvent) {
      const width = startWidth + moveEvent.clientX - startX
      setWidths((current) => ({
        ...current,
        [key]: Math.min(maxWidth, Math.max(56, width)),
      }))
    }

    function stop() {
      resizeKeyRef.current = null
      setResizing(null)
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', stop)
      handle.removeEventListener('pointercancel', stop)
    }

    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', stop)
    handle.addEventListener('pointercancel', stop)
  }

  function headerText(column: ResolvedColumn<T>) {
    return typeof column.header === 'string' ? column.header : column.key
  }

  function cellWidth(column: ResolvedColumn<T>) {
    const resized = widths[column.key]
    if (resized) return `${resized}px`
    if (column.width) return column.width
    if (column.grow) return '100%'
    return undefined
  }

  return (
    <div
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-[var(--ui-radius-lg)] border border-[var(--ui-grid-border)] bg-[var(--ui-surface-solid)] font-[family-name:var(--ui-font)] shadow-[0_10px_32px_-18px_rgba(255,255,255,0.12)] [[data-theme=light]_&]:shadow-[0_12px_30px_-22px_rgba(15,23,42,0.45)]',
        className,
      )}
    >
      {searchable && (
        <div className="flex items-center gap-2 border-b border-(--ui-border) bg-[var(--ui-table-header)] px-3">
          <span className="material-icons text-[18px] text-(--ui-text-dim)" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-10 w-full min-w-0 bg-transparent text-sm text-(--ui-text) outline-none placeholder:text-(--ui-text-muted)"
          />
          {search && (
            <IconButton size="sm" aria-label="Clear search" onClick={() => setSearch('')}>
              <span className="material-icons">close</span>
            </IconButton>
          )}
        </div>
      )}

      <div
        data-datagrid-scroll
        className="ui-scroll overflow-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className="w-full border-separate border-spacing-0 text-sm" style={{ minWidth }}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="text-[11px] uppercase tracking-widest">
            <tr>
              {resolved.map((column, index) => {
                const draggable = reorderable && column.key !== ACTIONS_KEY
                const isLast = index === resolved.length - 1
                const filterValue = filters[column.key] ?? ''
                const sorted = sort?.key === column.key ? sort.dir : null

                return (
                  <th
                    key={column.key}
                    scope="col"
                    style={cellWidth(column) ? { width: cellWidth(column) } : undefined}
                    draggable={draggable || undefined}
                    aria-grabbed={draggable ? dragging === column.key : undefined}
                    aria-sort={
                      column.sortable
                        ? sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none'
                        : undefined
                    }
                    className={cn(
                      'sticky top-0 z-20 border-b border-[var(--ui-grid-border)] bg-[var(--ui-table-header)] font-medium text-(--ui-accent) group/header',
                      column.padding ?? headerPadding,
                      alignClass[column.align ?? 'left'],
                      column.fit && 'w-px whitespace-nowrap',
                      draggable && 'cursor-grab select-none',
                      dragging === column.key && 'opacity-40',
                      column.headerClassName,
                    )}
                    onDragStart={
                      draggable
                        ? (event) => {
                            if (resizeKeyRef.current) {
                              event.preventDefault()
                              return
                            }
                            setDragging(column.key)
                            event.dataTransfer.effectAllowed = 'move'
                            event.dataTransfer.setData('text/plain', column.key)
                            dragPreview(event, headerText(column))
                          }
                        : undefined
                    }
                    onDragOver={
                      draggable
                        ? (event) => {
                            event.preventDefault()
                            event.dataTransfer.dropEffect = 'move'
                            const rect = event.currentTarget.getBoundingClientRect()
                            const side =
                              event.clientX < rect.left + rect.width / 2
                                ? 'before'
                                : 'after'
                            const keys = resolved
                              .map((entry) => entry.key)
                              .filter((key) => key !== ACTIONS_KEY)
                            const index = keys.indexOf(column.key)
                            const neighbor =
                              side === 'before' ? keys[index - 1] : keys[index + 1]
                            const noop = dragging === column.key || neighbor === dragging

                            setDropTarget((current) => {
                              if (noop) return null
                              return current?.key === column.key && current.side === side
                                ? current
                                : { key: column.key, side }
                            })
                          }
                        : undefined
                    }
                    onDragLeave={
                      draggable
                        ? (event) => {
                            if (
                              event.currentTarget.contains(
                                event.relatedTarget as Node | null,
                              )
                            ) {
                              return
                            }
                            setDropTarget((current) =>
                              current?.key === column.key ? null : current,
                            )
                          }
                        : undefined
                    }
                    onDrop={draggable ? (event) => dropOn(event, column.key) : undefined}
                    onDragEnd={() => {
                      setDragging(null)
                      setDropTarget(null)
                    }}
                  >
                    <div
                      onMouseEnter={() => setHovered(column.key)}
                      onMouseLeave={() =>
                        setHovered((current) => (current === column.key ? null : current))
                      }
                      className={cn(
                        'flex w-full items-center gap-1',
                        column.align === 'right' && 'justify-end',
                        column.align === 'center' && 'justify-center',
                      )}
                    >
                      {column.sortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column)}
                          className="inline-flex min-w-0 cursor-pointer items-center gap-1 rounded text-left uppercase tracking-widest transition-opacity hover:opacity-75"
                          aria-label={`Sort by ${headerText(column)}`}
                        >
                          <span className="truncate">{column.header}</span>
                        </button>
                      ) : (
                        <span className="min-w-0 truncate">{column.header}</span>
                      )}

                      <div className="relative ml-auto flex flex-none items-center gap-0.5 text-(--ui-text-dim)">
                        {(column.filterable || column.sortable) && (
                          <div
                            className={cn(
                              'opacity-0 transition-opacity group-focus-within/header:opacity-100',
                              (hovered === column.key || menuFor === column.key) && 'opacity-100',
                            )}
                          >
                            <IconButton
                              size="sm"
                              aria-label={`${headerText(column)} options`}
                              aria-haspopup="menu"
                              aria-expanded={menuFor === column.key}
                              data-column-menu
                              className={cn(
                                (menuFor === column.key || filterValue) && 'text-(--ui-accent)',
                              )}
                              onClick={() =>
                                setMenuFor((current) =>
                                  current === column.key ? null : column.key,
                                )
                              }
                            >
                              <span className="material-icons">more_vert</span>
                            </IconButton>
                          </div>
                        )}

                        {sorted && (
                          <IconButton
                            size="sm"
                            aria-label={
                              sorted === 'asc' ? 'Sorted ascending' : 'Sorted descending'
                            }
                            onClick={() => toggleSort(column)}
                          >
                            <span className="material-icons text-[15px]">
                              {sorted === 'asc' ? 'arrow_upward' : 'arrow_downward'}
                            </span>
                          </IconButton>
                        )}

                        {menuFor === column.key && (
                          <div
                            ref={menuRef}
                            role="menu"
                            aria-label={`${headerText(column)} options`}
                            className="absolute top-full right-0 z-40 mt-1.5 w-36 rounded-xl border border-(--ui-border) bg-[var(--ui-surface-solid)] p-1 normal-case tracking-normal text-(--ui-text) shadow-[0_24px_50px_-20px_rgba(0,0,0,0.85)] ring-1 ring-black/5"
                          >
                            <MenuItem
                              onClick={() => {
                                setOpenFilter(column.key)
                                setMenuFor(null)
                              }}
                            >
                              <span className="material-icons" aria-hidden="true">
                                filter_alt
                              </span>
                              Filter
                            </MenuItem>
                          </div>
                        )}
                      </div>
                    </div>

                    {openFilter === column.key && (
                      <div className="relative mt-1">
                        <input
                          autoFocus
                          value={filterValue}
                          onChange={(event) => {
                            const value = event.target.value
                            setFilters((current) => ({ ...current, [column.key]: value }))
                            if (!value) setOpenFilter(null)
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') setOpenFilter(null)
                          }}
                          placeholder={`Filter ${headerText(column)}…`}
                          aria-label={`Filter ${headerText(column)}`}
                          className="h-8 w-full rounded-md border border-(--ui-border) bg-black/25 pr-7 pl-2.5 text-[13px] font-normal normal-case tracking-normal text-(--ui-text) outline-none placeholder:text-(--ui-text-muted) focus:border-(--ui-accent) [[data-theme=light]_&]:bg-white/90"
                        />
                        {filterValue && (
                          <button
                            type="button"
                            aria-label={`Clear ${headerText(column)} filter`}
                            onClick={() => {
                              setFilters((current) => {
                                const next = { ...current }
                                delete next[column.key]
                                return next
                              })
                              setOpenFilter(null)
                            }}
                            className="absolute top-1/2 right-2 flex h-4 w-4 -translate-y-1/2 cursor-pointer items-center justify-center text-(--ui-text-muted) transition-colors hover:text-(--ui-text)"
                          >
                            <span
                              className="material-icons"
                              style={{ fontSize: '1.1rem', lineHeight: 1, display: 'block' }}
                            >
                              close
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {dragging && dropTarget?.key === column.key && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'pointer-events-none absolute inset-y-0 z-40 w-[2px] rounded-full bg-(--ui-accent)',
                          dropTarget.side === 'before' ? 'left-0' : 'right-0',
                        )}
                      />
                    )}

                    {resizable && !isLast && !dragging && (
                      <span
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${headerText(column)} column`}
                        onPointerDown={(event) => startResize(event, column.key)}
                        onDragStart={(event) => event.preventDefault()}
                        onDoubleClick={() =>
                          setWidths((current) => {
                            const next = { ...current }
                            delete next[column.key]
                            return next
                          })
                        }
                        className="group/resize absolute inset-y-0 right-0 z-30 flex w-2.5 cursor-col-resize touch-none items-center justify-center"
                      >
                        <span
                          className={cn(
                            'h-3/4 w-px rounded-full bg-(--ui-border) transition-all group-hover/resize:w-[3px] group-hover/resize:bg-(--ui-accent)',
                            resizing === column.key && 'w-[3px] bg-(--ui-accent)',
                          )}
                        />
                      </span>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr
                key={getRowKey(row)}
                tabIndex={interactive ? 0 : undefined}
                aria-label={interactive ? rowLabel?.(row) : undefined}
                className={cn(
                  'transition-colors',
                  interactive &&
                    'cursor-pointer hover:bg-white/6 focus-visible:bg-white/6 focus-visible:outline-none [[data-theme=light]_&]:hover:bg-slate-900/5 [[data-theme=light]_&]:focus-visible:bg-slate-900/5',
                )}
                onClick={interactive ? () => onRowActivate?.(row) : undefined}
                onKeyDown={interactive ? (event) => activate(event, row) : undefined}
              >
                {resolved.map((column) => (
                  <td
                    key={column.key}
                    style={cellWidth(column) ? { width: cellWidth(column) } : undefined}
                    className={cn(
                      'border-b border-[var(--ui-row-divider)] align-middle',
                      column.padding ?? cellPadding,
                      alignClass[column.align ?? 'left'],
                      column.fit && 'whitespace-nowrap',
                      column.className,
                    )}
                  >
                    {column.cell ? (
                      column.cell(row)
                    ) : (
                      <DefaultCell
                        column={column}
                        row={row}
                        terms={[filters[column.key], highlightTerm, search]}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td
                  colSpan={resolved.length}
                  className="px-4 py-10 text-center text-sm text-(--ui-text-dim)"
                >
                  No matching rows.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--ui-border) bg-[var(--ui-table-header)] px-3 py-2 text-xs text-(--ui-text-dim)">
          <span className="tabular-nums">
            {processed.length === 0
              ? '0 rows'
              : processed.length === 1
                ? '1 row'
                : `${rangeStart + 1}–${Math.min(rangeStart + pageSize, processed.length)} of ${processed.length} rows`}
          </span>

          <div className="flex items-center gap-0.5">
            {pageCount > 1 && (
              <IconButton
                size="sm"
                aria-label="Previous page"
                disabled={currentPage === 0}
                onClick={() => setPage(Math.max(0, currentPage - 1))}
              >
                <span className="material-icons">chevron_left</span>
              </IconButton>
            )}
            <span className="px-1.5 text-(--ui-text)">
              Page {currentPage + 1} of {pageCount}
            </span>
            {pageCount > 1 && (
              <IconButton
                size="sm"
                aria-label="Next page"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
              >
                <span className="material-icons">chevron_right</span>
              </IconButton>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2">
              <span className="uppercase tracking-widest">Rows</span>
              <span className="relative inline-flex items-center">
                <select
                  value={pageSize}
                  onChange={(event) => changePageSize(Number(event.target.value))}
                  aria-label="Rows per page"
                  className="h-8 cursor-pointer appearance-none rounded-md border border-(--ui-border) bg-[var(--ui-table-header)] pr-7 pl-2 text-xs text-(--ui-text) outline-none transition-colors focus:border-(--ui-accent)"
                >
                  {pageSizeOptions.map((option) => (
                    <option
                      key={option}
                      value={option}
                      className="bg-[#1d2026] text-[#e5e7eb] [[data-theme=light]_&]:bg-[#f4f6f8] [[data-theme=light]_&]:text-[#0f172a]"
                    >
                      {option}
                    </option>
                  ))}
                </select>
                <span
                  className="material-icons pointer-events-none absolute right-1 text-[16px]"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </span>
            </label>

            {isDirty && (
              <IconButton
                variant="outline"
                size="sm"
                aria-label="Reset table"
                className="hover:text-red-500"
                onClick={resetGrid}
              >
                <span className="material-icons">restart_alt</span>
              </IconButton>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
