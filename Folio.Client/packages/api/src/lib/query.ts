import { QueryClient, queryOptions } from '@tanstack/react-query'
import { createApi, type ApiMethod } from './api'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  })
}

export function createQuery({
  baseUrl = '/api',
  queryClient,
  method = createApi(baseUrl),
}: {
  baseUrl?: string
  queryClient: QueryClient
  method?: ApiMethod
}) {
  return {
    ...method,
    method,
    invalidate: (queryKey: readonly unknown[]) =>
      queryClient.invalidateQueries({ queryKey }),
    get: <TData>(queryKey: readonly unknown[], path: string) =>
      queryOptions({
        queryKey,
        queryFn: () => method.get<TData>(path),
      }),
  }
}

export type QueryApi = ReturnType<typeof createQuery>