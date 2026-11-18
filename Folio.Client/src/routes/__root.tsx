import type { QueryClient } from '@tanstack/react-query'
import type { SideMenuItem } from '@sarund/ui'
import { createRootRouteWithContext, Outlet, useNavigate } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Header, Footer } from '../components'

export interface RouterContext {
  queryClient: QueryClient
}

function RootLayout() {
  const navigate = useNavigate()
  const menuItems: SideMenuItem[] = [
    { label: 'Home', icon: 'home', onClick: () => navigate({ to: '/' }) },
  ]

  return (
    <div className="flex h-dvh flex-col overflow-x-clip bg-[#0f1115] text-[#e5e7eb] [font-family:var(--ui-font)] in-data-[theme=light]:bg-[#f8fafc] in-data-[theme=light]:text-[#0f172a]">
      <Header menuItems={menuItems} />
      <div className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </div>
      <Footer />
      <TanStackRouterDevtools position="bottom-right" />
    </div>
  )
}

export const Route = createRootRouteWithContext<RouterContext>()({
  pendingComponent: () => <div>Loading...</div>,
  errorComponent: () => <div>500</div>,
  notFoundComponent: () => <div>404</div>,
  component: RootLayout,
})
