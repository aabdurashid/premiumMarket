import { useI18n } from '../../hooks/useI18n'

export default function Spinner({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-sm font-medium text-slate-500" role="status">
      <span className="relative flex h-12 w-12">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/30" />
        <span className="relative h-12 w-12 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-500" />
      </span>
      {label ?? t.common.loading}
    </div>
  )
}
