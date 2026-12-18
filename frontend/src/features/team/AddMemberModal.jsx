import { useState } from 'react'
import { Button, ErrorBanner, Field, Input, Modal } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { useAddMember } from '../../api/teams'
import { getErrorMessage, getFieldErrors } from '../../lib/api'

// ADMIN or team LEAD: add an existing user to the team by email.
export default function AddMemberModal({ teamId, onClose }) {
  const toast = useToast()
  const add = useAddMember(teamId)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  async function submit(e) {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    try {
      const member = await add.mutateAsync(email.trim())
      toast.success(`${member.name} was added to the project.`)
      onClose()
    } catch (err) {
      setFieldErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
    }
  }

  return (
    <Modal open onClose={onClose} title="Invite a member">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">The person needs a P.M.S account first. Enter the email they signed up with.</p>
        <ErrorBanner>{error}</ErrorBanner>
        <Field label="Email" error={fieldErrors.email}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus placeholder="name@company.com" invalid={!!fieldErrors.email} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={add.isPending}>Add member</Button>
        </div>
      </form>
    </Modal>
  )
}
