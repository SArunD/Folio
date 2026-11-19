import { createFileRoute } from '@tanstack/react-router'
import { requireCurrentUser } from '../lib/guards'

export const Route = createFileRoute('/')({
  beforeLoad: requireCurrentUser,
  component: Index,
})

function Index() {
  const { user } = Route.useRouteContext()

  return (
    <main className="flex min-h-0 flex-1 items-center justify-center p-6">
      <p className="text-sm text-(--ui-text-dim)">Signed in as {user.username}</p>
    </main>
  )
}
