import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useStoredState } from '@sarund/api'
import {
  Badge,
  Button,
  Card,
  DataGrid,
  Form,
  FormError,
  FormRow,
  HighlightText,
  IconButton,
  Input,
  Modal,
  Select,
  Textarea,
  ToggleBar,
  ToggleBarItem,
  cn,
  type DataGridAction,
  type DataGridColumnSpec,
} from '@sarund/ui'
import { api } from '../lib/api'
import { coverUrl, type Book } from '../lib/books'
import {
  progressPercent,
  userBookStatusLabels,
  userBookStatuses,
  type UserBook,
  type UserBookStatus,
} from '../lib/userBooks'

/* ── View preference ─────────────────────────────────────────────────────── */

type ViewMode = 'cards' | 'table'

function useViewMode(storageKey: string) {
  const [view, setView] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem(storageKey) === 'table' ? 'table' : 'cards'
    } catch {
      return 'cards'
    }
  })

  function changeView(next: ViewMode) {
    setView(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // Storage can be unavailable in private browsing; the toggle still works.
    }
  }

  return { view, changeView }
}

/* ── Status ──────────────────────────────────────────────────────────────── */

const statusMeta = {
  WantToRead: { tone: 'info', icon: 'bookmark_border', bar: 'bg-sky-500' },
  Reading: { tone: 'warning', icon: 'auto_stories', bar: 'bg-amber-500' },
  Completed: { tone: 'success', icon: 'check_circle', bar: 'bg-emerald-500' },
  Dropped: { tone: 'danger', icon: 'remove_circle_outline', bar: 'bg-rose-500' },
} as const

function StatusBadge({ status }: { status: UserBookStatus }) {
  const meta = statusMeta[status]

  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {userBookStatusLabels[status]}
    </Badge>
  )
}

/* ── Cover ───────────────────────────────────────────────────────────────── */

function BookCover({ book, className }: { book: Book; className?: string }) {
  const cover = coverUrl(book.thumbnail)

  if (cover) {
    return (
      <img
        src={cover}
        alt=""
        loading="lazy"
        className={cn('h-full w-full object-cover', className)}
      />
    )
  }

  const initials =
    book.title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('') || '?'

  return (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,rgba(96,165,250,0.24),rgba(37,99,235,0.08)_55%,rgba(15,23,42,0.5))]',
        className,
      )}
      aria-hidden="true"
    >
      <span className="[font-family:var(--ui-font-signature)] text-3xl text-(--ui-accent)">
        {initials}
      </span>
    </div>
  )
}

/* ── Shared display ──────────────────────────────────────────────────────── */

function Rating({ value }: { value: number | null }) {
  if (!value) return <span className="text-(--ui-text-dim)">—</span>

  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className={cn(
            'material-icons text-[14px] leading-none',
            index < value ? 'text-amber-400' : 'text-(--ui-text-muted)',
          )}
          aria-hidden="true"
        >
          {index < value ? 'star' : 'star_border'}
        </span>
      ))}
    </span>
  )
}

function Progress({ userBook }: { userBook: UserBook }) {
  const percent = progressPercent(userBook)
  const total = userBook.book.pageCount

  if (percent === null) {
    return <span className="text-(--ui-text-dim)">—</span>
  }

  return (
    <div className="flex min-w-24 flex-col gap-1">
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10 [[data-theme=light]_&]:bg-zinc-900/10">
        <div
          className={cn('h-full rounded-full', statusMeta[userBook.status].bar)}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-[11px] text-(--ui-text-dim)">
        {userBook.status === 'Completed'
          ? 'Finished'
          : `${userBook.currentPage} / ${total || '?'} pages`}
      </span>
    </div>
  )
}

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function toDateInput(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

/* ── Status card (empty / error states) ──────────────────────────────────── */

function StatusCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: string
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center [[data-theme=light]_&]:shadow-[0_10px_30px_-24px_rgba(15,23,42,0.18)]">
      <span className="material-icons text-4xl text-(--ui-text-dim)" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="m-0 text-sm font-medium">{title}</p>
        <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Card>
  )
}

/* ── Card view ───────────────────────────────────────────────────────────── */

function UserBookCard({
  userBook,
  search,
  onOpen,
  onEdit,
  onDelete,
}: {
  userBook: UserBook
  search: string
  onOpen: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { book } = userBook

  return (
    <Card
      className="flex h-full cursor-pointer flex-col overflow-hidden p-0 shadow-none transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-18px_rgba(255,255,255,0.14)] motion-reduce:hover:translate-y-0 [[data-theme=light]_&]:hover:shadow-[0_12px_26px_-20px_rgba(15,23,42,0.4)]"
      role="button"
      tabIndex={0}
      aria-label={`View ${book.title}`}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('[data-card-action]')) return
        onOpen()
      }}
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).closest('[data-card-action]')) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
    >
      <div className="relative aspect-[5/6] overflow-hidden bg-white/4 [[data-theme=light]_&]:bg-zinc-900/4">
        <BookCover book={book} />

        <div className="absolute top-1.5 left-1.5 z-10">
          <StatusBadge status={userBook.status} />
        </div>

        <div
          data-card-action
          className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 rounded-full border border-white/12 bg-black/45 p-0.5 backdrop-blur-sm [[data-theme=light]_&]:border-black/8 [[data-theme=light]_&]:bg-white/80"
        >
          <IconButton
            size="sm"
            aria-label="Edit"
            className="hover:text-(--ui-accent)"
            onClick={(event) => {
              event.stopPropagation()
              onEdit()
            }}
          >
            <span className="material-icons">edit</span>
          </IconButton>
          <IconButton
            size="sm"
            aria-label="Remove"
            className="hover:text-red-500"
            onClick={(event) => {
              event.stopPropagation()
              onDelete()
            }}
          >
            <span className="material-icons">delete_outline</span>
          </IconButton>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h2 className="m-0 line-clamp-2 text-[13px] font-medium leading-snug">
          <HighlightText text={book.title} terms={[search]} />
        </h2>
        <p className="m-0 truncate text-[11px] text-(--ui-text-dim)">
          <HighlightText text={book.author ?? 'Unknown author'} terms={[search]} />
        </p>
        <div className="mt-auto flex flex-col gap-1.5 pt-2">
          <Progress userBook={userBook} />
          <div className="flex items-center justify-between gap-2 text-[10px] text-(--ui-text-dim)">
            <Rating value={userBook.rating} />
            <span>{book.pageCount > 0 ? `${book.pageCount} pages` : 'Pages unknown'}</span>
          </div>
        </div>
      </div>
    </Card>
  )
}

/* ── Dialog ──────────────────────────────────────────────────────────────── */

type DialogMode = 'view' | 'edit' | 'delete'

interface UserBookForm {
  status: UserBookStatus
  currentPage: string
  rating: string
  review: string
  notes: string
  startedAt: string
  finishedAt: string
}

function toForm(userBook: UserBook): UserBookForm {
  return {
    status: userBook.status,
    currentPage: String(userBook.currentPage),
    rating: userBook.rating?.toString() ?? '',
    review: userBook.review ?? '',
    notes: userBook.notes ?? '',
    startedAt: toDateInput(userBook.startedAt),
    finishedAt: toDateInput(userBook.finishedAt),
  }
}

function UserBookDialog({
  userBook,
  initialMode,
  onClose,
  onSaved,
}: {
  userBook: UserBook
  initialMode: DialogMode
  onClose: () => void
  onSaved: () => void
}) {
  const [mode, setMode] = useState<DialogMode>(initialMode)
  const [form, setForm] = useState<UserBookForm>(() => toForm(userBook))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(action: () => Promise<unknown>) {
    setSaving(true)
    setError(null)

    try {
      await action()
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const currentPage = Number.parseInt(form.currentPage, 10) || 0
    if (currentPage < 0) {
      setError('Current page cannot be negative.')
      return
    }

    const rating = form.rating ? Number.parseInt(form.rating, 10) : null

    void submit(() =>
      api.method.patch<UserBook>(`/userbooks/${userBook.id}`, {
        status: form.status,
        currentPage,
        rating,
        review: form.review.trim(),
        notes: form.notes.trim(),
        startedAt: form.startedAt ? new Date(`${form.startedAt}T00:00:00`).toISOString() : null,
        finishedAt: form.finishedAt
          ? new Date(`${form.finishedAt}T00:00:00`).toISOString()
          : null,
      }),
    )
  }

  const footer =
    mode === 'view' ? (
      <>
        <Button key="close" variant="secondary" icon="close" onClick={onClose}>
          Close
        </Button>
        <Button key="edit" variant="primary" icon="edit" onClick={() => setMode('edit')}>
          Edit
        </Button>
        <Button
          key="remove"
          variant="danger"
          icon="delete_outline"
          onClick={() => setMode('delete')}
        >
          Remove
        </Button>
      </>
    ) : (
      <>
        <Button
          key="cancel"
          variant="secondary"
          icon="close"
          onClick={onClose}
          disabled={saving}
        >
          Cancel
        </Button>
        {mode === 'edit' ? (
          <Button
            key="save"
            type="submit"
            form="user-book-edit-form"
            icon="save"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        ) : (
          <Button
            key="delete"
            variant="danger"
            icon="delete"
            onClick={() => void submit(() => api.method.delete<void>(`/userbooks/${userBook.id}`))}
            disabled={saving}
          >
            {saving ? 'Removing…' : 'Remove'}
          </Button>
        )}
      </>
    )

  const details: { label: string; value: ReactNode }[] = [
    { label: 'Status', value: <StatusBadge status={userBook.status} /> },
    { label: 'Progress', value: <Progress userBook={userBook} /> },
    { label: 'Rating', value: <Rating value={userBook.rating} /> },
    { label: 'Started', value: formatDate(userBook.startedAt) },
    { label: 'Finished', value: formatDate(userBook.finishedAt) },
    {
      label: 'Book ID',
      value: <span className="break-all font-mono text-xs">{userBook.book.id}</span>,
    },
  ]

  return (
    <Modal
      open
      size="lg"
      title={
        mode === 'edit'
          ? `Edit "${userBook.book.title}"`
          : mode === 'delete'
            ? `Remove "${userBook.book.title}"`
            : userBook.book.title
      }
      onClose={onClose}
      footer={footer}
    >
      {mode === 'view' && (
        <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
          <div className="aspect-[3/4] overflow-hidden rounded-[var(--ui-radius)] border border-(--ui-border) bg-white/4 [[data-theme=light]_&]:bg-zinc-900/4">
            <BookCover book={userBook.book} />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <h3 className="m-0 text-lg font-medium leading-snug">{userBook.book.title}</h3>
              <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">
                {userBook.book.author ?? 'Unknown author'}
              </p>
            </div>

            <dl className="m-0 grid grid-cols-2 gap-3">
              {details.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-[11px] uppercase tracking-widest text-(--ui-text-dim)">
                    {label}
                  </dt>
                  <dd className="m-0 mt-0.5 text-sm">{value}</dd>
                </div>
              ))}
            </dl>

            {userBook.review && (
              <div>
                <p className="m-0 text-[11px] uppercase tracking-widest text-(--ui-text-dim)">
                  Review
                </p>
                <p className="m-0 mt-1 text-sm leading-relaxed">{userBook.review}</p>
              </div>
            )}

            {userBook.notes && (
              <div>
                <p className="m-0 text-[11px] uppercase tracking-widest text-(--ui-text-dim)">
                  Notes
                </p>
                <p className="m-0 mt-1 text-sm leading-relaxed text-(--ui-text-dim)">
                  {userBook.notes}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'edit' && (
        <Form id="user-book-edit-form" onSubmit={save}>
          <FormRow>
            <Select
              label="Status"
              value={form.status}
              disabled={saving}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as UserBookStatus,
                }))
              }
              options={userBookStatuses.map((status) => ({
                value: status,
                label: userBookStatusLabels[status],
              }))}
            />
            <Input
              label="Current page"
              type="number"
              min={0}
              value={form.currentPage}
              disabled={saving}
              onChange={(event) =>
                setForm((current) => ({ ...current, currentPage: event.target.value }))
              }
            />
            <Select
              label="Rating"
              value={form.rating}
              disabled={saving}
              onChange={(event) =>
                setForm((current) => ({ ...current, rating: event.target.value }))
              }
              options={[
                { value: '', label: 'No rating' },
                ...[1, 2, 3, 4, 5].map((value) => ({
                  value: String(value),
                  label: `${value} ${value === 1 ? 'star' : 'stars'}`,
                })),
              ]}
            />
            <Input
              label="Started"
              type="date"
              value={form.startedAt}
              disabled={saving}
              onChange={(event) =>
                setForm((current) => ({ ...current, startedAt: event.target.value }))
              }
            />
            <Input
              label="Finished"
              type="date"
              value={form.finishedAt}
              disabled={saving}
              onChange={(event) =>
                setForm((current) => ({ ...current, finishedAt: event.target.value }))
              }
            />
          </FormRow>
          <Textarea
            label="Review"
            rows={3}
            value={form.review}
            disabled={saving}
            onChange={(event) =>
              setForm((current) => ({ ...current, review: event.target.value }))
            }
          />
          <Textarea
            label="Notes"
            rows={3}
            value={form.notes}
            disabled={saving}
            onChange={(event) =>
              setForm((current) => ({ ...current, notes: event.target.value }))
            }
          />
          {error && <FormError>{error}</FormError>}
        </Form>
      )}

      {mode === 'delete' && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">
            Remove <strong>{userBook.book.title}</strong> from your books?
          </p>
          <p className="m-0 text-sm text-(--ui-text-dim)">
            Your progress, rating, review, and notes for this book will be deleted. The book
            stays in the library. This cannot be undone.
          </p>
          {error && <FormError>{error}</FormError>}
        </div>
      )}
    </Modal>
  )
}

/* ── Add dialog ──────────────────────────────────────────────────────────── */

function AddUserBookDialog({
  existingBookIds,
  onClose,
  onSaved,
}: {
  existingBookIds: ReadonlySet<string>
  onClose: () => void
  onSaved: () => void
}) {
  const books = useQuery(api.get<Book[]>(['books'], '/books'))
  const [bookId, setBookId] = useState('')
  const [status, setStatus] = useState<UserBookStatus>('WantToRead')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const available = (books.data ?? []).filter((book) => !existingBookIds.has(book.id))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bookId) {
      setError('Choose a book to add.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      await api.method.post<UserBook>('/userbooks', { bookId, status })
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      size="md"
      title="Add a book"
      description="Choose a book from the library and add it to your shelf."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" icon="close" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-user-book-form"
            icon="add"
            disabled={saving || available.length === 0}
          >
            {saving ? 'Adding…' : 'Add Book'}
          </Button>
        </>
      }
    >
      {books.isPending ? (
        <p className="m-0 text-sm text-(--ui-text-dim)">Loading the library…</p>
      ) : books.isError ? (
        <p className="m-0 text-sm text-[#f87171]" role="alert">
          Could not load the library. Close this dialog and try again.
        </p>
      ) : available.length === 0 ? (
        <p className="m-0 text-sm text-(--ui-text-dim)">
          Every book in the library is already on your shelf.
        </p>
      ) : (
        <Form id="add-user-book-form" onSubmit={save}>
          <Select
            label="Book"
            required
            placeholder="Choose a book"
            value={bookId}
            disabled={saving}
            onChange={(event) => setBookId(event.target.value)}
            options={available.map((book) => ({
              value: book.id,
              label: `${book.title}${book.author ? ` — ${book.author}` : ''}`,
            }))}
          />
          <Select
            label="Status"
            value={status}
            disabled={saving}
            onChange={(event) => setStatus(event.target.value as UserBookStatus)}
            options={userBookStatuses.map((option) => ({
              value: option,
              label: userBookStatusLabels[option],
            }))}
          />
          {error && <FormError>{error}</FormError>}
        </Form>
      )}
    </Modal>
  )
}

/* ── Loading ─────────────────────────────────────────────────────────────── */

function LoadingState() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      <p className="sr-only" role="status">
        Loading your books…
      </p>
      {Array.from({ length: 10 }, (_, index) => (
        <div
          key={index}
          className="h-[300px] animate-pulse rounded-[var(--ui-radius-lg)] border border-(--ui-border) bg-white/4 motion-reduce:animate-none [[data-theme=light]_&]:bg-zinc-900/4"
          aria-hidden="true"
        />
      ))}
    </div>
  )
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export function UserBooks() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | UserBookStatus>('all')
  const [dialog, setDialog] = useState<{ userBook: UserBook; mode: DialogMode } | null>(null)
  const [adding, setAdding] = useState(false)
  const { view, changeView } = useViewMode('folio-user-books-view')
  const [pageSize, setPageSize] = useStoredState('folio-userbooks-page-size', 10, {
    storage: 'session',
  })
  const userBooks = useQuery(api.get<UserBook[]>(['userbooks'], '/userbooks'))

  const counts = useMemo(() => {
    const result: Record<UserBookStatus, number> = {
      WantToRead: 0,
      Reading: 0,
      Completed: 0,
      Dropped: 0,
    }
    for (const userBook of userBooks.data ?? []) result[userBook.status] += 1
    return result
  }, [userBooks.data])

  const items = useMemo(() => {
    const term = search.trim().toLowerCase()

    return (userBooks.data ?? []).filter(
      (userBook) =>
        (statusFilter === 'all' || userBook.status === statusFilter) &&
        (!term ||
          userBook.book.title.toLowerCase().includes(term) ||
          (userBook.book.author ?? '').toLowerCase().includes(term) ||
          (userBook.review ?? '').toLowerCase().includes(term) ||
          (userBook.notes ?? '').toLowerCase().includes(term)),
    )
  }, [userBooks.data, search, statusFilter])

  const total = userBooks.data?.length ?? 0
  const hasFilters = search.trim().length > 0 || statusFilter !== 'all'
  const existingBookIds = useMemo(
    () => new Set((userBooks.data ?? []).map((userBook) => userBook.book.id)),
    [userBooks.data],
  )

  function openDialog(userBook: UserBook, mode: DialogMode) {
    setDialog({ userBook, mode })
  }

  const actions: DataGridAction<UserBook>[] = [
    {
      key: 'e',
      label: 'Edit',
      icon: 'edit',
      tone: 'accent',
      onSelect: (userBook) => openDialog(userBook, 'edit'),
    },
    {
      key: 'd',
      label: 'Remove',
      icon: 'delete_outline',
      tone: 'danger',
      onSelect: (userBook) => openDialog(userBook, 'delete'),
    },
  ]

  const columns = useMemo<DataGridColumnSpec<UserBook>[]>(
    () => [
      {
        key: 'book',
        header: 'Book',
        value: (userBook) => `${userBook.book.title} ${userBook.book.author ?? ''}`,
        sortable: true,
        filterable: true,
        searchable: true,
        cell: (userBook) => (
          <div className="flex items-center gap-3">
            <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md border border-(--ui-border) bg-white/4 [[data-theme=light]_&]:bg-zinc-900/4">
              <BookCover book={userBook.book} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-medium">
                <HighlightText text={userBook.book.title} terms={[search]} />
              </div>
              <div className="truncate text-xs text-(--ui-text-dim)">
                <HighlightText
                  text={userBook.book.author ?? 'Unknown author'}
                  terms={[search]}
                />
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        value: (userBook) => userBookStatusLabels[userBook.status],
        sortable: true,
        filterable: true,
        searchable: true,
        width: '11rem',
        cell: (userBook) => <StatusBadge status={userBook.status} />,
      },
      {
        key: 'progress',
        header: 'Progress',
        value: (userBook) => userBook.currentPage,
        sortable: true,
        width: '11rem',
        cell: (userBook) => <Progress userBook={userBook} />,
      },
      {
        key: 'rating',
        header: 'Rating',
        value: (userBook) => userBook.rating ?? 0,
        sortable: true,
        width: '8rem',
        cell: (userBook) => <Rating value={userBook.rating} />,
      },
      {
        key: 'startedAt',
        header: 'Started',
        value: (userBook) => userBook.startedAt,
        sortable: true,
        width: '9rem',
        cell: (userBook) => formatDate(userBook.startedAt),
      },
    ],
    [search],
  )

  const summary = () => {
    if (userBooks.isPending) return 'Loading your books…'
    if (total === 0) return 'No books on your shelf yet.'
    if (hasFilters) return `${items.length} of ${total} ${total === 1 ? 'book' : 'books'}`
    const parts = userBookStatuses
      .filter((status) => counts[status] > 0)
      .map((status) => `${counts[status]} ${userBookStatusLabels[status].toLowerCase()}`)
    return `${total} ${total === 1 ? 'book' : 'books'} · ${parts.join(' · ')}`
  }

  return (
    <main className="w-full">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="m-0 [font-family:var(--ui-font-signature)] text-3xl font-normal">
              My Books
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">{summary()}</p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button icon="add" size="sm" onClick={() => setAdding(true)}>
              Add Book
            </Button>
            <ToggleBar label="My books view">
              {(
                [
                  ['cards', 'Card View', 'grid_view'],
                  ['table', 'Table View', 'table_rows'],
                ] as const
              ).map(([mode, label, icon]) => (
                <ToggleBarItem
                  key={mode}
                  size="sm"
                  aria-label={label}
                  tooltip={label}
                  active={view === mode}
                  onClick={() => changeView(mode)}
                >
                  <span className="material-icons">{icon}</span>
                </ToggleBarItem>
              ))}
            </ToggleBar>
          </div>
        </header>

        <section
          className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          aria-label="Filter your books"
        >
          <div className="relative w-full sm:max-w-xs">
            <Input
              type="text"
              size="sm"
              aria-label="Search your books"
              placeholder="Search title, author, review, or notes…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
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

          <label className="flex items-center gap-2 text-xs text-(--ui-text-dim)">
            <span className="uppercase tracking-widest">Status</span>
            <span className="relative inline-flex items-center">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as 'all' | UserBookStatus)
                }
                className="h-9 w-full max-w-[220px] cursor-pointer appearance-none rounded-[var(--ui-radius)] border border-(--ui-border) bg-black/20 py-0 pl-3 pr-9 text-sm text-(--ui-text) outline-none transition-colors focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)] [[data-theme=light]_&]:bg-white/90"
              >
                <option
                  value="all"
                  className="bg-[#1d2026] text-[#e5e7eb] [[data-theme=light]_&]:bg-[#f4f6f8] [[data-theme=light]_&]:text-[#0f172a]"
                >
                  All Statuses
                </option>
                {userBookStatuses.map((status) => (
                  <option
                    key={status}
                    value={status}
                    className="bg-[#1d2026] text-[#e5e7eb] [[data-theme=light]_&]:bg-[#f4f6f8] [[data-theme=light]_&]:text-[#0f172a]"
                  >
                    {userBookStatusLabels[status]}
                  </option>
                ))}
              </select>
              <span
                className="material-icons pointer-events-none absolute right-2 text-[18px] text-(--ui-text-dim)"
                aria-hidden="true"
              >
                expand_more
              </span>
            </span>
          </label>
        </section>

        {userBooks.isPending ? (
          <LoadingState />
        ) : userBooks.isError ? (
          <StatusCard
            icon="cloud_off"
            title="Could not load your books"
            description={
              userBooks.error instanceof Error
                ? userBooks.error.message
                : 'Try again in a moment.'
            }
            actionLabel="Try again"
            onAction={() => void userBooks.refetch()}
          />
        ) : items.length === 0 ? (
          <StatusCard
            icon={total > 0 ? 'search_off' : 'auto_stories'}
            title={total > 0 ? 'No books match your filters' : 'Your shelf is empty'}
            description={
              total > 0
                ? 'Try a different search or status.'
                : 'Add books from the library to track what you are reading.'
            }
            actionLabel={total > 0 ? 'Clear Filters' : 'Add Book'}
            onAction={
              total > 0
                ? () => {
                    setSearch('')
                    setStatusFilter('all')
                  }
                : () => setAdding(true)
            }
          />
        ) : view === 'cards' ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((userBook) => (
              <li key={userBook.id} className="min-w-0">
                <UserBookCard
                  userBook={userBook}
                  search={search}
                  onOpen={() => openDialog(userBook, 'view')}
                  onEdit={() => openDialog(userBook, 'edit')}
                  onDelete={() => openDialog(userBook, 'delete')}
                />
              </li>
            ))}
          </ul>
        ) : (
          <DataGrid
            caption="Books on your shelf"
            columns={columns}
            rows={items}
            getRowKey={(userBook) => userBook.id}
            rowLabel={(userBook) => `View ${userBook.book.title}`}
            onRowActivate={(userBook) => openDialog(userBook, 'view')}
            actions={actions}
            actionKeys="ed"
            reorderable
            resizable
            pagination
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            highlightTerm={search}
          />
        )}
      </div>

      {dialog && (
        <UserBookDialog
          key={`${dialog.userBook.id}-${dialog.mode}`}
          userBook={dialog.userBook}
          initialMode={dialog.mode}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            void api.invalidate(['userbooks'])
          }}
        />
      )}

      {adding && (
        <AddUserBookDialog
          existingBookIds={existingBookIds}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            void api.invalidate(['userbooks'])
          }}
        />
      )}
    </main>
  )
}
