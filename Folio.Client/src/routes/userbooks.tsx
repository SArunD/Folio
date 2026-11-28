import { createFileRoute } from '@tanstack/react-router'
import { UserBooks } from '../components'
import { requireCurrentUser } from '../lib/guards'

export const Route = createFileRoute('/userbooks')({
  beforeLoad: requireCurrentUser,
  component: UserBooks,
})
