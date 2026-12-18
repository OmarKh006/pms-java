import { LogOut } from 'lucide-react'
import { Avatar, Button } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { COPYRIGHT } from '../lib/constants'

export default function SettingsPage() {
  const { user, isAdmin, logout } = useAuth()
  const rows = [
    ['Full name', user.name],
    ['Email', user.email],
    ['Role', isAdmin ? 'Administrator' : 'User'],
  ]
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
      <p className="mt-2 text-sm text-muted">Your account details. Editing the profile isn’t available yet.</p>

      <div className="mt-6 rounded-2xl border border-line p-6">
        <div className="flex items-center gap-4">
          <Avatar user={user} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
        </div>
        <dl className="mt-6 divide-y divide-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="truncate font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Button variant="outline" className="mt-6" onClick={logout}><LogOut size={16} />Sign out</Button>
      <p className="mt-10 text-xs text-muted">{COPYRIGHT}</p>
    </div>
  )
}
