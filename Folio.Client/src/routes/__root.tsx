import type { QueryClient } from '@tanstack/react-query'
import type { SideMenuItem } from '@sarund/ui'
import { createRootRouteWithContext, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Header, Footer } from '../components'
import { useUser } from '../lib/auth'

export interface RouterContext {
  queryClient: QueryClient
}

function RootLayout() {
  const navigate = useNavigate()
  const user = useUser()
  const isAdmin = user?.role === 'Admin'
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const menuItems: SideMenuItem[] = [
    {
      label: 'Home',
      icon: 'home',
      group: 'Personal',
      active: pathname === '/',
      onClick: () => navigate({ to: '/' }),
    },
    {
      label: 'My Books',
      icon: 'bookmarks',
      group: 'Personal',
      active: pathname === '/userbooks',
      onClick: () => navigate({ to: '/userbooks' }),
    },
    {
      label: 'Library',
      icon: 'menu_book',
      group: 'Discover',
      active: pathname.startsWith('/discover/books'),
      onClick: () => navigate({ to: '/discover/books' }),
    },
    ...(isAdmin
      ? ([
          {
            label: 'Users',
            icon: 'group',
            group: 'Admin',
            active: pathname.startsWith('/admin/users'),
            onClick: () => navigate({ to: '/admin/users' }),
          },
          {
            label: 'Refresh Tokens',
            icon: 'key',
            group: 'Admin',
            active: pathname.startsWith('/admin/refresh-tokens'),
            onClick: () => navigate({ to: '/admin/refresh-tokens' }),
          },
        ] satisfies SideMenuItem[])
      : []),
  ]

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#0f1115] [font-family:var(--ui-font)] text-[#e5e7eb] in-data-[theme=light]:bg-[#f8fafc] in-data-[theme=light]:text-[#0f172a] sm:h-dvh sm:overflow-hidden">
      <Header menuItems={menuItems} />
      <div className="ui-scroll flex min-h-0 w-full flex-1 flex-col overflow-x-hidden overflow-y-auto">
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
