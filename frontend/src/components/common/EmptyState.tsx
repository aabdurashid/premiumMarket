import type { ReactNode } from 'react'

export default function EmptyState({
  icon = '🗂️',
  title,
  text,
  action,
}: {
  icon?: string
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="card relative flex flex-col items-center gap-4 overflow-hidden px-6 py-16 text-center">
      <div className="pointer-events-none absolute -top-24 h-48 w-96 rounded-full bg-brand-200/40 blur-3xl" />
      <span className="relative flex h-20 w-20 animate-float items-center justify-center rounded-3xl bg-gradient-to-br from-brand-50 to-violet-50 text-4xl shadow-card" aria-hidden>
        {icon}
      </span>
      <h2 className="relative text-xl font-extrabold">{title}</h2>
      {text && <p className="relative max-w-md text-sm text-slate-500">{text}</p>}
      {action && <div className="relative">{action}</div>}
    </div>
  )
}
