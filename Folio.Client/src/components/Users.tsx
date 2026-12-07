import { useMemo, useState, type SubmitEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useStoredState } from '@sarund/api'
import {
  ApiErrorCard,
  Avatar,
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
  PillContainer,
  Select,
  ToggleBar,
  ToggleBarItem,
  type DataGridAction,
  type DataGridColumnSpec,
} from '@sarund/ui'
import { api } from '../lib/api'
import { useUser } from '../lib/auth'
import type { UserAccount, UserRole } from '../lib/users'

const roleOptions: { value: UserRole; label: string }[] = [
  { value: 'User', label: 'User' },
  { value: 'Admin', label: 'Admin' },
]

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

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

type DialogMode = 'view' | 'edit' | 'delete'

function UserDialog({
  account,
  initialMode,
  isSelf,
  onClose,
  onSaved,
}: {
  account: UserAccount
  initialMode: DialogMode
  isSelf: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const [mode, setMode] = useState<DialogMode>(initialMode)
  const [username, setUsername] = useState(account.username)
  const [email, setEmail] = useState(account.email)
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>(account.role)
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

    if (!username.trim() || !email.trim()) {
      setError('Username and email are required.')
      return
    }

    if (password && password.length < 12) {
      setError('Password must be at least 12 characters.')
      return
    }

    void submit(async () => {
      await api.method.patch<UserAccount>(`/users/${account.id}`, {
        username: username.trim(),
        email: email.trim(),
        ...(password ? { password } : {}),
      })

      if (role !== account.role) {
        await api.method.patch<UserAccount>(`/users/${account.id}/role`, { role })
      }
    })
  }

  const footer =
    mode === 'view' ? (
      <>
        <Button key="close" variant="secondary" icon="close" onClick={onClose}>
          Close
        </Button>
        {!isSelf && (
          <>
            <Button
              key="edit"
              variant="primary"
              icon="edit"
              onClick={() => setMode('edit')}
            >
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
    )
    : mode === 'edit' ? (
      <>
        <Button key="cancel" variant="secondary" icon="close" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button key="save" type="submit" form="user-edit-form" icon="save" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </>
    ) : (
      <>
        <Button key="cancel" variant="secondary" icon="close" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          key="delete"
          variant="danger"
          icon="delete_outline"
          disabled={saving}
          onClick={() => void submit(() => api.method.delete<void>(`/users/${account.id}`))}
        >
          {saving ? 'Deleting…' : 'Delete User'}
        </Button>
      </>
    )

  return (
    <Modal
      open
      size="md-wide"
      title={mode === 'view' ? account.username : mode === 'edit' ? `Edit "${account.username}"` : `Delete "${account.username}"`}
      onClose={onClose}
      footer={footer}
    >
      {mode === 'view' && (
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={account.username} size="lg" className="size-16 text-lg" />
            <div className="min-w-0">
              <h3 className="m-0 flex items-center gap-2 text-lg/snug font-medium">
                <span className="truncate">{account.username}</span>
                {isSelf && (
                  <span className="flex-none text-[10px] tracking-widest text-(--ui-text-dim) uppercase">
                    You
                  </span>
                )}
              </h3>
              <p className="m-0 mt-1 truncate text-sm text-(--ui-text-dim)">{account.email}</p>
            </div>
          </div>

          <dl className="m-0 grid grid-cols-2 gap-3">
            <div>
              <dt className="text-[11px] tracking-widest text-(--ui-text-dim) uppercase">Role</dt>
              <dd className="m-0 mt-0.5 text-sm">
                <Pill tone={account.role === 'Admin' ? 'accent' : 'info'}>{account.role}</Pill>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] tracking-widest text-(--ui-text-dim) uppercase">User ID</dt>
              <dd className="m-0 mt-0.5 font-mono text-xs break-all">{account.id}</dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-widest text-(--ui-text-dim) uppercase">Created</dt>
              <dd className="m-0 mt-0.5 text-sm">
                <time dateTime={account.createdAt} title={formatDate(account.createdAt)}>
                  {formatDate(account.createdAt)}
                </time>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-widest text-(--ui-text-dim) uppercase">Updated</dt>
              <dd className="m-0 mt-0.5 text-sm">
                <time dateTime={account.updatedAt} title={formatDate(account.updatedAt)}>
                  {formatDate(account.updatedAt)}
                </time>
              </dd>
            </div>
          </dl>
        </div>
      )}

      {mode === 'edit' && (
        <Form id="user-edit-form" onSubmit={save}>
          <FormRow>
            <Input
              label="Username"
              required
              value={username}
              disabled={saving}
              onChange={(event) => setUsername(event.target.value)}
            />
            <Input
              label="Email"
              type="email"
              required
              value={email}
              disabled={saving}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormRow>
          <FormRow>
            <Input
              label="New password"
              type="password"
              hint="Leave blank to keep the current password."
              autoComplete="new-password"
              value={password}
              disabled={saving}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Select
              label="Role"
              value={role}
              disabled={saving || isSelf}
              hint={isSelf ? 'You cannot change your own role.' : undefined}
              onChange={(event) => setRole(event.target.value as UserRole)}
              options={roleOptions}
            />
          </FormRow>
          {error && <FormError>{error}</FormError>}
        </Form>
      )}

      {mode === 'delete' && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm">
            Delete <strong>{account.username}</strong>?
          </p>
          <p className="m-0 text-sm text-(--ui-text-dim)">
            This permanently removes the account and its refresh token. This cannot be undone.
          </p>
          {error && <FormError>{error}</FormError>}
        </div>
      )}
    </Modal>
  )
}

function AddUserDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('User')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!username.trim() || !email.trim() || password.length < 12) {
      setError('Username, email, and a password of at least 12 characters are required.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const created = await api.method.post<UserAccount>('/users', {
        username: username.trim(),
        email: email.trim(),
        password,
      })

      if (role !== 'User') {
        await api.method.patch<UserAccount>(`/users/${created.id}/role`, { role })
      }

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
      title="Add User"
      description="Create a new Folio account."
      onClose={onClose}
      footer={
        <>
          <Button key="cancel" variant="secondary" icon="close" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button key="add" type="submit" form="add-user-form" icon="person_add" disabled={saving}>
            {saving ? 'Adding…' : 'Add User'}
          </Button>
        </>
      }
    >
<Form id="add-user-form" onSubmit={save}>
          <FormRow>
            <Input
              label="Username"
              required
              autoComplete="off"
              value={username}
              disabled={saving}
              onChange={(event) => setUsername(event.target.value)}
            />
            <Input
              label="Email"
              type="email"
              required
              autoComplete="off"
              value={email}
              disabled={saving}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormRow>
          <FormRow>
            <Input
              label="Password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              disabled={saving}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Select
              label="Role"
              value={role}
              disabled={saving}
              onChange={(event) => setRole(event.target.value as UserRole)}
              options={roleOptions}
            />
          </FormRow>
          {error && <FormError>{error}</FormError>}
        </Form>
    </Modal>
  )
}

export function Users() {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all')
  const [dialog, setDialog] = useState<{ account: UserAccount; mode: DialogMode } | null>(null)
  const [adding, setAdding] = useState(false)
  const [pageSize, setPageSize] = useStoredState('folio-users-page-size', 10, {
    storage: 'session',
  })
  const [view, setView] = useState<'pills' | 'table'>(() => {
    try {
      return localStorage.getItem('folio-users-view') === 'table' ? 'table' : 'pills'
    } catch {
      return 'pills'
    }
  })
  const currentUser = useUser()
  const users = useQuery(api.get<UserAccount[]>(['users'], '/users'))

  function changeView(next: 'pills' | 'table') {
    setView(next)
    try {
      localStorage.setItem('folio-users-view', next)
    } catch {
      // The view switch still works when storage is unavailable.
    }
  }

  const items = useMemo(() => {
    const term = search.trim().toLowerCase()

    return (users.data ?? []).filter(
      (account) =>
        (roleFilter === 'all' || account.role === roleFilter) &&
        (!term ||
          account.username.toLowerCase().includes(term) ||
          account.email.toLowerCase().includes(term)),
    )
  }, [users.data, search, roleFilter])

  const total = users.data?.length ?? 0
  const hasFilters = search.trim().length > 0 || roleFilter !== 'all'
  const adminCount = (users.data ?? []).filter((account) => account.role === 'Admin').length

  const actions: DataGridAction<UserAccount>[] = [
    {
      key: 'e',
      label: 'Edit',
      icon: 'edit',
      tone: 'accent',
      onSelect: (account) => setDialog({ account, mode: 'edit' }),
    },
    {
      key: 'd',
      label: 'Delete',
      icon: 'delete_outline',
      tone: 'danger',
      hidden: (account) => account.id === currentUser?.id,
      onSelect: (account) => setDialog({ account, mode: 'delete' }),
    },
  ]

  const columns = useMemo<DataGridColumnSpec<UserAccount>[]>(
    () => [
      {
        key: 'user',
        header: 'User',
        value: (account) => `${account.username} ${account.email}`,
        sortable: true,
        filterable: true,
        searchable: true,
        cell: (account) => (
          <div className="flex items-center gap-3">
            <Avatar name={account.username} size="sm" />
            <div className="min-w-0">
              <div className="truncate font-medium">
                <HighlightText text={account.username} terms={[search]} />
                {account.id === currentUser?.id && (
                  <span className="ml-1.5 text-[10px] tracking-widest text-(--ui-text-dim) uppercase">
                    You
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-(--ui-text-dim)">
                <HighlightText text={account.email} terms={[search]} />
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        value: (account) => account.role,
        sortable: true,
        filterable: true,
        searchable: true,
        width: '8rem',
        cell: (account) => (
          <Pill tone={account.role === 'Admin' ? 'accent' : 'info'}>
            {account.role}
          </Pill>
        ),
      },
      {
        key: 'createdAt',
        header: 'Created',
        value: (account) => account.createdAt,
        sortable: true,
        width: '10rem',
        cell: (account) => formatDate(account.createdAt),
      },
    ],
    [currentUser?.id, search],
  )

  const summary = () => {
    if (users.isPending) return 'Loading users…'
    if (total === 0) return 'No users found.'
    if (hasFilters) return `${items.length} of ${total} ${total === 1 ? 'User' : 'Users'}`
    return `${total} ${total === 1 ? 'User' : 'Users'} · ${adminCount} ${adminCount === 1 ? 'Admin' : 'Admins'}`
  }

  return (
    <main className="w-full">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="m-0 [font-family:var(--ui-font-signature)] text-3xl font-normal">
              Users
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">{summary()}</p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button icon="person_add" size="sm" onClick={() => setAdding(true)}>
              Add User
            </Button>
            <ToggleBar label="User view">
              {(
                [
                  ['pills', 'Pill View', 'featured_play_list'],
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
          aria-label="Filter users"
        >
          <div className="relative w-full sm:max-w-xs">
            <Input
              type="text"
              size="sm"
              aria-label="Search users"
              placeholder="Search username or email…"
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
            <span className="tracking-widest uppercase">Role</span>
            <span className="relative inline-flex items-center">
              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value as 'all' | UserRole)}
                className="h-9 w-full max-w-55 cursor-pointer appearance-none rounded-(--ui-radius) border border-(--ui-border) bg-black/20 py-0 pr-9 pl-3 text-sm text-(--ui-text) transition-colors outline-none focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)] in-data-[theme=light]:bg-white/90"
              >
                <option
                  value="all"
                  className="bg-[#1d2026] text-[#e5e7eb] in-data-[theme=light]:bg-[#f4f6f8] in-data-[theme=light]:text-[#0f172a]"
                >
                  All Roles
                </option>
                {roleOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    className="bg-[#1d2026] text-[#e5e7eb] in-data-[theme=light]:bg-[#f4f6f8] in-data-[theme=light]:text-[#0f172a]"
                  >
                    {option.label}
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

        {users.isPending ? (
          <Loading label="Loading users…" count={6} />
        ) : users.isError ? (
          <ApiErrorCard
            status={(users.error as { status?: number })?.status}
            message={(users.error as { message?: string })?.message}
            onRetry={() => void users.refetch()}
          />
        ) : items.length === 0 ? (
          <StatusCard
            icon={total > 0 ? 'search_off' : 'group'}
            title={total > 0 ? 'No users match your filters' : 'No users found'}
            description={
              total > 0 ? 'Try a different search or role.' : 'Create the first user account.'
            }
            actionLabel={total > 0 ? 'Clear Filters' : 'Add User'}
            onAction={
              total > 0
                ? () => {
                    setSearch('')
                    setRoleFilter('all')
                  }
                : () => setAdding(true)
            }
          />
        ) : view === 'pills' ? (
          <PillContainer
            items={items}
            getKey={(account) => account.id}
            renderAvatar={(account) => (
              <Avatar name={account.username} size="md" />
            )}
            renderContent={(account) => (
              <div
                role="button"
                tabIndex={0}
                aria-label={`View ${account.username}`}
                className="cursor-pointer rounded-(--ui-radius) outline-none focus-visible:ring-2 focus-visible:ring-(--ui-accent)"
                onClick={() => setDialog({ account, mode: 'view' })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setDialog({ account, mode: 'view' })
                  }
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">
                    <HighlightText text={account.username} terms={[search]} />
                  </span>
                  {account.id === currentUser?.id && (
                    <span className="flex-none text-[10px] tracking-widest text-(--ui-text-dim) uppercase">
                      You
                    </span>
                  )}
                </div>
                <div className="truncate text-xs text-(--ui-text-dim)">
                  <HighlightText text={account.email} terms={[search]} />
                </div>
                <dl className="mt-0.5 flex min-w-0 text-[10px] text-(--ui-text-dim)">
                  <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
                    <dt className="shrink-0">Created -</dt>
                    <dd className="m-0 min-w-0 truncate">
                      <time
                        dateTime={account.createdAt}
                        title={formatDate(account.createdAt)}
                      >
                        {formatDate(account.createdAt)}
                      </time>
                    </dd>
                  </div>
                </dl>
              </div>
            )}
            renderActions={(account) => (
              <>
                <IconButton
                  size="sm"
                  aria-label={`Edit ${account.username}`}
                  className="hover:text-(--ui-accent)"
                  onClick={() => setDialog({ account, mode: 'edit' })}
                >
                  <span className="material-icons">edit</span>
                </IconButton>
                {account.id !== currentUser?.id && (
                  <IconButton
                    size="sm"
                    aria-label={`Delete ${account.username}`}
                    className="hover:text-red-500"
                    onClick={() => setDialog({ account, mode: 'delete' })}
                  >
                    <span className="material-icons">delete_outline</span>
                  </IconButton>
                )}
              </>
            )}
            renderTrailing={(account) => (
              <Pill size="sm" tone={account.role === 'Admin' ? 'accent' : 'info'}>
                {account.role}
              </Pill>
            )}
          />
        ) : (
          <DataGrid
            caption="Folio users"
            columns={columns}
            rows={items}
            getRowKey={(account) => account.id}
            rowLabel={(account) => `Edit ${account.username}`}
            onRowActivate={(account) => setDialog({ account, mode: 'view' })}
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
        <UserDialog
          key={`${dialog.account.id}-${dialog.mode}`}
          account={dialog.account}
          initialMode={dialog.mode}
          isSelf={dialog.account.id === currentUser?.id}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            void api.invalidate(['users'])
            void api.invalidate(['userbooks'])
            void api.invalidate(['refresh-tokens'])
          }}
        />
      )}

      {adding && (
        <AddUserDialog
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            void api.invalidate(['users'])
          }}
        />
      )}
    </main>
  )
}
