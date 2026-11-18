import { createFileRoute, redirect } from '@tanstack/react-router'
import { getCurrentUser, setCurrentUser } from '../lib/auth'

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) {
      setCurrentUser(null)
      throw redirect({ to: '/login' })
    }

    setCurrentUser(user)
    return { user }
  },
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
