import { useNavigate } from 'react-router'
import { ChevronDown, LogOut, Menu as MenuIcon, Search, Settings } from 'lucide-react'
import { Avatar, Menu, MenuItem } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { useSearch } from './SearchContext'

export default function Topbar({ onMenu }) {
  const { user, isAdmin, logout } = useAuth()
  const { query, setQuery } = useSearch()
  const navigate = useNavigate()

  return (
    <header className="flex h-20 shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-8 lg:px-10">
      <button onClick={onMenu} aria-label="Open menu" className="grid size-10 place-items-center rounded-lg text-muted hover:bg-canvas lg:hidden">
        <MenuIcon size={22} />
      </button>

      <div className="relative min-w-0 max-w-xl flex-1">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks…"
          aria-label="Search tasks"
          className="h-12 w-full rounded-lg bg-canvas pl-11 pr-4 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
      </div>

      <div className="ml-auto">
        <Menu
          align="right"
          trigger={({ toggle }) => (
            <button onClick={toggle} className="flex items-center gap-3 rounded-xl p-1.5 text-left hover:bg-canvas">
              <Avatar user={user} size={40} />
              <span className="hidden sm:block">
                <span className="block text-sm font-semibold leading-tight">{user.name}</span>
                <span className="block text-xs text-muted">{isAdmin ? 'Administrator' : 'Team member'}</span>
              </span>
              <ChevronDown size={18} className="hidden text-muted sm:block" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              <div className="my-1 border-t border-line" />
              <MenuItem icon={Settings} onClick={() => { close(); navigate('/settings') }}>Settings</MenuItem>
              <MenuItem icon={LogOut} danger onClick={() => { close(); logout() }}>Sign out</MenuItem>
            </>
          )}
        </Menu>
      </div>
    </header>
  )
}
