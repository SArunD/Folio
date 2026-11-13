import { createQueryClient, createQuery } from '@sarund/api'

export const queryClient = createQueryClient()
export const api = createQuery({ queryClient })
