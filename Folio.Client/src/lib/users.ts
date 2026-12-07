export type UserRole = 'User' | 'Admin'

export interface UserAccount {
  id: string
  username: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}
