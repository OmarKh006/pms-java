export function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="13" r="9" fill="#5030e5" />
      <circle cx="20" cy="19" r="9" fill="#a78bfa" fillOpacity=".85" />
    </svg>
  )
}

export function Logo({ size = 30, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className="text-[22px] font-bold tracking-tight text-ink">P.M.S</span>
    </div>
  )
}
