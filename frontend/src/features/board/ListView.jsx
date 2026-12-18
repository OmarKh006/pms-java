import { Avatar, PriorityBadge, Select } from '../../components/ui'
import { STATUSES, STATUS_BY_KEY } from '../../lib/constants'
import { formatDateTime, isOverdue } from '../../lib/format'

export default function ListView({ tasks, me, isLead, showTeam = false, onMove, onOpen }) {
  const canMove = (t) => isLead || t.assignee?.id === me.id
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-canvas text-xs font-semibold text-muted">
          <tr>
            <th className="px-5 py-3">Task</th>
            {showTeam && <th className="px-3 py-3">Project</th>}
            <th className="px-3 py-3">Assignee</th>
            <th className="px-3 py-3">Priority</th>
            <th className="px-3 py-3">Deadline</th>
            <th className="px-3 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {tasks.map((t) => (
            <tr key={t.id} onClick={() => onOpen(t)} className="cursor-pointer hover:bg-canvas/60">
              <td className="max-w-xs px-5 py-3.5">
                <p className="truncate font-medium">{t.title}</p>
                {t.description && <p className="truncate text-xs text-muted">{t.description}</p>}
              </td>
              {showTeam && <td className="px-3 py-3.5 text-muted">{t.teamName}</td>}
              <td className="px-3 py-3.5">
                {t.assignee ? (
                  <span className="flex items-center gap-2"><Avatar user={t.assignee} size={24} />{t.assignee.name}</span>
                ) : (
                  <span className="text-muted">Unassigned</span>
                )}
              </td>
              <td className="px-3 py-3.5"><PriorityBadge priority={t.priority} /></td>
              <td className={`whitespace-nowrap px-3 py-3.5 ${isOverdue(t) ? 'font-medium text-high' : 'text-muted'}`}>{formatDateTime(t.deadline)}</td>
              <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                {canMove(t) ? (
                  <Select
                    aria-label={`Status of ${t.title}`}
                    value={t.status}
                    onChange={(e) => onMove(t, e.target.value)}
                    className="!h-9 !w-36 !text-xs"
                  >
                    {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </Select>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs">
                    <span className="size-2 rounded-full" style={{ background: STATUS_BY_KEY[t.status].color }} />
                    {STATUS_BY_KEY[t.status].label}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
