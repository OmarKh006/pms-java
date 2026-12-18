import { useMemo } from 'react'
import { Link } from 'react-router'
import { CalendarDays, FolderKanban } from 'lucide-react'
import { Button, EmptyState, PageLoader, PriorityBadge } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { useMyTeams } from '../api/teams'
import { useAllTasks } from '../api/tasks'
import { firstName, formatDateTime, isOverdue, isToday } from '../lib/format'
import { PROJECT_DOTS } from '../lib/constants'

function Stat({ label, value, color }) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <div className="flex items-center gap-2 text-sm text-muted">
        <span className="size-2 rounded-full" style={{ background: color }} />
        {label}
      </div>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  )
}

export default function HomePage() {
  const { user, isAdmin } = useAuth()
  const mine = useMyTeams()
  const teams = mine.data ?? []
  const { tasks, loading } = useAllTasks(mine.data)

  const stats = useMemo(() => {
    const assigned = tasks.filter((t) => t.assignee?.id === user.id)
    const open = assigned.filter((t) => t.status !== 'DONE')
    return {
      open,
      today: open.filter((t) => isToday(t.deadline)).length,
      overdue: open.filter(isOverdue).length,
      done: assigned.length - open.length,
    }
  }, [tasks, user.id])

  const upcoming = [...stats.open].sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 6)

  if (mine.isLoading || loading) return <PageLoader />

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Hi, {firstName(user.name)}</h1>
      <p className="mt-2 text-sm text-muted">Here’s what’s on your plate across all projects.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Open tasks" value={stats.open.length} color="#5030e5" />
        <Stat label="Due today" value={stats.today} color="#ffa500" />
        <Stat label="Overdue" value={stats.overdue} color="#d8727d" />
        <Stat label="Completed" value={stats.done} color="#7ac555" />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">My projects</h2>
          {teams.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="You’re not in a project yet"
              text={isAdmin ? 'Create a team and add people to it.' : 'An administrator will add you to a project.'}
              action={isAdmin && <Link to="/teams"><Button>Go to teams</Button></Link>}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {teams.map((t, i) => {
                const all = tasks.filter((x) => x.teamId === t.id)
                const done = all.filter((x) => x.status === 'DONE').length
                const pct = all.length ? Math.round((done / all.length) * 100) : 0
                return (
                  <Link key={t.id} to={`/teams/${t.id}`} className="rounded-2xl border border-line p-5 transition-shadow hover:shadow-md">
                    <div className="flex items-center gap-2.5">
                      <span className="size-2.5 rounded-full" style={{ background: PROJECT_DOTS[i % PROJECT_DOTS.length] }} />
                      <h3 className="truncate font-semibold">{t.name}</h3>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">Lead: {t.lead?.name ?? 'not assigned'}</p>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div className="h-full rounded-full bg-done" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-muted">{done} of {all.length} tasks done</p>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-lg font-semibold">My upcoming deadlines</h2>
          {upcoming.length === 0 ? (
            <p className="rounded-2xl bg-canvas px-5 py-8 text-center text-sm text-muted">Nothing assigned to you right now.</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <Link to={`/teams/${t.teamId}`} className="block rounded-2xl border border-line p-4 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <PriorityBadge priority={t.priority} />
                      <span className="truncate text-xs text-muted">{t.teamName}</span>
                    </div>
                    <p className="mt-2 truncate font-medium">{t.title}</p>
                    <p className={`mt-1 flex items-center gap-1.5 text-xs ${isOverdue(t) ? 'font-medium text-high' : 'text-muted'}`}>
                      <CalendarDays size={13} />{formatDateTime(t.deadline)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
