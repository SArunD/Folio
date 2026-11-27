import { createFileRoute } from '@tanstack/react-router'
import { Dashboard } from '../components/Dashboard'
import { requireCurrentUser } from '../lib/guards'

export const Route = createFileRoute('/')({
  beforeLoad: requireCurrentUser,
  component: Dashboard,
})
