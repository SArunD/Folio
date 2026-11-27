import { createFileRoute } from '@tanstack/react-router'
import { RefreshTokens } from '../../components'
import { requireAdmin } from '../../lib/guards'

export const Route = createFileRoute('/admin/refresh-tokens')({
  beforeLoad: requireAdmin,
  component: RefreshTokens,
})
