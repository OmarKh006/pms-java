import { useState } from 'react'
import { CalendarDays, Pencil, Trash2, UserRound } from 'lucide-react'
import { Avatar, Button, CompletedBadge, Modal, PriorityBadge, Select } from '../../components/ui'
import { STATUSES } from '../../lib/constants'
import { formatLong, isOverdue } from '../../lib/format'

export default function TaskDetailModal({ task, onClose, canMove, canManage, onMove, onEdit, onDelete }) {
  const [status, setStatus] = useState(task.status)
  const overdue = isOverdue(task)
  return (
    <Modal open onClose={onClose} title="Task details" size="lg">
      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        {task.status === 'DONE' && <CompletedBadge />}
        {overdue && <span className="rounded-md bg-high-soft px-2.5 py-1 text-xs font-medium text-high">Overdue</span>}
      </div>
      <h3 className="mt-3 break-words text-2xl font-bold leading-tight">{task.title}</h3>
      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
        {task.description || 'No description provided.'}
      </p>

      <dl className="mt-6 grid gap-4 rounded-2xl bg-canvas p-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-muted"><UserRound size={14} />Assignee</dt>
          <dd className="mt-1.5 flex items-center gap-2 font-medium">
            {task.assignee ? <><Avatar user={task.assignee} size={26} />{task.assignee.name}</> : 'Unassigned'}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-muted"><CalendarDays size={14} />Deadline</dt>
          <dd className={`mt-1.5 font-medium ${overdue ? 'text-high' : ''}`}>{formatLong(task.deadline)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Created by</dt>
          <dd className="mt-1.5 font-medium">{task.createdBy?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Created on</dt>
          <dd className="mt-1.5 font-medium">{formatLong(task.createdAt)}</dd>
        </div>
      </dl>

      <div className="mt-6">
        <label htmlFor="detail-status" className="mb-1.5 block text-sm font-medium">Status</label>
        <Select
          id="detail-status"
          value={status}
          disabled={!canMove}
          onChange={(e) => { setStatus(e.target.value); onMove(task, e.target.value) }}
        >
          {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select>
        {!canMove && <p className="mt-1 text-xs text-muted">Only the team lead or the assignee can change the status.</p>}
      </div>

      {canManage && (
        <div className="mt-6 flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="outline" onClick={() => onDelete(task)}><Trash2 size={16} />Delete</Button>
          <Button onClick={() => onEdit(task)}><Pencil size={16} />Edit task</Button>
        </div>
      )}
    </Modal>
  )
}
