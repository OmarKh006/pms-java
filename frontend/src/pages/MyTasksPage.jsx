import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ListTodo } from 'lucide-react'
import { EmptyState, PageLoader } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAuth } from '../auth/AuthContext'
import { useMyTeams } from '../api/teams'
import { useAllTasks, useMoveTask } from '../api/tasks'
import { useSearch } from '../layout/SearchContext'
import { applyFilters, DEFAULT_FILTERS } from '../lib/filters'
import { STATUSES } from '../lib/constants'
import { getErrorMessage } from '../lib/api'
import FilterBar from '../features/board/FilterBar'
import ListView from '../features/board/ListView'

export default function MyTasksPage() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { query } = useSearch()
  const mine = useMyTeams()
  const { tasks, loading } = useAllTasks(mine.data)
  const move = useMoveTask()
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [status, setStatus] = useState('ALL')

  const assigned = useMemo(() => tasks.filter((t) => t.assignee?.id === user.id), [tasks, user.id])
  const visible = useMemo(
    () => applyFilters(assigned, filters, query, user).filter((t) => status === 'ALL' || t.status === status),
    [assigned, filters, query, user, status],
  )

  if (mine.isLoading || loading) return <PageLoader />

  const moveTask = (task, next) =>
    move.mutate({ teamId: task.teamId, id: task.id, status: next }, { onError: (e) => toast.error(getErrorMessage(e)) })

  const tabs = [{ key: 'ALL', label: 'All' }, ...STATUSES]
  const countFor = (key) => (key === 'ALL' ? assigned.length : assigned.filter((t) => t.status === key).length)

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My tasks</h1>
      <p className="mt-2 text-sm text-muted">Everything assigned to you, across all projects.</p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={status === t.key}
            onClick={() => setStatus(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${status === t.key ? 'bg-brand text-white' : 'bg-canvas text-muted hover:text-ink'}`}
          >
            {t.label} <span className="opacity-70">{countFor(t.key)}</span>
          </button>
        ))}
      </div>

      <div className="mt-5"><FilterBar filters={filters} onChange={setFilters} assignees={[]} /></div>

      <div className="mt-6">
        {assigned.length === 0 ? (
          <EmptyState icon={ListTodo} title="No tasks assigned to you" text="When a team lead assigns you a task, it will show up here." />
        ) : visible.length === 0 ? (
          <EmptyState title="No tasks match" text="Try another status tab, or clear the search and filters." />
        ) : (
          <ListView tasks={visible} me={user} isLead={false} showTeam onMove={moveTask} onOpen={(t) => navigate(`/teams/${t.teamId}`)} />
        )}
      </div>
    </div>
  )
}
