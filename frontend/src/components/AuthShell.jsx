import { Logo } from './Logo'
import { COPYRIGHT } from '../lib/constants'

const previews = [
  { tag: 'High', tagCls: 'bg-high-soft text-high', title: 'Wireframes', color: '#5030e5' },
  { tag: 'Low', tagCls: 'bg-low-soft text-low', title: 'Onboarding illustrations', color: '#ffa500' },
  { tag: 'Completed', tagCls: 'bg-ok-soft text-ok', title: 'Mobile app design', color: '#7ac555' },
]

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-shell p-4 sm:p-8">
      <div className="w-full max-w-5xl">
        <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-20px_rgba(13,6,45,0.25)] lg:grid lg:grid-cols-[1fr_0.9fr]">
          <div className="p-7 sm:p-12">
            <Logo />
            <h1 className="mt-10 text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 text-center text-sm text-muted">{footer}</div>
          </div>

          <div className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <span className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
            <span className="absolute -bottom-24 -left-10 size-72 rounded-full bg-white/10" />
            <div className="relative">
              <h2 className="text-3xl font-bold leading-tight">Plan it. Assign it. Ship it together.</h2>
              <p className="mt-3 max-w-sm text-sm text-white/80">
                One board for every project. Leads assign the work, members move it forward.
              </p>
            </div>
            <div className="relative space-y-3">
              {previews.map((p, i) => (
                <div key={p.title} className="rounded-2xl bg-white p-4 text-ink shadow-lg" style={{ marginLeft: i * 18 }}>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${p.tagCls}`}>{p.tag}</span>
                  <p className="mt-2 text-sm font-semibold">{p.title}</p>
                  <div className="mt-3 h-1 rounded-full" style={{ background: p.color }} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-muted">{COPYRIGHT}</p>
      </div>
    </div>
  )
}
