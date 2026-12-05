import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useStoredState } from '@sarund/api'
import {
  ApiErrorCard,
  Avatar,
  Button,
  Card,
  DataGrid,
  HighlightText,
  IconButton,
  Input,
  Loading,
  Modal,
  Pill,
  PillContainer,
  ToggleBar,
  ToggleBarItem,
  type DataGridAction,
  type DataGridColumnSpec,
} from '@sarund/ui'
import { api } from '../lib/api'
import {
  refreshTokenState,
  type RefreshTokenRecord,
  type RefreshTokenState,
} from '../lib/refreshTokens'

const stateTone = {
  Active: 'success',
  Expired: 'warning',
  Revoked: 'danger',
} as const

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

type ViewMode = 'pills' | 'table'

function useViewMode() {
  const [view, setView] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem('folio-refresh-tokens-view') === 'table' ? 'table' : 'pills'
    } catch {
      return 'pills'
    }
  })

  function changeView(next: ViewMode) {
    setView(next)
    try {
      localStorage.setItem('folio-refresh-tokens-view', next)
    } catch {
      // The view switch still works when storage is unavailable.
    }
  }

  return { view, changeView }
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

export function RefreshTokens() {
  const [search, setSearch] = useState('')
  const [stateFilter, setStateFilter] = useState<'all' | RefreshTokenState>('all')
  const [revoking, setRevoking] = useState<RefreshTokenRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pageSize, setPageSize] = useStoredState('folio-refresh-tokens-page-size', 10, {
    storage: 'session',
  })
  const { view, changeView } = useViewMode()
  const tokens = useQuery(
    api.get<RefreshTokenRecord[]>(['refresh-tokens'], '/admin/refresh-tokens'),
  )

  const items = useMemo(() => {
    const term = search.trim().toLowerCase()

    return (tokens.data ?? []).filter((token) => {
      const state = refreshTokenState(token)
      return (
        (stateFilter === 'all' || state === stateFilter) &&
        (!term ||
          token.username.toLowerCase().includes(term) ||
          token.email.toLowerCase().includes(term))
      )
    })
  }, [tokens.data, search, stateFilter])

  const total = tokens.data?.length ?? 0
  const hasFilters = search.trim().length > 0 || stateFilter !== 'all'
  const counts = useMemo(() => {
    const result: Record<RefreshTokenState, number> = {
      Active: 0,
      Expired: 0,
      Revoked: 0,
    }
    for (const token of tokens.data ?? []) result[refreshTokenState(token)] += 1
    return result
  }, [tokens.data])

  async function revoke() {
    if (!revoking) return

    setSaving(true)
    setError(null)

    try {
      await api.method.post<void>(`/admin/refresh-tokens/${revoking.id}/revoke`, {})
      setRevoking(null)
      void api.invalidate(['refresh-tokens'])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const actions: DataGridAction<RefreshTokenRecord>[] = [
    {
      key: 'r',
      label: 'Revoke',
      icon: 'block',
      tone: 'danger',
      hidden: (token) => refreshTokenState(token) !== 'Active',
      onSelect: (token) => {
        setError(null)
        setRevoking(token)
      },
    },
  ]

  const columns = useMemo<DataGridColumnSpec<RefreshTokenRecord>[]>(
    () => [
      {
        key: 'user',
        header: 'User',
        value: (token) => `${token.username} ${token.email}`,
        sortable: true,
        filterable: true,
        searchable: true,
        cell: (token) => (
          <div className="min-w-0">
            <div className="truncate font-medium">
              <HighlightText text={token.username} terms={[search]} />
            </div>
            <div className="truncate text-xs text-(--ui-text-dim)">
              <HighlightText text={token.email} terms={[search]} />
            </div>
          </div>
        ),
      },
      {
        key: 'state',
        header: 'State',
        value: (token) => refreshTokenState(token),
        sortable: true,
        filterable: true,
        searchable: true,
        width: '8rem',
        cell: (token) => (
          <Pill tone={stateTone[refreshTokenState(token)]}>
            {refreshTokenState(token)}
          </Pill>
        ),
      },
      {
        key: 'createdAt',
        header: 'Created',
        value: (token) => token.createdAt,
        sortable: true,
        width: '12rem',
        cell: (token) => formatDateTime(token.createdAt),
      },
      {
        key: 'expiresOn',
        header: 'Expires',
        value: (token) => token.expiresOn,
        sortable: true,
        width: '12rem',
        cell: (token) => formatDateTime(token.expiresOn),
      },
    ],
    [search],
  )

  const summary = () => {
    if (tokens.isPending) return 'Loading refresh tokens…'
    if (total === 0) return 'No refresh tokens found.'
    if (hasFilters) return `${items.length} of ${total} ${total === 1 ? 'Token' : 'Tokens'}`
    return `${total} ${total === 1 ? 'Token' : 'Tokens'} · ${counts.Active} Active · ${counts.Expired} Expired · ${counts.Revoked} Revoked`
  }

  return (
    <main className="w-full">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="m-0 [font-family:var(--ui-font-signature)] text-3xl font-normal">
              Refresh Tokens
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">{summary()}</p>
          </div>
          <ToggleBar label="Refresh token view" className="self-start sm:self-auto">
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
        </header>

        <section
          className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          aria-label="Filter refresh tokens"
        >
          <div className="relative w-full sm:max-w-xs">
            <Input
              type="text"
              size="sm"
              aria-label="Search refresh tokens"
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
            <span className="tracking-widest uppercase">State</span>
            <span className="relative inline-flex items-center">
              <select
                value={stateFilter}
                onChange={(event) =>
                  setStateFilter(event.target.value as 'all' | RefreshTokenState)
                }
                className="h-9 w-full max-w-55 cursor-pointer appearance-none rounded-(--ui-radius) border border-(--ui-border) bg-black/20 py-0 pr-9 pl-3 text-sm text-(--ui-text) transition-colors outline-none focus:border-zinc-400 focus:shadow-[0_0_0_3px_rgba(96,165,250,0.35)] in-data-[theme=light]:bg-white/90"
              >
                <option
                  value="all"
                  className="bg-[#1d2026] text-[#e5e7eb] in-data-[theme=light]:bg-[#f4f6f8] in-data-[theme=light]:text-[#0f172a]"
                >
                  All States
                </option>
                {(['Active', 'Expired', 'Revoked'] as const).map((state) => (
                  <option
                    key={state}
                    value={state}
                    className="bg-[#1d2026] text-[#e5e7eb] in-data-[theme=light]:bg-[#f4f6f8] in-data-[theme=light]:text-[#0f172a]"
                  >
                    {state}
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

        {tokens.isPending ? (
          <Loading label="Loading refresh tokens…" count={6} />
        ) : tokens.isError ? (
          <ApiErrorCard
            status={(tokens.error as { status?: number })?.status}
            message={(tokens.error as { message?: string })?.message}
            onRetry={() => void tokens.refetch()}
          />
        ) : items.length === 0 ? (
          <StatusCard
            icon={total > 0 ? 'search_off' : 'key_off'}
            title={total > 0 ? 'No tokens match your filters' : 'No refresh tokens found'}
            description={
              total > 0
                ? 'Try a different search or state.'
                : 'Refresh tokens appear here after users sign in.'
            }
            actionLabel={total > 0 ? 'Clear Filters' : undefined}
            onAction={
              total > 0
                ? () => {
                    setSearch('')
                    setStateFilter('all')
                  }
                : undefined
            }
          />
        ) : view === 'pills' ? (
          <PillContainer
            items={items}
            getKey={(token) => token.id}
            renderAvatar={(token) => <Avatar name={token.username} size="md" />}
            renderContent={(token) => (
              <>
                <div className="truncate text-sm font-medium">{token.username}</div>
                <div className="truncate text-xs text-(--ui-text-dim)">{token.email}</div>
                <dl className="mt-0.5 flex min-w-0 flex-col gap-y-0.5 text-[10px] text-(--ui-text-dim)">
                  <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
                    <dt className="shrink-0">Created -</dt>
                    <dd className="m-0 min-w-0 truncate">
                      <time dateTime={token.createdAt} title={formatDateTime(token.createdAt)}>
                        {formatDateTime(token.createdAt)}
                      </time>
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
                    <dt className="shrink-0">Expires -</dt>
                    <dd className="m-0 min-w-0 truncate">
                      <time dateTime={token.expiresOn} title={formatDateTime(token.expiresOn)}>
                        {formatDateTime(token.expiresOn)}
                      </time>
                    </dd>
                  </div>
                </dl>
              </>
            )}
            renderActions={(token) => {
              const state = refreshTokenState(token)

              return state === 'Active' ? (
                <IconButton
                  size="sm"
                  aria-label={`Revoke ${token.username}'s token`}
                  className="hover:text-red-500"
                  onClick={() => {
                    setError(null)
                    setRevoking(token)
                  }}
                >
                  <span className="material-icons">block</span>
                </IconButton>
              ) : null
            }}
            renderTrailing={(token) => {
              const state = refreshTokenState(token)

              return (
                <Pill size="sm" tone={stateTone[state]}>
                  {state}
                </Pill>
              )
            }}
          />
        ) : (
          <DataGrid
            caption="Refresh tokens"
            columns={columns}
            rows={items}
            getRowKey={(token) => String(token.id)}
            actions={actions}
            actionKeys="r"
            reorderable
            resizable
            pagination
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            highlightTerm={search}
          />
        )}
      </div>

      {revoking && (
        <Modal
          open
          size="sm"
          title={`Revoke ${revoking.username}'s token?`}
          onClose={() => setRevoking(null)}
          footer={
            <>
              <Button
                key="cancel"
                variant="secondary"
                icon="close"
                onClick={() => setRevoking(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                key="revoke"
                variant="danger"
                icon="block"
                onClick={() => void revoke()}
                disabled={saving}
              >
                {saving ? 'Revoking…' : 'Revoke Token'}
              </Button>
            </>
          }
        >
          <p className="m-0 text-sm">
            This revokes <strong>{revoking.username}</strong>'s refresh token. They will need to
            sign in again once their current access token expires.
          </p>
          {error && (
            <p className="m-0 mt-2 text-sm text-[#f87171]" role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </main>
  )
}
