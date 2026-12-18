import { useDraggable } from '@dnd-kit/core'
import { CalendarDays, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { Avatar, CompletedBadge, Menu, MenuItem, PriorityBadge } from '../../components/ui'
import { formatDateTime, isOverdue } from '../../lib/format'

// Keep the "..." menu from starting a drag or opening the card.
const stop = (e) => e.stopPropagation()

export function TaskCardView({ task, canManage, onOpen, onEdit, onDelete, overlay = false, dimmed = false }) {
  const overdue = isOverdue(task)
  return (
    <div
      onClick={() => onOpen?.(task)}
      className={`rounded-2xl bg-white p-5 text-left transition-shadow ${
        overlay ? 'rotate-3 shadow-2xl ring-1 ring-brand/20' : 'shadow-[0_1px_3px_rgba(13,6,45,0.06)] hover:shadow-md'
      } ${dimmed ? 'opacity-40' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        {task.status === 'DONE' ? <CompletedBadge /> : <PriorityBadge priority={task.priority} />}
        {canManage && !overlay && (
          <div onMouseDown={stop} onTouchStart={stop} onClick={stop} className="-mr-2 -mt-1">
            <Menu
              align="right"
              width="min-w-40"
              trigger={({ toggle }) => (
                <button onClick={toggle} aria-label="Task actions" className="grid size-8 place-items-center rounded-lg text-ink hover:bg-canvas">
                  <Ellipsis size={18} />
                </button>
              )}
            >
              {(close) => (
                <>
                  <MenuItem icon={Pencil} onClick={() => { close(); onEdit(task) }}>Edit task</MenuItem>
                  <MenuItem icon={Trash2} danger onClick={() => { close(); onDelete(task) }}>Delete</MenuItem>
                </>
              )}
            </Menu>
          </div>
        )}
      </div>

      <h3 className="mt-3 break-words text-lg font-semibold leading-snug">{task.title}</h3>
      {task.description && <p className="mt-1.5 line-clamp-2 break-words text-sm leading-relaxed text-muted">{task.description}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          {task.assignee ? <Avatar user={task.assignee} size={28} /> : <span className="size-7 rounded-full border border-dashed border-muted/50" />}
          <span className="truncate text-xs text-muted">{task.assignee?.name ?? 'Unassigned'}</span>
        </div>
        <span className={`flex items-center gap-1.5 text-xs ${overdue ? 'font-medium text-high' : 'text-muted'}`}>
          <CalendarDays size={14} />
          {formatDateTime(task.deadline)}
        </span>
      </div>
    </div>
  )
}

export function DraggableTaskCard({ task, draggable, ...props }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `task-${task.id}`,
    data: { task },
    disabled: !draggable,
  })
  return (
    <div ref={setNodeRef} {...(draggable ? { ...listeners, ...attributes } : {})} className={draggable ? 'cursor-grab touch-manipulation active:cursor-grabbing' : ''}>
      <TaskCardView task={task} dimmed={isDragging} {...props} />
    </div>
  )
}
