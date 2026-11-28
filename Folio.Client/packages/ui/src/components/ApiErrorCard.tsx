import { cn } from '../lib/cn'
import { Button } from './Button'
import { Card } from '../containers/Card'

export interface ApiErrorCardProps {
  status?: number
  message?: string
  retryLabel?: string
  onRetry?: () => void
  className?: string
}

function friendlyMessage(status?: number, message?: string): string {
  const fallback = 'Something went wrong. Please try again.'
  if (!message) return fallback

  // ApiError messages look like "API 500: <body>". Strip the prefix.
  const raw = message.replace(/^API \d+:\s*/i, '').trim()
  if (!raw) return fallback
  // A bare status code is not useful to the user.
  if (/^\d{3}$/.test(raw) || raw === String(status)) return fallback
  // Generic ASP.NET / proxy error bodies.
  if (/internal server error/i.test(raw)) return fallback

  return raw
}

export function ApiErrorCard({
  status,
  message,
  retryLabel = 'Try again',
  onRetry,
  className,
}: ApiErrorCardProps) {
  return (
    <Card
      className={cn(
        'flex flex-col items-center gap-3 px-6 py-12 text-center in-data-[theme=light]:shadow-[0_10px_30px_-24px_rgba(15,23,42,0.18)]',
        className,
      )}
    >
      <span className="material-icons text-4xl text-(--ui-text-dim)" aria-hidden="true">
        cloud_off
      </span>
      <div>
        <p className="m-0 text-sm font-medium">Something went wrong</p>
        <p className="m-0 mt-1 text-sm text-(--ui-text-dim)">
          {friendlyMessage(status, message)}
        </p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" icon="refresh" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </Card>
  )
}
