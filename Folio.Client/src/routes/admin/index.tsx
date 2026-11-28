import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireAdmin } from '../../lib/guards'

export const Route = createFileRoute('/admin/')({
  beforeLoad: async () => {
    await requireAdmin()
    throw redirect({ to: '/admin/users', replace: true })
  },
})
