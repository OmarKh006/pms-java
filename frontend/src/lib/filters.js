import { isOverdue, isThisWeek, isToday } from './format'

export const DATE_FILTERS = [
  { key: 'all', label: 'All dates' },
  { key: 'today', label: 'Due today' },
  { key: 'week', label: 'Due this week' },
  { key: 'overdue', label: 'Overdue' },
]

export const DEFAULT_FILTERS = { priorities: [], assignee: 'all', date: 'all' }

export const countActiveFilters = (f) =>
  (f.priorities.length ? 1 : 0) + (f.assignee !== 'all' ? 1 : 0) + (f.date !== 'all' ? 1 : 0)

// Filtering and search happen in the browser: V1 of the API has no query parameters.
export function applyFilters(tasks, filters, query, me) {
  const q = query.trim().toLowerCase()
  return tasks.filter((t) => {
    if (filters.priorities.length && !filters.priorities.includes(t.priority)) return false

    if (filters.assignee === 'me' && t.assignee?.id !== me?.id) return false
    if (filters.assignee === 'unassigned' && t.assignee) return false
    if (/^\d+$/.test(String(filters.assignee)) && t.assignee?.id !== Number(filters.assignee)) return false

    if (filters.date === 'today' && !isToday(t.deadline)) return false
    if (filters.date === 'week' && !isThisWeek(t.deadline)) return false
    if (filters.date === 'overdue' && !isOverdue(t)) return false

    if (q) {
      const haystack = [t.title, t.description, t.assignee?.name, t.teamName].filter(Boolean).join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}
