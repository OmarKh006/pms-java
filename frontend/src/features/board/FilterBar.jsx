import { CalendarDays, ChevronDown, Funnel, LayoutGrid, Rows3 } from 'lucide-react'
import { Menu, Select } from '../../components/ui'
import { PRIORITIES } from '../../lib/constants'
import { DATE_FILTERS, DEFAULT_FILTERS, countActiveFilters } from '../../lib/filters'

const triggerCls = (active) =>
  `flex h-11 items-center gap-2 rounded-lg border bg-white px-3.5 text-sm font-medium transition-colors hover:bg-canvas ${
    active ? 'border-brand text-brand' : 'border-line text-muted'
  }`

export default function FilterBar({ filters, onChange, assignees, view, onView, trailing }) {
  const active = countActiveFilters(filters)
  const togglePriority = (key) =>
    onChange({
      ...filters,
      priorities: filters.priorities.includes(key) ? filters.priorities.filter((p) => p !== key) : [...filters.priorities, key],
    })
  const dateLabel = DATE_FILTERS.find((d) => d.key === filters.date)?.label

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Menu
        width="w-72"
        trigger={({ toggle }) => (
          <button onClick={toggle} className={triggerCls(filters.priorities.length || filters.assignee !== 'all')}>
            <Funnel size={16} />
            Filter
            {(filters.priorities.length > 0 || filters.assignee !== 'all') && (
              <span className="grid size-5 place-items-center rounded-full bg-brand text-[11px] text-white">
                {(filters.priorities.length ? 1 : 0) + (filters.assignee !== 'all' ? 1 : 0)}
              </span>
            )}
            <ChevronDown size={16} />
          </button>
        )}
      >
        <div className="space-y-4 p-2.5">
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-muted">Priority</legend>
            <div className="space-y-1.5">
              {PRIORITIES.map((p) => (
                <label key={p.key} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input type="checkbox" className="size-4 accent-brand" checked={filters.priorities.includes(p.key)} onChange={() => togglePriority(p.key)} />
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${p.cls}`}>{p.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="mb-2 block text-xs font-semibold text-muted" htmlFor="assignee-filter">Assignee</label>
            <Select id="assignee-filter" value={filters.assignee} onChange={(e) => onChange({ ...filters, assignee: e.target.value })} className="!h-10">
              <option value="all">Everyone</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
              {assignees.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </div>
          {(filters.priorities.length > 0 || filters.assignee !== 'all') && (
            <button onClick={() => onChange({ ...filters, priorities: [], assignee: 'all' })} className="text-sm font-medium text-brand hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </Menu>

      <Menu
        trigger={({ toggle }) => (
          <button onClick={toggle} className={triggerCls(filters.date !== 'all')}>
            <CalendarDays size={16} />
            {dateLabel}
            <ChevronDown size={16} />
          </button>
        )}
      >
        {(close) =>
          DATE_FILTERS.map((d) => (
            <button
              key={d.key}
              onClick={() => { onChange({ ...filters, date: d.key }); close() }}
              className={`flex w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-canvas ${filters.date === d.key ? 'font-semibold text-brand' : ''}`}
            >
              {d.label}
            </button>
          ))
        }
      </Menu>

      {active > 0 && (
        <button onClick={() => onChange(DEFAULT_FILTERS)} className="text-sm font-medium text-brand hover:underline">Reset</button>
      )}

      <div className="ml-auto flex items-center gap-3">
        {trailing}
        {onView && (
        <div className="flex items-center gap-1 rounded-lg border border-line p-1" role="group" aria-label="View">
          {[
            { key: 'board', icon: Rows3, label: 'Board view' },
            { key: 'list', icon: LayoutGrid, label: 'List view' },
          ].map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => onView(key)}
              aria-label={label}
              aria-pressed={view === key}
              className={`grid size-9 place-items-center rounded-md transition-colors ${view === key ? 'bg-brand text-white' : 'text-muted hover:bg-canvas'}`}
            >
              <Icon size={18} className={key === 'board' ? 'rotate-90' : ''} />
            </button>
          ))}
        </div>
        )}
      </div>
    </div>
  )
}
