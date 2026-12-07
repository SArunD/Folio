import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ApiErrorCard,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Chart,
  type ChartDatum,
  type ChartSeries,
} from '@sarund/ui'
import { api } from '../lib/api'
import { useUser } from '../lib/auth'
import {
  refreshTokenState,
  type RefreshTokenRecord,
  type RefreshTokenState,
} from '../lib/refreshTokens'
import {
  progressPercent,
  userBookStatusLabels,
  userBookStatuses,
  type UserBook,
  type UserBookStatus,
} from '../lib/userBooks'
import { type Book } from '../lib/books'
import type { UserAccount } from '../lib/users'

const statusColors: Record<UserBookStatus, string> = {
  WantToRead: 'var(--ui-chart-1)',
  Reading: 'var(--ui-chart-2)',
  Completed: 'var(--ui-chart-3)',
  Dropped: 'var(--ui-chart-4)',
}

function StatCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: string
  label: string
  value: number | string
  detail: string
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-[11px] tracking-widest text-(--ui-text-dim) uppercase">{label}</p>
          <p className="m-0 mt-2 text-3xl leading-none font-medium">{value}</p>
        </div>
        <span className="material-icons text-xl text-(--ui-accent)" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="m-0 mt-2 text-xs text-(--ui-text-dim)">{detail}</p>
    </Card>
  )
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-75 animate-pulse rounded-(--ui-radius-lg) border border-(--ui-border) bg-white/4 in-data-[theme=light]:bg-zinc-900/4 motion-reduce:animate-none"
        />
      ))}
    </div>
  )
}

export function Dashboard() {
  const user = useUser()
  const isAdmin = user?.role === 'Admin'
  const userBooks = useQuery(api.get<UserBook[]>(['userbooks'], '/userbooks'))
  const users = useQuery({
    ...api.get<UserAccount[]>(['users'], '/users'),
    enabled: isAdmin,
  })
  const tokens = useQuery({
    ...api.get<RefreshTokenRecord[]>(['refresh-tokens'], '/admin/refresh-tokens'),
    enabled: isAdmin,
  })
  const library = useQuery({
    ...api.get<Book[]>(['books'], '/books'),
    enabled: isAdmin,
  })
  const books = useMemo(() => userBooks.data ?? [], [userBooks.data])

  const libraryStats = useMemo(() => {
    const items = library.data ?? []
    const total = items.length
    const topics = [...new Set(items.flatMap((b) => b.topics))]
    const totalPages = items.reduce((sum, b) => sum + b.pageCount, 0)
    return {
      total,
      topics,
      totalPages,
      avgPages: total > 0 ? Math.round(totalPages / total) : 0,
    }
  }, [library.data])

  const counts = useMemo(() => {
    const result: Record<UserBookStatus, number> = {
      WantToRead: 0,
      Reading: 0,
      Completed: 0,
      Dropped: 0,
    }

    for (const userBook of books) result[userBook.status] += 1
    return result
  }, [books])

  const statusData = useMemo<ChartDatum[]>(
    () =>
      userBookStatuses
        .map((status) => ({
          status: userBookStatusLabels[status],
          books: counts[status],
        }))
        .filter((d) => d.books > 0),
    [counts],
  )

  const statusPalette = useMemo<ChartSeries[]>(
    () =>
      userBookStatuses.map((status) => ({
        key: 'books',
        label: userBookStatusLabels[status],
        color: statusColors[status],
      })),
    [],
  )

  const readingProgressData = useMemo<ChartDatum[]>(
    () =>
      books
        .filter((userBook) => userBook.status === 'Reading')
        .map((userBook) => ({
          book: userBook.book.title,
          progress: progressPercent(userBook) ?? 0,
        })),
    [books],
  )

  const roleData = useMemo<ChartDatum[]>(() => {
    const accounts = users.data ?? []
    const admins = accounts.filter((account) => account.role === 'Admin').length
    return [
      { role: 'Admin', users: admins },
      { role: 'User', users: accounts.length - admins },
    ].filter((d) => d.users > 0)
  }, [users.data])

  const accountGrowthData = useMemo<ChartDatum[]>(() => {
    const accounts = users.data ?? []
    const now = new Date()

    return Array.from({ length: 6 }, (_, offset) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + offset, 1)
      const created = accounts.filter((account) => {
        const date = new Date(account.createdAt)
        return (
          date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
        )
      }).length

      return {
        month: month.toLocaleString(undefined, { month: 'short' }),
        accounts: created,
      }
    })
    .filter((d) => d.accounts > 0)
  }, [users.data])

  const tokenData = useMemo<ChartDatum[]>(() => {
    const counts: Record<RefreshTokenState, number> = {
      Active: 0,
      Expired: 0,
      Revoked: 0,
    }

    for (const token of tokens.data ?? []) counts[refreshTokenState(token)] += 1

    return [
      { state: 'Active', tokens: counts.Active },
      { state: 'Expired', tokens: counts.Expired },
      { state: 'Revoked', tokens: counts.Revoked },
    ].filter((d) => d.tokens > 0)
  }, [tokens.data])

  const adminChartsPending = users.isPending || tokens.isPending
  const adminChartsError = users.isError || tokens.isError

  const total = books.length
  const pagesRead = books.reduce(
    (sum, userBook) => sum + Math.min(userBook.currentPage, userBook.book.pageCount || Infinity),
    0,
  )
  const rated = books.filter((userBook) => (userBook.rating ?? 0) > 0).length

  return (
    <main className="w-full">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <h1 className="m-0 [font-family:var(--ui-font-signature)] text-3xl font-normal">
            Welcome, {user?.username ?? 'Reader'}!
          </h1>
        </header>

        {userBooks.isPending ? (
          <DashboardSkeleton />
        ) : userBooks.isError ? (
          <ApiErrorCard
            status={(userBooks.error as { status?: number })?.status}
            message={(userBooks.error as { message?: string })?.message}
            onRetry={() => void userBooks.refetch()}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <section
              className="grid grid-cols-2 gap-3 lg:grid-cols-4"
              aria-label="Reading summary"
            >
              <StatCard
                icon="auto_stories"
                label="On Your Shelf"
                value={total}
                detail={total === 1 ? '1 Book Tracked' : `${total} Books Tracked`}
              />
              <StatCard
                icon="menu_book"
                label="Reading Now"
                value={counts.Reading}
                detail="Books in Progress"
              />
              <StatCard
                icon="task_alt"
                label="Completed"
                value={counts.Completed}
                detail="Books Finished"
              />
              <StatCard
                icon="star"
                label="Pages Read"
                value={pagesRead.toLocaleString()}
                detail={`${rated} ${rated === 1 ? 'Book Rated' : 'Books Rated'}`}
              />
            </section>

            <section className="grid gap-4 md:grid-cols-2" aria-label="Reading charts">
              <Card>
                <CardHeader>
                  <CardTitle>Books by Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <Chart
                    kind="donut"
                    data={statusData}
                    xKey="status"
                    series={statusPalette}
                    height={260}
                    ariaLabel="Donut chart of books by reading status"
                    emptyMessage="Add a book to see your shelf breakdown."
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Reading Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <Chart
                    kind="bar"
                    data={readingProgressData}
                    xKey="book"
                    series={[{ key: 'progress', label: 'Progress', color: 'var(--ui-chart-2)' }]}
                    height={260}
                    ariaLabel="Bar chart of current reading progress by book"
                    emptyMessage="Start a book to see your reading progress."
                    valueFormat={(value) => `${value}%`}
                  />
                </CardContent>
              </Card>
            </section>

            {isAdmin && (
              <section className="mt-2 flex flex-col gap-3" aria-label="Admin charts">
                <h2 className="m-0 [font-family:var(--ui-font-signature)] text-2xl font-normal">
                  Admin Overview
                </h2>

                {!library.isPending ? (
                  <section className="mb-4 grid gap-3 sm:grid-cols-3" aria-label="Library stats">
                    <StatCard
                      icon="local_library"
                    label="Total Books"
                    value={libraryStats.total}
                    detail={
                      libraryStats.total === 0
                        ? 'No Books In The Catalog Yet'
                        : 'Book(s) In The Catalog'
                    }
                  />
                  <StatCard
                    icon="label"
                    label="Topics"
                    value={libraryStats.topics.length}
                    detail={
                      libraryStats.topics.length === 0
                        ? 'No Topics Yet'
                        : 'Topic(s) Used'
                    }
                  />
                  <StatCard
                    icon="description"
                    label="Total Pages"
                    value={libraryStats.totalPages}
                    detail={
                      libraryStats.total === 0
                        ? 'No pages yet'
                        : `${libraryStats.avgPages} Avg. Pages/Book`
                    }
                  />
                  </section>
                ) : null}

                {adminChartsError ? (
                  <Card className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                    <span
                      className="material-icons text-3xl text-(--ui-text-dim)"
                      aria-hidden="true"
                    >
                      cloud_off
                    </span>
                    <p className="m-0 text-sm font-medium">Could Not Load Admin Metrics</p>
                  </Card>
                ) : adminChartsPending ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
                    {Array.from({ length: 3 }, (_, index) => (
                      <div
                        key={index}
                        className="h-75 animate-pulse rounded-(--ui-radius-lg) border border-(--ui-border) bg-white/4 in-data-[theme=light]:bg-zinc-900/4 motion-reduce:animate-none"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <Card>
                      <CardHeader>
                        <CardTitle>Users By Role</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Chart
                          kind="donut"
                          data={roleData}
                          xKey="role"
                          series={[
                            { key: 'users', label: 'Admin', color: 'var(--ui-chart-5)' },
                            { key: 'users', label: 'User', color: 'var(--ui-chart-1)' },
                          ]}
                          height={240}
                          ariaLabel="Donut chart of users by role"
                          emptyMessage="No user accounts yet."
                        />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Accounts Created</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Chart
                          kind="area"
                          data={accountGrowthData}
                          xKey="month"
                          series={[
                            {
                              key: 'accounts',
                              label: 'Accounts',
                              color: 'var(--ui-chart-3)',
                            },
                          ]}
                          height={240}
                          ariaLabel="Area chart of accounts created over the last six months"
                          emptyMessage="No account activity yet."
                        />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Refresh Token States</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Chart
                          kind="bar"
                          data={tokenData}
                          xKey="state"
                          series={[{ key: 'tokens', label: 'Tokens', color: 'var(--ui-chart-2)' }]}
                          height={240}
                          ariaLabel="Bar chart of refresh token states"
                          emptyMessage="No refresh tokens yet."
                        />
                      </CardContent>
                    </Card>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
