export interface Book {
  id: string
  title: string
  author: string | null
  pageCount: number
  topics: string[]
  publishedYear: number | null
  description: string | null
  thumbnail: string | null
}

export interface GoogleBookResult {
  id: string
  title: string | null
  authors: string[] | null
  categories: string[] | null
  thumbnail: string | null
  publishedDate: string | null
  isImported: boolean
}

export function parseTopics(value: string) {
  return [...new Set(value.split(/[,/]+/).map((topic) => topic.trim()).filter(Boolean))]
}

export function normalizeTopics(topics: readonly string[]) {
  return [...new Set(topics.flatMap(parseTopics))]
}

export function coverUrl(url: string | null) {
  if (!url) return null

  // Only allow http(s) URLs; reject javascript:, data:, and other schemes.
  const normalized = url.trim().replace(/^http:\/\//i, 'https://')
  try {
    const parsed = new URL(normalized, window.location.origin)
    if (parsed.protocol !== 'https:') return null
    return parsed.toString()
  } catch {
    return null
  }
}
