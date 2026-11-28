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
}

export function coverUrl(url: string | null) {
  if (!url) return null
  return url.replace(/^http:\/\//i, 'https://')
}
