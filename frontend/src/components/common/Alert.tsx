import type { ReactNode } from 'react'

const styles = {
  error: 'border-red-200 bg-red-50/80 text-red-700',
  success: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
  info: 'border-brand-200 bg-brand-50/80 text-brand-800',
}

export default function Alert({ type = 'info', children }: { type?: keyof typeof styles; children: ReactNode }) {
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`animate-fade-up rounded-2xl border px-4 py-3 text-sm ${styles[type]}`}>
      {children}
    </div>
  )
}
