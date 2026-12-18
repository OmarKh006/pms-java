import { useState } from 'react'
import { Button, ErrorBanner, Field, Input, Modal, Select, Textarea } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { useMembers } from '../../api/teams'
import { useCreateTask, useUpdateTask } from '../../api/tasks'
import { PRIORITIES } from '../../lib/constants'
import { defaultDeadline, toApiDateTime, toInputValue } from '../../lib/format'
import { getErrorMessage, getFieldErrors } from '../../lib/api'

// Create (task = null) or edit. Both use the same TaskRequest body on the API.
export default function TaskFormModal({ teamId, task, onClose }) {
  const toast = useToast()
  const members = useMembers(teamId)
  const create = useCreateTask(teamId)
  const update = useUpdateTask(teamId)
  const editing = !!task

  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    assigneeId: task?.assignee?.id ?? '',
    priority: task?.priority ?? 'MEDIUM',
    deadline: task ? toInputValue(task.deadline) : defaultDeadline(),
  })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const mutation = editing ? update : create

  async function submit(e) {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    const body = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
      priority: form.priority,
      deadline: toApiDateTime(form.deadline),
    }
    try {
      await mutation.mutateAsync(editing ? { id: task.id, ...body } : body)
      toast.success(editing ? 'Task updated.' : 'Task created.')
      onClose()
    } catch (err) {
      setFieldErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit task' : 'New task'}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner>{error}</ErrorBanner>
        <Field label="Title" error={fieldErrors.title}>
          <Input value={form.title} onChange={set('title')} maxLength={200} required autoFocus placeholder="e.g. Design onboarding screens" invalid={!!fieldErrors.title} />
        </Field>
        <Field label="Description" error={fieldErrors.description}>
          <Textarea value={form.description} onChange={set('description')} maxLength={2000} placeholder="What needs to be done?" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assignee" error={fieldErrors.assigneeId} hint={members.isLoading ? 'Loading members…' : undefined}>
            <Select value={form.assigneeId} onChange={set('assigneeId')}>
              <option value="">Unassigned</option>
              {(members.data ?? []).map((m) => (
                <option key={m.userId} value={m.userId}>{m.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" error={fieldErrors.priority}>
            <Select value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Deadline" error={fieldErrors.deadline}>
          <Input type="datetime-local" value={form.deadline} onChange={set('deadline')} required invalid={!!fieldErrors.deadline} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={mutation.isPending}>{editing ? 'Save changes' : 'Create task'}</Button>
        </div>
      </form>
    </Modal>
  )
}
