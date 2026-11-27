export interface RefreshTokenRecord {
  id: number
  userId: string
  username: string
  email: string
  isRevoked: boolean
  createdAt: string
  expiresOn: string
}

export type RefreshTokenState = 'Active' | 'Expired' | 'Revoked'

export function refreshTokenState(token: RefreshTokenRecord, now = Date.now()): RefreshTokenState {
  if (token.isRevoked) return 'Revoked'
  return new Date(token.expiresOn).getTime() <= now ? 'Expired' : 'Active'
}
