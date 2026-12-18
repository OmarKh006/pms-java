import { useState } from 'react'
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { STATUSES } from '../../lib/constants'
import { DraggableTaskCard, TaskCardView } from './TaskCard'

function Column({ status, tasks, canAdd, onAdd, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.key })
  return (
    <section
      ref={setNodeRef}
      aria-label={status.label}
      className={`flex w-[300px] shrink-0 snap-start flex-col rounded-3xl p-4 transition-colors sm:w-[320px] lg:min-h-0 lg:w-auto lg:min-w-[260px] lg:flex-1 ${
        isOver ? 'bg-brand-soft outline-2 -outline-offset-2 outline-dashed outline-brand/40' : 'bg-canvas'
      }`}
    >
      <header className="shrink-0">
        <div className="flex items-center justify-between px-1 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="size-2 rounded-full" style={{ background: status.color }} />
            <h2 className="text-[15px] font-medium">{status.label}</h2>
            <span className="grid size-5 place-items-center rounded-full bg-black/5 text-xs text-muted">{tasks.length}</span>
          </div>
          {canAdd && (
            <button onClick={onAdd} aria-label="Add task" className="grid size-6 place-items-center rounded-md bg-brand-soft text-brand hover:bg-[#ddd5fb]">
              <Plus size={15} />
            </button>
          )}
        </div>
        <div className="h-[3px] rounded-full" style={{ background: status.color }} />
      </header>
      <div className="mt-4 space-y-4 scrollbar-thin lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
        {children}
        {tasks.length === 0 && <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-muted">No tasks</p>}
      </div>
    </section>
  )
}

export default function Board({ tasks, me, isLead, onMove, onOpen, onAdd, onEdit, onDelete }) {
  const [active, setActive] = useState(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  )
  // Same rule as the API: the lead or the assignee can change a task's status.
  const canMove = (t) => isLead || t.assignee?.id === me.id

  const byDeadline = (a, b) => new Date(a.deadline) - new Date(b.deadline)

  return (
    <DndContext
      sensors={sensors}
      onDragStart={({ active }) => setActive(active.data.current.task)}
      onDragCancel={() => setActive(null)}
      onDragEnd={({ active, over }) => {
        setActive(null)
        const task = active.data.current.task
        if (over && over.id !== task.status) onMove(task, over.id)
      }}
    >
      <div className="flex snap-x gap-5 overflow-x-auto pb-4 scrollbar-thin lg:min-h-0 lg:flex-1 lg:items-stretch lg:pb-0">
        {STATUSES.map((status) => {
          const list = tasks.filter((t) => t.status === status.key).sort(byDeadline)
          return (
            <Column key={status.key} status={status} tasks={list} canAdd={isLead && status.key === 'TODO'} onAdd={onAdd}>
              {list.map((t) => (
                <DraggableTaskCard key={t.id} task={t} draggable={canMove(t)} canManage={isLead} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />
              ))}
            </Column>
          )
        })}
      </div>
      <DragOverlay>
        {active ? <TaskCardView task={active} overlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}
