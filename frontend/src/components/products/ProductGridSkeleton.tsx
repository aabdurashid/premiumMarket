import { useI18n } from '../../hooks/useI18n'

export default function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  const { t } = useI18n()
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label={t.products.loadingLabel}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="skeleton aspect-[16/10]" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-3 w-1/3 rounded-full" />
            <div className="skeleton h-5 w-2/3 rounded-full" />
            <div className="skeleton h-3 w-full rounded-full" />
            <div className="flex items-end justify-between pt-3">
              <div className="skeleton h-6 w-28 rounded-full" />
              <div className="skeleton h-11 w-11 rounded-2xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
