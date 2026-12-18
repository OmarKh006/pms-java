import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import AuthShell from '../components/AuthShell'
import { Button, ErrorBanner, Field, Input } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { getErrorMessage } from '../lib/api'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email.trim(), form.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.response?.status === 401 ? 'Wrong email or password.' : getErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to your projects."
      footer={<>New to P.M.S? <Link to="/signup" className="font-semibold text-brand hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner>{error}</ErrorBanner>
        <Field label="Email">
          <Input type="email" autoComplete="email" required autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" />
        </Field>
        <Field label="Password">
          <div className="relative">
            <Input type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" className="pr-11" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <Button type="submit" loading={loading} className="h-11 w-full">Sign in</Button>
      </form>
    </AuthShell>
  )
}
