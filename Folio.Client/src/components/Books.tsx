import { useMemo, useState, type ReactNode, type SubmitEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useStoredState } from '@sarund/api'
import {
  ApiErrorCard,
  Button,
  Card,
  DataGrid,
  Form,
  FormError,
  FormRow,
  HighlightText,
  IconButton,
  Input,
  Loading,
  Modal,
  Pill,
  Textarea,
  ToggleBar,
  ToggleBarItem,
  cn,
  type DataGridAction,
  type DataGridColumnSpec,
} from '@sarund/ui'
import { api } from '../lib/api'
import { useUser } from '../lib/auth'
import {
  coverUrl,
  normalizeTopics,
  parseTopics,
  type Book,
  type GoogleBookResult,
} from '../lib/books'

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

/* ── Cover ───────────────────────────────────────────────────────────────── */

function BookCover({ book, className }: { book: Book; className?: string }) {
  const cover = coverUrl(book.thumbnail)

  if (cover) {
    return (
      <img
        src={cover}
        alt=""
        loading="lazy"
        className={cn('size-full object-cover', className)}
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
        `flex size-full items-center justify-center bg-[linear-gradient(145deg,rgba(96,165,250,0.24),rgba(37,99,235,0.08)_55%,rgba(15,23,42,0.5))]`,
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

/* ── Topic badges ────────────────────────────────────────────────────────── */

const topicPalette = [
  'border-sky-400/30 bg-sky-500/15 text-sky-300 [[data-theme=light]_&]:text-sky-700',
  'border-violet-400/30 bg-violet-500/15 text-violet-300 [[data-theme=light]_&]:text-violet-700',
  'border-amber-400/30 bg-amber-500/15 text-amber-300 [[data-theme=light]_&]:text-amber-700',
  'border-emerald-400/30 bg-emerald-500/15 text-emerald-300 [[data-theme=light]_&]:text-emerald-700',
  'border-rose-400/30 bg-rose-500/15 text-rose-300 [[data-theme=light]_&]:text-rose-700',
  'border-cyan-400/30 bg-cyan-500/15 text-cyan-300 [[data-theme=light]_&]:text-cyan-700',
  'border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300 [[data-theme=light]_&]:text-fuchsia-700',
  'border-orange-400/30 bg-orange-500/15 text-orange-300 [[data-theme=light]_&]:text-orange-700',
  'border-teal-400/30 bg-teal-500/15 text-teal-300 [[data-theme=light]_&]:text-teal-700',
  'border-indigo-400/30 bg-indigo-500/15 text-indigo-300 [[data-theme=light]_&]:text-indigo-700',
]

function colorFor(topic: string) {
  let hash = 0
  for (let index = 0; index < topic.length; index += 1) {
    hash = (hash * 31 + topic.charCodeAt(index)) | 0
  }

  return topicPalette[Math.abs(hash) % topicPalette.length]
}

function TopicPills({ topics, max }: { topics: string[]; max?: number }) {
  const normalizedTopics = normalizeTopics(topics)
  const limit = max ?? normalizedTopics.length

  return (
    <div className="flex flex-wrap gap-1">
      {normalizedTopics.slice(0, limit).map((topic) => (
        <Pill
          key={topic}
          title={topic}
          className={cn(
            'max-w-40 min-w-0 [&>span:last-child]:truncate [&>span:last-child]:whitespace-nowrap',
            colorFor(topic),
          )}
        >
          {topic}
        </Pill>
      ))}
      {normalizedTopics.length > limit && (
        <span className="px-1 text-[11px] text-(--ui-text-dim)">
          +{normalizedTopics.length - limit}
        </span>
      )}
    </div>
  )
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
    <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center in-data-[theme=light]:shadow-[0_10px_30px_-24px_rgba(15,23,42,0.18)]">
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

function BookCard({
  book,
  canEdit,
  search,
  onOpen,
  onEdit,
  onDelete,
}: {
  book: Book
  canEdit: boolean
  search: string
  onOpen: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Card
      className="flex h-full cursor-pointer flex-col overflow-hidden p-0 shadow-none transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-18px_rgba(255,255,255,0.14)] in-data-[theme=light]:hover:shadow-[0_12px_26px_-20px_rgba(15,23,42,0.4)] motion-reduce:hover:translate-y-0"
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
      <div className="relative aspect-5/6 overflow-hidden bg-white/4 in-data-[theme=light]:bg-zinc-900/4">
        <BookCover book={book} />

        {canEdit && (
          <div
            data-card-action
            className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 rounded-full border border-white/12 bg-black/45 p-0.5 backdrop-blur-sm in-data-[theme=light]:border-black/8 in-data-[theme=light]:bg-white/80"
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
              aria-label="Delete"
              className="hover:text-red-500"
              onClick={(event) => {
                event.stopPropagation()
                onDelete()
              }}
            >
              <span className="material-icons">delete_outline</span>
            </IconButton>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h2 className="m-0 line-clamp-2 text-[13px] leading-snug font-medium">
          <HighlightText text={book.title} terms={[search]} />
        </h2>
        <p className="m-0 truncate text-[11px] text-(--ui-text-dim)">
          <HighlightText text={book.author ?? 'Unknown author'} terms={[search]} />
        </p>
        {book.topics.length > 0 && <TopicPills topics={book.topics} max={2} />}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[10px] text-(--ui-text-dim)">
          <span>{book.publishedYear ?? 'Year unknown'}</span>
          <span>{book.pageCount > 0 ? `${book.pageCount} pages` : 'Pages unknown'}</span>
        </div>
      </div>
    </Card>
  )
}

/* ── Dialog ──────────────────────────────────────────────────────────────── */

type DialogMode = 'view' | 'edit' | 'delete'

type BookForm = Record<
  'title' | 'author' | 'pageCount' | 'publishedYear' | 'topics' | 'description' | 'thumbnail',
  string
>

const formFields: {
  key: keyof BookForm
  label: string
  type?: 'number'
  required?: boolean
  min?: number
  hint?: string
}[] = [
  { key: 'title', label: 'Title', required: true },
  { key: 'author', label: 'Author' },
  { key: 'pageCount', label: 'Page count', type: 'number', min: 0, required: true },
  { key: 'publishedYear', label: 'Published year', type: 'number' },
  { key: 'topics', label: 'Topics', hint: 'Comma or slash separated' },
  { key: 'thumbnail', label: 'Thumbnail URL' },
]

function toForm(book: Book): BookForm {
  return {
    title: book.title,
    author: book.author ?? '',
    pageCount: String(book.pageCount),
    publishedYear: book.publishedYear?.toString() ?? '',
    topics: book.topics.join(', '),
    description: book.description ?? '',
    thumbnail: book.thumbnail ?? '',
  }
}

function BookDialog({
  book,
  initialMode,
  canEdit,
  onClose,
  onSaved,
}: {
  book: Book
  initialMode: DialogMode
  canEdit: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const [mode, setMode] = useState<DialogMode>(initialMode)
  const [form, setForm] = useState<BookForm>(() => toForm(book))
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

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Title is required.')
      return
    }
    if (!form.pageCount.trim()) {
      setError('Page count is required.')
      return
    }

    void submit(() =>
      api.method.patch<Book>(`/books/${book.id}`, {
        title: form.title.trim(),
        author: form.author.trim(),
        pageCount: Number.parseInt(form.pageCount, 10) || 0,
        publishedYear: form.publishedYear.trim()
          ? Number.parseInt(form.publishedYear, 10)
          : null,
        topics: parseTopics(form.topics),
        description: form.description.trim(),
        thumbnail: form.thumbnail.trim(),
      }),
    )
  }

  function renderField({ key, label, ...props }: (typeof formFields)[number]) {
    return (
      <Input
        key={key}
        label={label}
        value={form[key]}
        disabled={saving}
        onChange={(event) =>
          setForm((current) => ({ ...current, [key]: event.target.value }))
        }
        {...props}
      />
    )
  }

  const footer =
    mode === 'view' ? (
      <>
        <Button key="close" variant="secondary" icon="close" onClick={onClose}>
          Close
        </Button>
        {canEdit && (
          <>
            <Button key="edit" variant="primary" icon="edit" onClick={() => setMode('edit')}>
              Edit
            </Button>
            <Button
              key="delete"
              variant="danger"
              icon="delete_outline"
              onClick={() => setMode('delete')}
            >
              Delete
            </Button>
          </>
        )}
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
            form="book-edit-form"
            icon="save"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        ) : (
          <Button
            key="confirm-delete"
            variant="danger"
            icon="delete"
            onClick={() => void submit(() => api.method.delete<void>(`/books/${book.id}`))}
            disabled={saving}
          >
            {saving ? 'Deleting…' : 'Delete'}
          </Button>
        )}
      </>
    )

  const details: { label: string; value: ReactNode }[] = [
    { label: 'Pages', value: book.pageCount || '—' },
    { label: 'Published', value: book.publishedYear ?? '—' },
    {
      label: 'Book ID',
      value: <span className="font-mono text-xs break-all">{book.id}</span>,
    },
    {
      label: 'Thumbnail',
      value: book.thumbnail ? (
        <a
          className="text-(--ui-accent) underline underline-offset-2"
          href={book.thumbnail}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open cover
        </a>
      ) : (
        '—'
      ),
    },
  ]

  return (
    <Modal
      open
      size="lg"
      title={
        mode === 'edit'
          ? `Edit "${book.title}"`
          : mode === 'delete'
            ? `Delete "${book.title}"`
            : book.title
      }
      onClose={onClose}
      footer={footer}
    >
      {mode === 'view' && (
        <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
          <div className="aspect-3/4 overflow-hidden rounded-(--ui-radius) border border-(--ui-border) bg-white/4 in-data-[theme=light]:bg-zinc-900/4">
            <BookCover book={book} />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <h3 className="m-0 text-lg/snug font-medium">{book.title}</h3>
              <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">
                {book.author ?? 'Unknown author'}
              </p>
            </div>

            {book.topics.length > 0 && <TopicPills topics={book.topics} />}

            {book.description && (
              <div
                className="space-y-3 text-sm/relaxed text-(--ui-text-dim) [&_p]:m-0"
                dangerouslySetInnerHTML={{ __html: book.description }}
              />
            )}

            <dl className="m-0 grid grid-cols-2 gap-3">
              {details.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-[11px] tracking-widest text-(--ui-text-dim) uppercase">
                    {label}
                  </dt>
                  <dd className="m-0 mt-0.5 text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {mode === 'edit' && (
        <Form id="book-edit-form" onSubmit={save}>
          <FormRow>
            {formFields.slice(0, 2).map(renderField)}
          </FormRow>
          <FormRow>
            {formFields.slice(2, 4).map(renderField)}
          </FormRow>
          <FormRow>
            {formFields.slice(4).map(renderField)}
          </FormRow>
          <Textarea
            label="Description"
            rows={4}
            value={form.description}
            disabled={saving}
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
          />
          {error && <FormError>{error}</FormError>}
        </Form>
      )}

      {mode === 'delete' && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">
            Delete <strong>{book.title}</strong> from the library?
          </p>
          <p className="m-0 text-sm text-(--ui-text-dim)">
            This also affects any user shelves that reference this book. This cannot be undone.
          </p>
          {error && <FormError>{error}</FormError>}
        </div>
      )}
    </Modal>
  )
}

/* ── Add book dialog (admin) ────────────────────────────────────────────── */

function AddBookDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<BookForm>(() => ({
    title: '',
    author: '',
    pageCount: '0',
    publishedYear: '',
    topics: '',
    description: '',
    thumbnail: '',
  }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function renderField({ key, label, ...props }: (typeof formFields)[number]) {
    return (
      <Input
        key={key}
        label={label}
        value={form[key]}
        disabled={saving}
        onChange={(event) =>
          setForm((current) => ({ ...current, [key]: event.target.value }))
        }
        {...props}
      />
    )
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Title is required.')
      return
    }
    if (!form.pageCount.trim()) {
      setError('Page count is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await api.method.post<Book>(`/books`, {
        title: form.title.trim(),
        author: form.author.trim() || null,
        pageCount: Number.parseInt(form.pageCount, 10) || 0,
        publishedYear: form.publishedYear.trim()
          ? Number.parseInt(form.publishedYear, 10)
          : null,
        topics: parseTopics(form.topics),
        description: form.description.trim() || null,
        thumbnail: form.thumbnail.trim() || null,
      })
      onSaved()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      size="lg"
      title="Add Book"
      description="Create a new book in the library catalog."
      onClose={onClose}
      footer={
        <>
          <Button key="cancel" variant="secondary" icon="close" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button key="add" type="submit" form="add-book-form" icon="add" disabled={saving}>
            {saving ? 'Adding…' : 'Add Book'}
          </Button>
        </>
      }
    >
      <Form id="add-book-form" onSubmit={save}>
        <FormRow>
          {formFields.slice(0, 2).map(renderField)}
        </FormRow>
        <FormRow>
          {formFields.slice(2, 4).map(renderField)}
        </FormRow>
        <FormRow>
          {formFields.slice(4).map(renderField)}
        </FormRow>
        <Textarea
          label="Description"
          rows={4}
          value={form.description}
          disabled={saving}
          onChange={(event) =>
            setForm((current) => ({ ...current, description: event.target.value }))
          }
        />
        {error && <FormError>{error}</FormError>}
      </Form>
    </Modal>
  )
}

/* ── Import book dialog (admins only) ───────────────────────────────────── */

function ImportBookDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GoogleBookResult[]>([])
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState(new Set<string>())

  function toggleSelection(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleSearch(event?: SubmitEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!query.trim()) return

    setSearching(true)
    setError(null)
    setSelected(new Set())
    try {
      const fetched = await api.method.get<GoogleBookResult[]>(
        `/books/search?q=${encodeURIComponent(query.trim())}`,
      )
      setResults(fetched ?? [])
    } catch {
      setError('Failed to search Google Books. Please try again.')
    } finally {
      setSearching(false)
    }
  }

  async function handleImportAll() {
    setImporting(true)
    setError(null)
    try {
      await Promise.all(
        [...selected].map((id) =>
          api.method.post<Book>(`/books/import?volumeId=${encodeURIComponent(id)}`, {}),
        ),
      )
      onSaved()
      setSelected(new Set())
    } catch {
      setError('Failed to import selected books. Please try again.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Modal
      open
      size="lg"
      title="Import Book"
      description="Search Google Books and add a match to the library catalog."
      onClose={onClose}
      footer={
        <>
          <Button key="cancel" variant="secondary" icon="close" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            key="import"
            variant="primary"
            icon="import_export"
            disabled={importing || selected.size === 0}
            onClick={handleImportAll}
          >
            {importing ? 'Importing…' : selected.size === 1 ? 'Import Book' : `Import ${selected.size} Books`}
          </Button>
        </>
      }
    >
      <Form onSubmit={handleSearch}>
        <Input
          label="Search Google Books"
          placeholder="Title, author, or volume ID…"
          value={query}
          disabled={searching || importing}
          onChange={(event) => setQuery(event.target.value)}
          trailing={
            query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 flex size-4 -translate-y-1/2 cursor-pointer items-center justify-center text-(--ui-text-muted) transition-colors hover:text-(--ui-text)"
              >
                <span
                  className="material-icons"
                  style={{ fontSize: '1.1rem', lineHeight: 1, display: 'block' }}
                >
                  close
                </span>
              </button>
            )
          }
        />
        {error && <FormError>{error}</FormError>}
        {searching && <p className="m-0 mt-2 text-sm text-(--ui-text-dim)">Searching…</p>}
      </Form>

      {results.length > 0 && (
        <div className="mt-4 space-y-2">
          {results.map((volume) => {
            const isSelected = selected.has(volume.id)
            return (
              <div
                key={volume.id}
                className={cn(
                  'flex items-center gap-3 rounded-(--ui-radius) border p-3 transition-colors',
                  volume.isImported
                    ? 'cursor-not-allowed opacity-65'
                    : 'cursor-pointer',
                  volume.isImported
                    ? 'border-emerald-400'
                    : isSelected
                    ? 'border-(--ui-accent) ring-1 ring-(--ui-accent)'
                    : 'border-(--ui-border) hover:border-(--ui-text-muted)',
                )}
                onClick={(event) => {
                  if (volume.isImported) return
                  if ((event.target as HTMLElement).closest('input[type=checkbox]')) return
                  toggleSelection(volume.id)
                }}
                aria-label={`Select ${volume.title}`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={volume.isImported}
                  onChange={(event) => {
                    event.stopPropagation()
                    toggleSelection(volume.id)
                  }}
                  className="shrink-0"
                />
                {volume.thumbnail ? (
                  <img
                    src={coverUrl(volume.thumbnail)!}
                    alt=""
                    className="size-16 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex size-16 shrink-0 items-center justify-center rounded-md border border-(--ui-border) bg-white/8 text-[14px] text-(--ui-text-muted)">
                    <span className="material-icons">book</span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate font-medium">
                    <HighlightText text={volume.title ?? 'Untitled'} terms={[query]} />
                  </p>
                  <p className="m-0 mt-0.5 truncate text-xs text-(--ui-text-dim)">
                    <HighlightText
                      text={(volume.authors ?? []).join(', ') || 'Unknown author'}
                      terms={[query]}
                    />
                  </p>
                  {volume.publishedDate && (
                    <p className="m-0 mt-1 text-[10px] tracking-widest text-(--ui-text-dim) uppercase">
                      {volume.publishedDate}
                    </p>
                  )}
                </div>
                {volume.categories && volume.categories.length > 0 && (
                  <div className="ml-auto flex max-w-[45%] min-w-0 flex-wrap items-center justify-end gap-1">
                    {volume.categories
                      .flatMap((category) => parseTopics(category))
                      .map((topic) => (
                        <Pill
                          key={topic}
                          title={topic}
                          className={cn(
                            'max-w-full min-w-0 [&>span:last-child]:truncate [&>span:last-child]:whitespace-nowrap',
                            colorFor(topic),
                          )}
                        >
                          {topic}
                        </Pill>
                      ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}



/* ── Page ────────────────────────────────────────────────────────────── */

export function Books() {
  const [search, setSearch] = useState('')
  const [topicFilter, setTopicFilter] = useState('all')
  const [dialog, setDialog] = useState<{ book: Book; mode: DialogMode } | null>(null)
  const [addDialog, setAddDialog] = useState(false)
  const [importDialog, setImportDialog] = useState(false)
  const { view, changeView } = useViewMode('folio-library-view')
  const [pageSize, setPageSize] = useStoredState('folio-books-page-size', 10, {
    storage: 'session',
  })
  const user = useUser()
  const canEdit = user?.role === 'Admin'
  const books = useQuery(api.get<Book[]>(['books'], '/books'))

  const topics = useMemo(
    () =>
      [...new Set((books.data ?? []).flatMap((book) => normalizeTopics(book.topics)))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [books.data],
  )

  const items = useMemo(() => {
    const term = search.trim().toLowerCase()

    return (books.data ?? []).filter(
      (book) =>
        (topicFilter === 'all' || normalizeTopics(book.topics).includes(topicFilter)) &&
        (!term ||
          book.title.toLowerCase().includes(term) ||
          (book.author ?? '').toLowerCase().includes(term)),
    )
  }, [books.data, search, topicFilter])

  const total = books.data?.length ?? 0
  const hasFilters = search.trim().length > 0 || topicFilter !== 'all'

  function openDialog(book: Book, mode: DialogMode) {
    setDialog({ book, mode })
  }

  const actions: DataGridAction<Book>[] = [
    {
      key: 'e',
      label: 'Edit',
      icon: 'edit',
      tone: 'accent',
      onSelect: (book) => openDialog(book, 'edit'),
    },
    {
      key: 'd',
      label: 'Delete',
      icon: 'delete_outline',
      tone: 'danger',
      onSelect: (book) => openDialog(book, 'delete'),
    },
  ]

  const columns = useMemo<DataGridColumnSpec<Book>[]>(
    () => [
      {
        key: 'book',
        header: 'Book',
        value: (book) => book.title,
        sortable: true,
        filterable: true,
        searchable: true,
        cell: (book) => (
          <div className="flex items-center gap-3">
            <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md border border-(--ui-border) bg-white/4 in-data-[theme=light]:bg-zinc-900/4">
              <BookCover book={book} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-medium">
                <HighlightText text={book.title} terms={[search]} />
              </div>
              <div className="truncate text-xs text-(--ui-text-dim)">
                <HighlightText text={book.author ?? 'Unknown author'} terms={[search]} />
              </div>
            </div>
          </div>
        ),
      },
      'pageCount:6rem>',
      'publishedYear:8rem>',
      {
        key: 'topics',
        header: 'Topics',
        sortable: true,
        filterable: true,
        searchable: true,
        padding: 'px-4 py-2',
        cell: (book) =>
          book.topics.length > 0 ? (
            <TopicPills topics={book.topics} max={2} />
          ) : (
            <span className="text-(--ui-text-dim)">—</span>
          ),
      },
    ],
    [search],
  )

  const summary = () => {
    if (books.isPending) return 'Loading the library…'
    if (total === 0) return 'The library is empty.'
    if (hasFilters) return `${items.length} of ${total} ${total === 1 ? 'book' : 'books'}`
    return `${total} ${total === 1 ? 'Book' : 'Books'} In The Library`
  }

  return (
    <main className="w-full">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="m-0 [font-family:var(--ui-font-signature)] text-3xl font-normal">
              Library
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">{summary()}</p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {canEdit && (
              <Button icon="add" size="sm" onClick={() => setAddDialog(true)}>
                Add Book
              </Button>
            )}
            {canEdit && (
              <Button icon="import_export" size="sm" onClick={() => setImportDialog(true)}>
                Import Book
              </Button>
            )}
            <ToggleBar label="Book view">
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
          aria-label="Filter books"
        >
          <div className="relative w-full sm:max-w-xs">
            <Input
              type="text"
              size="sm"
              aria-label="Search books"
              placeholder="Search title or author…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2 flex size-4 -translate-y-1/2 cursor-pointer items-center justify-center text-(--ui-text-muted) transition-colors hover:text-(--ui-text)"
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
            <span className="tracking-widest uppercase">Topic</span>
            <span className="relative inline-flex items-center">
              <select
                value={topicFilter}
                onChange={(event) => setTopicFilter(event.target.value)}
                className="h-9 w-full max-w-55 cursor-pointer appearance-none rounded-(--ui-radius) border border-(--ui-border) bg-black/20 py-0 pr-9 pl-3 text-sm text-(--ui-text) transition-colors outline-none focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)] in-data-[theme=light]:bg-white/90"
              >
                {['all', ...topics].map((topic) => (
                  <option
                    key={topic}
                    value={topic}
                    className="bg-[#1d2026] text-[#e5e7eb] in-data-[theme=light]:bg-[#f4f6f8] in-data-[theme=light]:text-[#0f172a]"
                  >
                    {topic === 'all' ? 'All Topics' : topic}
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

        

        {books.isPending ? (
          <Loading label="Loading books…" variant="cards" count={10} />
        ) : books.isError ? (
          <ApiErrorCard
            status={(books.error as { status?: number })?.status}
            message={(books.error as { message?: string })?.message}
            onRetry={() => void books.refetch()}
          />
        ) : items.length === 0 ? (
          <StatusCard
            icon={total > 0 ? 'search_off' : 'local_library'}
            title={total > 0 ? 'No books match your filters' : 'The library is empty'}
            description={
              total > 0
                ? 'Try a different search or topic.'
                : 'Books in the catalog will appear here.'
            }
            actionLabel={total > 0 ? 'Clear Filters' : undefined}
            onAction={
              total > 0
                ? () => {
                    setSearch('')
                    setTopicFilter('all')
                  }
                : undefined
            }
          />
        ) : view === 'cards' ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((book) => (
              <li key={book.id} className="min-w-0">
                <BookCard
                  book={book}
                  canEdit={canEdit}
                  search={search}
                  onOpen={() => openDialog(book, 'view')}
                  onEdit={() => openDialog(book, 'edit')}
                  onDelete={() => openDialog(book, 'delete')}
                />
              </li>
            ))}
          </ul>
        ) : (
          <DataGrid
            caption="Library books"
            columns={columns}
            rows={items}
            getRowKey={(book) => book.id}
            rowLabel={(book) => `View ${book.title}`}
            onRowActivate={(book) => openDialog(book, 'view')}
            actions={canEdit ? actions : undefined}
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
        <BookDialog
          key={`${dialog.book.id}-${dialog.mode}`}
          book={dialog.book}
          initialMode={dialog.mode}
          canEdit={canEdit}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            void api.invalidate(['books'])
          }}
        />
      )}

      {addDialog && (
        <AddBookDialog
          onClose={() => setAddDialog(false)}
          onSaved={() => {
            setAddDialog(false)
            void api.invalidate(['books'])
          }}
        />
      )}

      {importDialog && (
        <ImportBookDialog
          onClose={() => setImportDialog(false)}
          onSaved={() => {
            setImportDialog(false)
            void api.invalidate(['books'])
          }}
        />
      )}
    </main>
  )
}
