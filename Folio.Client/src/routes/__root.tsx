import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Header, Footer } from '../components'

export interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  pendingComponent: () => <div>Loading...</div>,
  errorComponent: () => <div>500</div>,
  notFoundComponent: () => <div>404</div>,
  component: () => (
    <div className="flex h-dvh flex-col overflow-x-clip bg-[#0f1115] text-[#e5e7eb] [font-family:var(--ui-font)] in-data-[theme=light]:bg-[#f8fafc] in-data-[theme=light]:text-[#0f172a]">
      <Header />
      <div className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </div>
      <Footer />
      <TanStackRouterDevtools position="bottom-right" />
    </div>
  ),
})
