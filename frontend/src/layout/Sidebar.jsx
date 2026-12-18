import { NavLink, useMatch } from 'react-router'
import { House, ListTodo, Plus, Settings, Users, FolderKanban, X } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../auth/AuthContext'
import { useTeamAccess } from '../auth/useTeamAccess'
import { useMyTeams } from '../api/teams'
import { COPYRIGHT, PROJECT_DOTS } from '../lib/constants'

const linkCls = ({ isActive }) =>
  `flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
    isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-canvas hover:text-ink'
  }`

function NavItem({ to, icon: Icon, end, children }) {
  return (
    <NavLink to={to} end={end} className={linkCls}>
      <Icon size={20} />
      {children}
    </NavLink>
  )
}

export default function Sidebar({ open, onClose }) {
  const { user, isAdmin } = useAuth()
  const mine = useMyTeams()
  const match = useMatch('/teams/:teamId/*')
  const activeId = match ? Number(match.params.teamId) : null
  const { access } = useTeamAccess(activeId)

  const teams = mine.data ?? []
  const leadTeam = teams.find((t) => t.lead?.id === user.id)
  let membersHref = null
  if (activeId) membersHref = access.canViewMembers ? `/teams/${activeId}/members` : null
  else if (leadTeam) membersHref = `/teams/${leadTeam.id}/members`

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-white transition-transform lg:static lg:w-64 lg:translate-x-0 xl:w-72 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-line px-6">
          <Logo />
          <button onClick={onClose} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-canvas lg:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-6 scrollbar-thin">
          <div className="space-y-1">
            <NavItem to="/" icon={House} end>Home</NavItem>
            <NavItem to="/tasks" icon={ListTodo}>Tasks</NavItem>
            {membersHref && <NavItem to={membersHref} icon={Users}>Members</NavItem>}
            {isAdmin && <NavItem to="/teams" icon={FolderKanban}>Teams</NavItem>}
            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
          </div>

          <div className="my-6 border-t border-line" />

          <div className="mb-3 flex items-center justify-between px-3">
            <span className="text-xs font-semibold tracking-wide text-muted">MY PROJECTS</span>
            {isAdmin && (
              <NavLink to="/teams" aria-label="Create a team" className="grid size-6 place-items-center rounded-md border border-line text-muted hover:bg-canvas">
                <Plus size={14} />
              </NavLink>
            )}
          </div>
          <div className="space-y-1">
            {teams.map((t, i) => (
              <NavLink
                key={t.id}
                to={`/teams/${t.id}`}
                end
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${
                    isActive ? 'bg-brand-soft font-semibold text-ink' : 'text-muted hover:bg-canvas hover:text-ink'
                  }`
                }
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: PROJECT_DOTS[i % PROJECT_DOTS.length] }} />
                <span className="truncate">{t.name}</span>
              </NavLink>
            ))}
            {!mine.isLoading && teams.length === 0 && (
              <p className="px-3 text-sm text-muted">No projects yet.</p>
            )}
          </div>
        </nav>

        <div className="shrink-0 p-4">
          <div className="rounded-2xl bg-canvas px-4 py-4 text-center">
            <p className="text-sm font-semibold">P.M.S</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{COPYRIGHT}</p>
          </div>
        </div>
      </aside>
    </>
  )
}
