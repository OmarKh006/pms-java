export const STATUSES = [
  { key: 'TODO', label: 'To Do', color: '#5030e5' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: '#ffa500' },
  { key: 'IN_REVIEW', label: 'In Review', color: '#76a5ea' },
  { key: 'DONE', label: 'Done', color: '#7ac555' },
]
export const STATUS_BY_KEY = Object.fromEntries(STATUSES.map((s) => [s.key, s]))

export const PRIORITIES = [
  { key: 'LOW', label: 'Low', cls: 'bg-low-soft text-low' },
  { key: 'MEDIUM', label: 'Medium', cls: 'bg-brand-soft text-brand' },
  { key: 'HIGH', label: 'High', cls: 'bg-high-soft text-high' },
]
export const PRIORITY_BY_KEY = Object.fromEntries(PRIORITIES.map((p) => [p.key, p]))

export const PROJECT_DOTS = ['#68b266', '#ffa500', '#c9a9f5', '#76a5ea']

export const AVATAR_COLORS = [
  { bg: '#fde4c8', fg: '#b86a1c' },
  { bg: '#d9ecd6', fg: '#3f7d3c' },
  { bg: '#dcd5fb', fg: '#5030e5' },
  { bg: '#d5e6fb', fg: '#2f67b5' },
  { bg: '#fbd9dd', fg: '#b6454f' },
]

export const APP_NAME = 'P.M.S'
export const AUTHORS = 'Omar Khairy, Zyad Emad, and Yusuf Rafat'
export const COPYRIGHT = `© ${new Date().getFullYear()} P.M.S. Made by ${AUTHORS}.`
