import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { CircleAlert, Crown, FolderKanban, Plus, UserPlus, Users } from 'lucide-react'
import { Button, EmptyState, PageLoader, AvatarStack } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAuth } from '../auth/AuthContext'
import { useTeamAccess } from '../auth/useTeamAccess'
import { useMembers } from '../api/teams'
import { useDeleteTask, useMoveTask, useTasks } from '../api/tasks'
import { ConfirmDialog } from '../components/ui'
import { useSearch } from '../layout/SearchContext'
import { applyFilters, DEFAULT_FILTERS } from '../lib/filters'
import { getErrorMessage } from '../lib/api'
import Board from '../features/board/Board'
import ListView from '../features/board/ListView'
import FilterBar from '../features/board/FilterBar'
import TaskFormModal from '../features/board/TaskFormModal'
import TaskDetailModal from '../features/board/TaskDetailModal'
import AddMemberModal from '../features/team/AddMemberModal'

export default function BoardPage() {
  const { teamId } = useParams()
  return <BoardInner key={teamId} teamId={teamId} />
}

function BoardInner({ teamId }) {
  const { user } = useAuth()
  const toast = useToast()
  const { query } = useSearch()
  const { team, isLoading, error, access } = useTeamAccess(teamId)
  const tasksQuery = useTasks(teamId, access.canViewTasks)
  const members = useMembers(teamId, access.canViewMembers)
  const move = useMoveTask()
  const remove = useDeleteTask(teamId)

  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [view, setView] = useState('board')
  const [formTask, setFormTask] = useState(undefined) // undefined = closed, null = new, task = edit
  const [detailId, setDetailId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [inviting, setInviting] = useState(false)

  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data])
  const visible = useMemo(() => applyFilters(tasks, filters, query, user), [tasks, filters, query, user])
  const assignees = useMemo(() => {
    const map = new Map()
    tasks.forEach((t) => t.assignee && map.set(t.assignee.id, t.assignee))
    return [...map.values()]
  }, [tasks])
  const detailTask = tasks.find((t) => t.id === detailId)

  if (isLoading) return <PageLoader />
  if (error || !team) {
    const forbidden = error?.response?.status === 403
    return (
      <EmptyState
        icon={CircleAlert}
        title={forbidden ? 'You don’t have access to this project' : 'Project not found'}
        text={forbidden ? 'Ask an administrator to add you to it.' : 'It may have been removed, or the link is wrong.'}
        action={<Link to="/"><Button variant="soft">Back to home</Button></Link>}
      />
    )
  }

  const moveTask = (task, status) => {
    if (task.status === status) return
    move.mutate({ teamId: team.id, id: task.id, status }, { onError: (e) => toast.error(getErrorMessage(e)) })
  }

  const confirmDelete = async () => {
    try {
      await remove.mutateAsync(toDelete.id)
      toast.success('Task deleted.')
      setToDelete(null)
      setDetailId(null)
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  const openEdit = (task) => { setDetailId(null); setFormTask(task) }

  return (
    <div className="flex min-h-full flex-col lg:h-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{team.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <Crown size={15} className="text-progress" />
            {team.lead ? <>Lead: <span className="font-medium text-ink">{team.lead.name}</span></> : 'No lead assigned yet'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {members.data && members.data.length > 0 && (
            <Link to={`/teams/${team.id}/members`} aria-label="View members">
              <AvatarStack users={members.data.map((m) => ({ id: m.userId, name: m.name }))} />
            </Link>
          )}
          {access.canAddMembers && (
            <button onClick={() => setInviting(true)} className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              <UserPlus size={16} /> Invite
            </button>
          )}
        </div>
      </div>

      {access.isAdmin && !team.lead && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-5 py-4 text-sm">
          <span>This project has no lead yet. Add a member, then make them the lead.</span>
          <Link to={`/teams/${team.id}/members`} className="font-semibold text-brand hover:underline">Manage members</Link>
        </div>
      )}

      {!access.canViewTasks ? (
        <div className="mt-8">
          <EmptyState
            icon={Users}
            title="You’re not a member of this project"
            text="Administrators manage the team, but only the lead and members can see its tasks."
            action={access.canViewMembers ? <Link to={`/teams/${team.id}/members`}><Button variant="soft">Manage members</Button></Link> : null}
          />
        </div>
      ) : tasksQuery.isLoading ? (
        <PageLoader />
      ) : (
        <>
          <div className="mt-6 shrink-0">
            <FilterBar
              filters={filters}
              onChange={setFilters}
              assignees={assignees}
              view={view}
              onView={setView}
              trailing={access.canManageTasks && (
                <Button onClick={() => setFormTask(null)}><Plus size={16} />New task</Button>
              )}
            />
          </div>

          <div className="mt-6 flex flex-col lg:min-h-0 lg:flex-1">
            {tasks.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No tasks yet"
                text={access.canManageTasks ? 'Create the first task and assign it to a team member.' : 'The team lead hasn’t created any tasks yet.'}
                action={access.canManageTasks && <Button onClick={() => setFormTask(null)}><Plus size={16} />New task</Button>}
              />
            ) : visible.length === 0 && view === 'list' ? (
              <EmptyState title="No tasks match your filters" text="Try clearing the search or the filters." />
            ) : view === 'board' ? (
              <Board
                tasks={visible}
                me={user}
                isLead={access.isLead}
                onMove={moveTask}
                onOpen={(t) => setDetailId(t.id)}
                onAdd={() => setFormTask(null)}
                onEdit={openEdit}
                onDelete={setToDelete}
              />
            ) : (
              <ListView tasks={visible} me={user} isLead={access.isLead} onMove={moveTask} onOpen={(t) => setDetailId(t.id)} />
            )}
          </div>
        </>
      )}

      {formTask !== undefined && <TaskFormModal teamId={team.id} task={formTask} onClose={() => setFormTask(undefined)} />}
      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          onClose={() => setDetailId(null)}
          canMove={access.isLead || detailTask.assignee?.id === user.id}
          canManage={access.canManageTasks}
          onMove={moveTask}
          onEdit={openEdit}
          onDelete={setToDelete}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        danger
        title="Delete this task?"
        text={toDelete ? `“${toDelete.title}” will be permanently removed.` : ''}
        confirmLabel="Delete task"
      />
      {inviting && <AddMemberModal teamId={team.id} onClose={() => setInviting(false)} />}
    </div>
  )
}
