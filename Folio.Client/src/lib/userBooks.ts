import type { Book } from './books'

export type UserBookStatus = 'WantToRead' | 'Reading' | 'Completed' | 'Dropped'

export interface UserBook {
  id: string
  book: Book
  status: UserBookStatus
  currentPage: number
  rating: number | null
  review: string | null
  notes: string | null
  startedAt: string | null
  finishedAt: string | null
}

export const userBookStatuses: readonly UserBookStatus[] = [
  'WantToRead',
  'Reading',
  'Completed',
  'Dropped',
]

export const userBookStatusLabels: Record<UserBookStatus, string> = {
  WantToRead: 'Want to Read',
  Reading: 'Reading',
  Completed: 'Completed',
  Dropped: 'Dropped',
}

export function progressPercent(userBook: UserBook) {
  if (userBook.status === 'Completed') return 100
  if (!userBook.book.pageCount || userBook.book.pageCount <= 0) return null
  return Math.min(100, Math.round((userBook.currentPage / userBook.book.pageCount) * 100))
}
