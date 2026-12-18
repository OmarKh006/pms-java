import { useState } from 'react'
import { Link } from 'react-router'
import { Crown, FolderKanban, Plus } from 'lucide-react'
import { Avatar, Button, EmptyState, ErrorBanner, Input, PageLoader } from '../components/ui'
import { useToast } from '../components/Toast'
import { useAllTeams, useCreateTeam, useMyTeams } from '../api/teams'
import { getErrorMessage, getFieldErrors } from '../lib/api'
import { PROJECT_DOTS } from '../lib/constants'

// ADMIN only: create teams and reach their member management.
export default function TeamsPage() {
  const toast = useToast()
  const teams = useAllTeams()
  const mine = useMyTeams()
  const create = useCreateTeam()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const team = await create.mutateAsync(name.trim())
      toast.success(`“${team.name}” was created.`)
      setName('')
    } catch (err) {
      setError(getFieldErrors(err).name || getErrorMessage(err))
    }
  }

  const myIds = new Set((mine.data ?? []).map((t) => t.id))
  const list = teams.data ?? []

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Teams</h1>
      <p className="mt-2 text-sm text-muted">Create projects and choose who leads them.</p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New team name, e.g. Mobile App" required maxLength={80} className="sm:max-w-md" aria-label="Team name" invalid={!!error} />
        <Button type="submit" loading={create.isPending} className="h-11"><Plus size={16} />Create team</Button>
      </form>
      <div className="mt-3"><ErrorBanner>{error}</ErrorBanner></div>

      <div className="mt-8">
        {teams.isLoading ? (
          <PageLoader />
        ) : list.length === 0 ? (
          <EmptyState icon={FolderKanban} title="No teams yet" text="Create your first team above." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((t, i) => (
              <article key={t.id} className="flex flex-col rounded-2xl border border-line p-5">
                <div className="flex items-center gap-2.5">
                  <span className="size-2.5 rounded-full" style={{ background: PROJECT_DOTS[i % PROJECT_DOTS.length] }} />
                  <h2 className="truncate text-lg font-semibold">{t.name}</h2>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  {t.lead ? (
                    <><Avatar user={t.lead} size={26} /><span className="truncate"><Crown size={13} className="mr-1 inline text-progress" />{t.lead.name}</span></>
                  ) : (
                    <span className="rounded-md bg-low-soft px-2.5 py-1 text-xs font-medium text-low">No lead yet</span>
                  )}
                </div>
                <div className="mt-5 flex gap-2 pt-1">
                  <Link to={`/teams/${t.id}/members`} className="flex-1"><Button variant="soft" className="w-full">Members</Button></Link>
                  <Link to={`/teams/${t.id}`} className="flex-1"><Button variant="outline" className="w-full">{myIds.has(t.id) ? 'Open board' : 'View'}</Button></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
