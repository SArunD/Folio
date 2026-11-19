import { redirect } from '@tanstack/react-router'
import { getCurrentUser, setCurrentUser } from './auth'

export async function requireCurrentUser() {
  const user = await getCurrentUser()
  if (!user) {
    setCurrentUser(null)
    throw redirect({ to: '/login' })
  }

  setCurrentUser(user)
  return { user }
}
