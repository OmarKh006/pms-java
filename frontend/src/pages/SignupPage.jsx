import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthShell from '../components/AuthShell'
import { Button, ErrorBanner, Field, Input } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { getErrorMessage, getFieldErrors } from '../lib/api'

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    setLoading(true)
    try {
      await signup({ name: form.name.trim(), email: form.email.trim(), password: form.password })
      navigate('/', { replace: true })
    } catch (err) {
      setFieldErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join P.M.S to see the projects you’re part of."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner>{error}</ErrorBanner>
        <Field label="Full name" error={fieldErrors.name}>
          <Input autoComplete="name" required autoFocus value={form.name} onChange={set('name')} placeholder="Your name" invalid={!!fieldErrors.name} />
        </Field>
        <Field label="Email" error={fieldErrors.email}>
          <Input type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="name@company.com" invalid={!!fieldErrors.email} />
        </Field>
        <Field label="Password" error={fieldErrors.password} hint="8 to 72 characters.">
          <Input type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={form.password} onChange={set('password')} placeholder="Choose a password" invalid={!!fieldErrors.password} />
        </Field>
        <Button type="submit" loading={loading} className="h-11 w-full">Create account</Button>
      </form>
    </AuthShell>
  )
}
