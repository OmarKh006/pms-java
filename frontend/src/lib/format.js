import { AVATAR_COLORS } from './constants'

const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})
const longFmt = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
})

// The API sends LocalDateTime without a timezone ("2026-12-20T10:00:00"), parsed as local time.
export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '')
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '')
export const formatLong = (iso) => (iso ? longFmt.format(new Date(iso)) : '')

// <input type="datetime-local"> <-> API
export const toInputValue = (iso) => (iso ? iso.slice(0, 16) : '')
export const toApiDateTime = (value) => (value.length === 16 ? `${value}:00` : value)

export function defaultDeadline() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(17, 0, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const isOverdue = (task) => task.status !== 'DONE' && new Date(task.deadline) < new Date()

export function isToday(iso) {
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}

export function isThisWeek(iso) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  const d = new Date(iso)
  return d >= start && d < end
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export const avatarColor = (id = 0) => AVATAR_COLORS[Math.abs(Number(id)) % AVATAR_COLORS.length]
export const firstName = (name = '') => name.trim().split(/\s+/)[0] || ''
