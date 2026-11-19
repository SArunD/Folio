import { createFileRoute } from '@tanstack/react-router'
import { Books } from '../components'
import { requireCurrentUser } from '../lib/guards'

export const Route = createFileRoute('/books')({
  beforeLoad: requireCurrentUser,
  component: Books,
})
