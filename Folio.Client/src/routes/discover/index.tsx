import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireCurrentUser } from '../../lib/guards'

export const Route = createFileRoute('/discover/')({
  beforeLoad: async () => {
    await requireCurrentUser()
    throw redirect({ to: '/discover/books', replace: true })
  },
})
