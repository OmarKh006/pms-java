import { useEffect, useRef, useState } from 'react'
import { CircleAlert, LoaderCircle, X } from 'lucide-react'
import { PRIORITY_BY_KEY, STATUS_BY_KEY } from '../lib/constants'
import { avatarColor, initials } from '../lib/format'

/* ---------- Buttons & form controls ---------- */

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  outline: 'border border-line bg-white text-muted hover:bg-canvas hover:text-ink',
  soft: 'bg-brand-soft text-brand hover:bg-[#e0d9fb]',
  danger: 'bg-high text-white hover:bg-[#c25d68]',
  ghost: 'text-muted hover:bg-canvas hover:text-ink',
}
const sizes = { md: 'h-10 px-4 text-sm', sm: 'h-8 px-3 text-xs', icon: 'size-9' }

export function Button({ variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props }) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle size={16} className="animate-spin" />}
      {children}
    </button>
  )
}

const controlCls =
  'w-full rounded-lg border bg-white px-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-canvas'

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-high">{error}</span>}
    </label>
  )
}

export function Input({ invalid, className = '', ...props }) {
  return <input className={`${controlCls} h-11 ${invalid ? 'border-high' : 'border-line'} ${className}`} {...props} />
}

export function Textarea({ invalid, className = '', ...props }) {
  return <textarea className={`${controlCls} min-h-24 resize-y py-2.5 ${invalid ? 'border-high' : 'border-line'} ${className}`} {...props} />
}

export function Select({ invalid, className = '', children, ...props }) {
  return (
    <select className={`${controlCls} h-11 ${invalid ? 'border-high' : 'border-line'} ${className}`} {...props}>
      {children}
    </select>
  )
}

/* ---------- Feedback ---------- */

export function Spinner({ size = 22 }) {
  return <LoaderCircle size={size} className="animate-spin text-brand" />
}

export function PageLoader() {
  return (
    <div className="grid h-full min-h-60 place-items-center">
      <Spinner size={30} />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-canvas/60 px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Icon size={22} />
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBanner({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-high-soft px-3.5 py-2.5 text-sm text-high">
      <CircleAlert size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

/* ---------- Badges & avatars ---------- */

export function PriorityBadge({ priority }) {
  const p = PRIORITY_BY_KEY[priority]
  if (!p) return null
  return <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${p.cls}`}>{p.label}</span>
}

export function CompletedBadge() {
  return <span className="inline-block rounded-md bg-ok-soft px-2.5 py-1 text-xs font-medium text-ok">Completed</span>
}

export function StatusDot({ status, className = '' }) {
  return <span className={`inline-block size-2 rounded-full ${className}`} style={{ background: STATUS_BY_KEY[status]?.color }} />
}

export function Avatar({ user, size = 28, ring = false }) {
  const c = avatarColor(user?.id)
  return (
    <span
      title={user?.name}
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold ${ring ? 'ring-2 ring-white' : ''}`}
      style={{ width: size, height: size, background: c.bg, color: c.fg, fontSize: size * 0.38 }}
    >
      {initials(user?.name)}
    </span>
  )
}

export function AvatarStack({ users = [], max = 4, size = 32 }) {
  const shown = users.slice(0, max)
  const extra = users.length - shown.length
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((u) => (
        <Avatar key={u.id} user={u} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          className="grid place-items-center rounded-full bg-high-soft font-medium text-high ring-2 ring-white"
          style={{ width: size, height: size, fontSize: size * 0.36 }}
        >
          +{extra}
        </span>
      )}
    </div>
  )
}

/* ---------- Overlays ---------- */

export function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  const width = size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${width}`}>
        <div className="flex items-center justify-between gap-4 px-6 pt-6">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 pb-6 pt-4">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = 'Confirm', danger = false, loading = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

export function Menu({ trigger, children, align = 'left', width = 'min-w-52' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div className={`absolute z-30 mt-2 rounded-xl border border-line bg-white p-1.5 shadow-xl ${width} ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon: Icon, danger = false, className = '', children, ...props }) {
  return (
    <button
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-canvas ${danger ? 'text-high' : 'text-ink'} ${className}`}
      {...props}
    >
      {Icon && <Icon size={16} className={danger ? '' : 'text-muted'} />}
      {children}
    </button>
  )
}
