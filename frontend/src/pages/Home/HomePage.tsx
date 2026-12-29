import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getCategories, getProducts } from '../../services/product.service'
import { useBotConfig } from '../../hooks/useBotConfig'
import ProductCard from '../../components/products/ProductCard'
import ProductGridSkeleton from '../../components/products/ProductGridSkeleton'
import ErrorState from '../../components/common/ErrorState'
import TelegramIcon from '../../components/common/TelegramIcon'
import { categoryVisual } from '../../utils/categoryVisual'
import { formatMoney } from '../../utils/format'
import type { ProductListItem } from '../../types/product'
import { useI18n } from '../../hooks/useI18n'

const BENEFIT_ICONS = ['⚡', '🔐', '💎', '📍']

export default function HomePage() {
  const { t } = useI18n()
  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const featured = useQuery({
    queryKey: ['products', { featured: true, limit: 6 }],
    queryFn: () => getProducts({ featured: true, limit: 6 }),
  })
  const { botUrl } = useBotConfig()

  return (
    <div className="space-y-24">
      <Hero products={featured.data?.data} botUrl={botUrl} />

      {/* Kategoriyalar */}
      <section className="space-y-8">
        <SectionTitle eyebrow={t.home.catalogEyebrow} title={t.home.catalogTitle} />
        {categories.isError ? (
          <ErrorState error={categories.error} onRetry={() => categories.refetch()} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {(categories.data ?? Array.from({ length: 5 }, () => null)).map((c, i) => {
              if (!c) return <div key={i} className="skeleton h-48 rounded-3xl" />
              const v = categoryVisual(c.slug)
              return (
                <Link
                  key={c.id}
                  to={`/products?category=${c.slug}`}
                  className="group card relative flex animate-fade-up flex-col items-start gap-4 overflow-hidden p-5 transition duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <span
                    className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-20 blur-xl transition duration-500 group-hover:scale-150 group-hover:opacity-40 ${v.gradient}`}
                  />
                  <span
                    className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl shadow-lg transition duration-300 group-hover:-rotate-6 group-hover:scale-110 ${v.gradient}`}
                    aria-hidden
                  >
                    {v.emoji}
                  </span>
                  <span className="relative space-y-1">
                    <span className="block font-extrabold leading-tight group-hover:text-brand-700">{c.name}</span>
                    <span className="block text-xs text-slate-500">{t.categories[v.tagline]}</span>
                  </span>
                  <span className="relative mt-auto inline-flex items-center gap-1 text-xs font-bold text-slate-400 transition group-hover:text-brand-600">
                    {t.home.productsCount(c.productsCount)}
                    <span className="transition group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Mashhur mahsulotlar */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow={t.home.featuredEyebrow} title={t.home.featuredTitle} align="left" />
          <Link to="/products" className="btn-secondary">
            {t.home.allProducts} →
          </Link>
        </div>
        {featured.isLoading ? (
          <ProductGridSkeleton count={3} />
        ) : featured.isError ? (
          <ErrorState error={featured.error} onRetry={() => featured.refetch()} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.data?.data.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        )}
      </section>

      {/* Afzalliklar */}
      <section className="space-y-8">
        <SectionTitle eyebrow={t.home.whyEyebrow} title={t.home.whyTitle} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.benefits.map((b, i) => (
            <div
              key={b.title}
              className="group card animate-fade-up p-6 transition duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-violet-100 text-2xl transition group-hover:scale-110" aria-hidden>
                {BENEFIT_ICONS[i]}
              </span>
              <h3 className="font-extrabold">{b.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Qanday ishlaydi */}
      <section className="space-y-10">
        <SectionTitle eyebrow={t.home.stepsEyebrow} title={t.home.stepsTitle} />
        <ol className="relative grid gap-6 md:grid-cols-3">
          <span className="pointer-events-none absolute left-[16%] right-[16%] top-7 hidden h-0.5 bg-gradient-to-r from-brand-300 via-violet-300 to-pink-300 md:block" />
          {t.home.steps.map((s, i) => (
            <li key={s.title} className="relative flex flex-col items-center text-center">
              <span className="relative z-10 mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-xl font-extrabold text-white shadow-glow ring-8 ring-slate-50">
                {i + 1}
              </span>
              <h3 className="text-lg font-extrabold">{s.title}</h3>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-slate-500">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Bot CTA */}
      <section className="ink-scope relative overflow-hidden rounded-[2rem] bg-brand-gradient px-6 py-12 text-white shadow-glow sm:px-12">
        <span className="grid-pattern pointer-events-none absolute inset-0 opacity-50" />
        <span className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-xl space-y-3">
            <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">{t.home.ctaTitle}</h2>
            <p className="text-white/85">{t.home.ctaText}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {botUrl && (
              <a href={botUrl} target="_blank" rel="noreferrer" className="btn bg-white text-[#126eab] shadow-xl hover:-translate-y-0.5">
                <TelegramIcon className="h-5 w-5" /> {t.home.ctaBot}
              </a>
            )}
            <Link to="/products" className="btn glass text-white hover:bg-white/20">
              {t.home.ctaShop}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function SectionTitle({ eyebrow, title, align = 'center' }: { eyebrow: string; title: string; align?: 'center' | 'left' }) {
  return (
    <div className={`space-y-2 ${align === 'center' ? 'text-center' : ''}`}>
      <p className="text-sm font-bold uppercase tracking-widest text-brand-600">{eyebrow}</p>
      <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
    </div>
  )
}

/* ---------------- Banner ---------------- */

const heroCards = [
  { slug: 'telegram-premium', className: 'left-0 top-0 -rotate-6 animate-float', size: 'w-56' },
  { slug: 'telegram-stars', className: 'right-0 top-20 rotate-6 animate-float-slow [animation-delay:-3s]', size: 'w-52' },
  { slug: 'telegram-boost', className: 'bottom-0 left-16 -rotate-2 animate-float [animation-delay:-1.5s]', size: 'w-52' },
]

function Hero({ products, botUrl }: { products?: ProductListItem[]; botUrl: string | null }) {
  const { t } = useI18n()
  return (
    <section className="ink-scope relative -mt-2 overflow-hidden rounded-[2rem] bg-ink-900 dark:ring-1 dark:ring-white/10 px-6 py-14 text-white shadow-2xl sm:px-12 sm:py-20">
      {/* Fon bezaklari */}
      <span className="grid-pattern pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <span className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-500/40 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-40 right-0 h-[28rem] w-[28rem] rounded-full bg-accent-600/40 blur-3xl" />
      <span className="pointer-events-none absolute bottom-10 left-1/3 h-40 w-40 rounded-full bg-pink-500/20 blur-3xl" />

      <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-7">
          <span className="glass inline-flex animate-fade-up items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-white/90">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {t.home.badge}
          </span>

          <h1 className="animate-fade-up text-4xl font-extrabold leading-[1.08] tracking-tight [animation-delay:80ms] sm:text-5xl lg:text-6xl">
            {t.home.titleA}{' '}
            <span className="text-gradient animate-gradient">{t.home.titleHighlight}</span>
            {t.home.titleB && ` ${t.home.titleB}`}
          </h1>

          <p className="max-w-xl animate-fade-up text-base leading-relaxed text-slate-300 [animation-delay:160ms] sm:text-lg">
            {t.home.subtitle}
          </p>

          <div className="flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
            <Link to="/products" className="btn-primary px-6 py-3.5 text-base">
              {t.home.cta}
              <span aria-hidden>→</span>
            </Link>
            {botUrl && (
              <a href={botUrl} target="_blank" rel="noreferrer" className="btn glass px-6 py-3.5 text-base text-white hover:bg-white/20">
                <TelegramIcon className="h-5 w-5" /> {t.home.bot}
              </a>
            )}
          </div>

          <ul className="flex animate-fade-up flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400 [animation-delay:320ms]">
            {t.home.checks.map((c) => (
              <li key={c} className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/15 text-xs text-emerald-400">✓</span>
                {c}
              </li>
            ))}
          </ul>
        </div>

        {/* Suzib turuvchi kartalar */}
        <div className="relative mx-auto hidden h-[27rem] w-full max-w-md lg:block" aria-hidden>
          {heroCards.map((c) => {
            const v = categoryVisual(c.slug)
            const p = products?.find((x) => x.category.slug === c.slug)
            return (
              <div key={c.slug} className={`absolute ${c.className} ${c.size}`}>
                <div className="glass rounded-3xl p-4 shadow-2xl">
                  <div className={`mb-3 flex h-24 items-center justify-center rounded-2xl bg-gradient-to-br text-5xl ${v.gradient}`}>
                    {v.emoji}
                  </div>
                  <p className="font-extrabold">{p?.name ?? '\u00a0'}</p>
                  <div className="mt-1 flex items-center justify-between text-sm">
                    <span className="text-slate-300">{t.categories[v.tagline]}</span>
                  </div>
                  {p?.fromPrice && (
                    <p className="mt-2 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                      {t.home.fromPrice(formatMoney(p.fromPrice, p.currency))}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
