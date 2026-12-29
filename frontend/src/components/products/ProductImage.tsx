import { categoryVisual } from '../../utils/categoryVisual'

interface Props {
  imageUrl: string | null
  categorySlug: string
  name: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

/** Mahsulot rasmi; rasm yo'q bo'lsa kategoriya rangidagi bezakli muqova */
export default function ProductImage({ imageUrl, categorySlug, name, className = '', size = 'md' }: Props) {
  if (imageUrl) {
    return <img src={imageUrl} alt={name} className={`object-cover ${className}`} loading="lazy" />
  }
  const v = categoryVisual(categorySlug)
  const tile = { sm: 'h-10 w-10 text-xl rounded-xl', md: 'h-20 w-20 text-4xl rounded-3xl', lg: 'h-32 w-32 text-6xl rounded-[2rem]' }[size]

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${v.gradient} ${className}`}
      role="img"
      aria-label={name}
    >
      {size !== 'sm' && (
        <>
          <span className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/25 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-16 -right-8 h-48 w-48 rounded-full bg-black/10 blur-2xl" />
          <span className="grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        </>
      )}
      <span
        className={`relative flex items-center justify-center ${
          size === 'sm' ? '' : 'border border-white/30 bg-white/20 shadow-xl backdrop-blur-md'
        } ${tile} transition duration-500 group-hover:-rotate-6 group-hover:scale-110`}
        aria-hidden
      >
        <span className="drop-shadow-md">{v.emoji}</span>
      </span>
    </div>
  )
}
