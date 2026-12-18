import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SearchProvider } from './SearchContext'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppLayout() {
  const [drawer, setDrawer] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setDrawer(false), [pathname])

  return (
    <SearchProvider>
      <div className="flex h-dvh bg-white">
        <Sidebar open={drawer} onClose={() => setDrawer(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setDrawer(true)} />
          <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10">
            <Outlet />
          </main>
        </div>
      </div>
    </SearchProvider>
  )
}
