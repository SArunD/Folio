import { createFileRoute } from '@tanstack/react-router'
import { Users } from '../../components'
import { requireAdmin } from '../../lib/guards'

export const Route = createFileRoute('/admin/users')({
  beforeLoad: requireAdmin,
  component: Users,
})
