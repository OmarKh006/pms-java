import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CircleAlert, Crown, UserPlus } from 'lucide-react'
import { Avatar, Button, ConfirmDialog, EmptyState, PageLoader } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAuth } from '../auth/AuthContext'
import { useTeamAccess } from '../auth/useTeamAccess'
import { useAddMember, useAssignLead, useMembers } from '../api/teams'
import { formatDate } from '../lib/format'
import { getErrorMessage } from '../lib/api'
import AddMemberModal from '../features/team/AddMemberModal'

export default function MembersPage() {
  const { teamId } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const { team, isLoading, error, access } = useTeamAccess(teamId)
  const members = useMembers(teamId, access.canViewMembers)
  const assignLead = useAssignLead(teamId)
  const addMember = useAddMember(teamId)
  const [inviting, setInviting] = useState(false)
  const [candidate, setCandidate] = useState(null)

  if (isLoading) return <PageLoader />
  if (error || !team) {
    return <EmptyState icon={CircleAlert} title="Project not found" action={<Link to="/"><Button variant="soft">Back to home</Button></Link>} />
  }
  if (!access.canViewMembers) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Only the lead and administrators can see the member list"
        action={<Link to={`/teams/${team.id}`}><Button variant="soft">Back to the board</Button></Link>}
      />
    )
  }

  const list = members.data ?? []
  const iAmMember = list.some((m) => m.userId === user.id)

  async function confirmLead() {
    try {
      await assignLead.mutateAsync(candidate.userId)
      toast.success(`${candidate.name} is now the project lead.`)
      setCandidate(null)
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  async function addMyself() {
    try {
      await addMember.mutateAsync(user.email)
      toast.success('You were added to the project.')
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={`/teams/${team.id}`} className="text-sm font-medium text-brand hover:underline">← {team.name}</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Members</h1>
          <p className="mt-2 text-sm text-muted">
            {list.length} {list.length === 1 ? 'person' : 'people'} in {team.name}
          </p>
        </div>
        <div className="flex gap-2">
          {access.isAdmin && !iAmMember && (
            <Button variant="outline" onClick={addMyself} loading={addMember.isPending}>Add myself</Button>
          )}
          {access.canAddMembers && <Button onClick={() => setInviting(true)}><UserPlus size={16} />Invite</Button>}
        </div>
      </div>

      {access.isAdmin && !team.lead && (
        <p className="mt-5 rounded-2xl bg-brand-soft px-5 py-4 text-sm">
          No lead yet. Invite someone by email, then use <strong>Make lead</strong> next to their name.
        </p>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-line">
        {members.isLoading ? (
          <PageLoader />
        ) : list.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-muted">Nobody has joined this project yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((m) => (
              <li key={m.userId} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <Avatar user={{ id: m.userId, name: m.name }} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.name}{m.userId === user.id && <span className="ml-2 text-xs text-muted">(you)</span>}</p>
                  <p className="truncate text-sm text-muted">{m.email}</p>
                </div>
                <span className="hidden text-xs text-muted sm:block">Joined {formatDate(m.joinedAt)}</span>
                {m.lead ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-low-soft px-2.5 py-1 text-xs font-medium text-low"><Crown size={13} />Lead</span>
                ) : access.isAdmin ? (
                  <Button size="sm" variant="soft" onClick={() => setCandidate(m)}>Make lead</Button>
                ) : (
                  <span className="rounded-md bg-canvas px-2.5 py-1 text-xs font-medium text-muted">Member</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {inviting && <AddMemberModal teamId={team.id} onClose={() => setInviting(false)} />}
      <ConfirmDialog
        open={!!candidate}
        onClose={() => setCandidate(null)}
        onConfirm={confirmLead}
        loading={assignLead.isPending}
        title="Change the project lead?"
        text={candidate ? `${candidate.name} will become the lead of ${team.name}. ${team.lead ? `${team.lead.name} stays on the team as a member.` : ''}` : ''}
        confirmLabel="Make lead"
      />
    </div>
  )
}
