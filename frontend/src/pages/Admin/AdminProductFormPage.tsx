import { cloneElement, useId, useMemo, useState, type ReactElement } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { adminError, getAdminProduct, listAdminCategories, localText, saveAdminProduct } from '../../services/admin.service'
import Alert from '../../components/common/Alert'
import ErrorState from '../../components/common/ErrorState'
import Spinner from '../../components/common/Spinner'
import type { Dict } from '../../i18n'
import type { AdminCategory, AdminProduct, FieldKey, LocalizedText } from '../../types/admin'
import { useI18n } from '../../hooks/useI18n'

const TEXT_LANGS = ['uz', 'ru', 'en'] as const
type TextLang = (typeof TEXT_LANGS)[number]
const FIELD_KEYS: FieldKey[] = ['recipient_username', 'channel_link']

/** 169000 -> "169 000" (kiritish maydoni uchun) */
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ')
const digits = (s: string) => s.replace(/\s/g, '')

/** Forma maydonlari matn, serverga esa son ketadi. Chegaralar backenddagi bilan bir xil. */
function buildSchema(e: Dict['panel']['form']['errors']) {
  const integer = (max: number) =>
    z
      .string()
      .transform(digits)
      .pipe(z.string().regex(/^0*[1-9]\d*$/, e.number))
      .transform(Number)
      .pipe(z.number().max(max, e.tooBig))
  const optionalInteger = (max: number) => z.union([z.literal('').transform(() => null), integer(max)])
  const text = (max: number) => z.string().trim().max(max, e.long(max))
  const localized = (max: number, required: boolean) =>
    z.object({ uz: required ? text(max).min(1, e.required) : text(max), ru: text(max), en: text(max) })
  const PRICE = 1_000_000_000
  const COUNT = 100_000_000

  const base = z.object({
    categoryId: z.string().min(1, e.required),
    name: localized(200, true),
    shortDescription: localized(300, false),
    description: localized(5000, false),
    imageUrl: z.union([z.literal('').transform(() => null), z.url({ protocol: /^https$/, error: e.url }).max(1000)]),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
    requiredFields: z.array(z.enum(FIELD_KEYS)),
    variants: z.array(
      z.object({
        id: z.string().optional(),
        name: localized(128, true),
        price: integer(PRICE),
        durationMonths: optionalInteger(120),
        quantity: optionalInteger(COUNT),
        isActive: z.boolean(),
      }),
    ),
  })
  const checkOptions = (v: { isActive: boolean; hasCustom: boolean; variants: { isActive: boolean }[] }) =>
    !v.isActive || v.hasCustom || v.variants.some((x) => x.isActive)
  const optionsIssue = { path: ['options'], message: e.needOption }

  return z
    .discriminatedUnion('hasCustom', [
      base.extend({ hasCustom: z.literal(false), custom: z.unknown().transform(() => null) }),
      base.extend({
        hasCustom: z.literal(true),
        custom: z
          .object({ unitPrice: integer(PRICE), min: integer(COUNT), max: integer(COUNT) })
          .refine((x) => x.min <= x.max, { path: ['max'], message: e.minMax }),
      }),
    ])
    .refine(checkOptions, optionsIssue)
}

interface FormValues {
  categoryId: string
  name: LocalizedText
  shortDescription: LocalizedText
  description: LocalizedText
  imageUrl: string
  isFeatured: boolean
  isActive: boolean
  requiredFields: FieldKey[]
  hasCustom: boolean
  custom: { unitPrice: string; min: string; max: string }
  variants: { id?: string; name: LocalizedText; price: string; durationMonths: string; quantity: string; isActive: boolean }[]
  /** Faqat umumiy xato xabari uchun */
  options?: never
}
type FormOutput = z.output<ReturnType<typeof buildSchema>>

const blank = (): LocalizedText => ({ uz: '', ru: '', en: '' })
const newVariant = (): FormValues['variants'][number] => ({ name: blank(), price: '', durationMonths: '', quantity: '', isActive: true })

function toForm(p: AdminProduct | undefined): FormValues {
  if (!p) {
    return {
      categoryId: '',
      name: blank(),
      shortDescription: blank(),
      description: blank(),
      imageUrl: '',
      isFeatured: false,
      isActive: true,
      requiredFields: ['recipient_username'],
      hasCustom: false,
      custom: { unitPrice: '', min: '', max: '' },
      variants: [newVariant()],
    }
  }
  const num = (n: number | null | undefined) => (n ? group(n) : '')
  return {
    categoryId: p.category.id,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    imageUrl: p.imageUrl ?? '',
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    requiredFields: p.requiredFields,
    hasCustom: p.custom !== null,
    custom: { unitPrice: num(p.custom?.unitPrice), min: num(p.custom?.min), max: num(p.custom?.max) },
    variants: p.variants.map((v) => ({
      id: v.id,
      name: v.name,
      price: num(v.price),
      durationMonths: num(v.durationMonths),
      quantity: num(v.quantity),
      isActive: v.isActive,
    })),
  }
}

export default function AdminProductFormPage() {
  const { t } = useI18n()
  const { id } = useParams()
  const product = useQuery({
    queryKey: ['admin', 'products', id],
    queryFn: () => getAdminProduct(id!),
    enabled: !!id,
    // Tahrirlash paytida forma ostidagi ma'lumot almashib qolmasin
    refetchOnWindowFocus: false,
    retry: 1,
  })
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: listAdminCategories })
  const failed = [product, categories].find((q) => q.isError)

  return (
    <section className="space-y-6">
      <Link to="/admin/products" className="text-sm text-slate-500 hover:text-slate-900">
        {t.panel.form.back}
      </Link>
      {failed ? (
        <ErrorState error={failed.error} onRetry={() => failed.refetch()} />
      ) : product.isLoading || categories.isLoading ? (
        <Spinner />
      ) : (
        <ProductForm key={id ?? 'new'} product={product.data} categories={categories.data!} />
      )}
    </section>
  )
}

function ProductForm({ product, categories }: { product?: AdminProduct; categories: AdminCategory[] }) {
  const { t, lang } = useI18n()
  const c = t.panel.form
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const [textLang, setTextLang] = useState<TextLang>('uz')
  const schema = useMemo(() => buildSchema(c.errors), [c])
  const form = useForm<FormValues, unknown, FormOutput>({
    // Matnli kirish turlari soddalashtirilgan, chiqish turi sxemadan olinadi
    resolver: zodResolver(schema) as never,
    defaultValues: toForm(product),
  })
  const { register, watch, formState } = form
  const variants = useFieldArray({ control: form.control, name: 'variants', keyName: 'key' })
  const errors = formState.errors
  const hasCustom = watch('hasCustom')

  const save = useMutation({
    mutationFn: (values: FormOutput) => saveAdminProduct(product?.id, values),
    onSuccess: (saved) => {
      qc.setQueryData(['admin', 'products', saved.id], saved)
      form.reset(toForm(saved))
      qc.invalidateQueries({ predicate: (q) => q.queryKey[2] !== saved.id }) // sayt katalogi va ro'yxatlar
      if (!product) navigate(`/admin/products/${saved.id}/edit`, { replace: true, state: { saved: true } })
    },
  })
  const submit = form.handleSubmit(
    (values) => save.mutate(values),
    () => {
      save.reset()
      setTextLang('uz') // majburiy matnlar o'zbekcha bo'limda
    },
  )
  const justCreated = (location.state as { saved?: boolean } | null)?.saved
  const showSaved = !formState.isDirty && (save.isSuccess || (justCreated && !save.isError))

  /** Pul va miqdor maydoni: chiqishda "169000" -> "169 000" */
  const numeric = (name: 'custom.unitPrice' | 'custom.min' | 'custom.max' | `variants.${number}.${'price' | 'durationMonths' | 'quantity'}`) => ({
    ...register(name, {
      onBlur: (e) => {
        const raw = digits(e.target.value)
        if (/^\d+$/.test(raw)) form.setValue(name, group(Number(raw)))
      },
    }),
    inputMode: 'numeric' as const,
    autoComplete: 'off',
  })
  const fallback = (value: string) => (textLang === 'uz' ? undefined : value)

  const langTabs = (
    <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label={c.textLang}>
      {TEXT_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={textLang === l}
          onClick={() => setTextLang(l)}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
            textLang === l ? 'bg-surface text-slate-900 shadow-card' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          {t.languages[l].label}
        </button>
      ))}
    </div>
  )

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{product ? localText(product.name, lang) : c.createTitle}</h1>
        {product?.isActive && (
          <Link to={`/products/${product.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
            {c.view}
          </Link>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <div className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold">{c.texts}</h2>
              {langTabs}
            </div>
            <Field label={c.name} error={errors.name?.[textLang]?.message}>
              <input key={textLang} className="input" placeholder={fallback(watch('name.uz'))} {...register(`name.${textLang}`)} />
            </Field>
            <Field label={c.short} error={errors.shortDescription?.[textLang]?.message}>
              <input
                key={textLang}
                className="input"
                placeholder={fallback(watch('shortDescription.uz'))}
                {...register(`shortDescription.${textLang}`)}
              />
            </Field>
            <Field label={c.description} error={errors.description?.[textLang]?.message}>
              <textarea
                key={textLang}
                rows={5}
                className="input"
                placeholder={fallback(watch('description.uz'))}
                {...register(`description.${textLang}`)}
              />
            </Field>
            <p className="text-xs text-slate-500">{c.langHint}</p>
          </div>

          <div className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold">{c.options}</h2>
              {langTabs}
            </div>
            <p className="text-xs text-slate-500">{c.optionsHint}</p>
            <ul className="divide-y divide-slate-100">
              {variants.fields.map((v, i) => {
                const err = errors.variants?.[i]
                const active = watch(`variants.${i}.isActive`)
                return (
                  <li key={v.key} className="grid grid-cols-2 gap-3 py-4 first:pt-0 sm:grid-cols-[minmax(0,1fr)_130px_80px_100px]">
                    <Field label={c.optionName} error={err?.name?.[textLang]?.message} className={`col-span-2 sm:col-span-1 ${active ? '' : 'opacity-60'}`}>
                      <input
                        key={textLang}
                        className="input"
                        placeholder={fallback(watch(`variants.${i}.name.uz`))}
                        {...register(`variants.${i}.name.${textLang}`)}
                      />
                    </Field>
                    <Field label={c.price} error={err?.price?.message} className="col-span-2 sm:col-span-1">
                      <input className="input font-bold tabular-nums" {...numeric(`variants.${i}.price`)} />
                    </Field>
                    <Field label={c.months} error={err?.durationMonths?.message}>
                      <input className="input tabular-nums" {...numeric(`variants.${i}.durationMonths`)} />
                    </Field>
                    <Field label={c.quantity} error={err?.quantity?.message}>
                      <input className="input tabular-nums" {...numeric(`variants.${i}.quantity`)} />
                    </Field>
                    <div className="col-span-full flex items-center justify-between">
                      <Check label={c.active} {...register(`variants.${i}.isActive`)} />
                      {!v.id && (
                        <button type="button" className="text-sm font-semibold text-red-700 hover:underline" onClick={() => variants.remove(i)}>
                          {c.removeOption}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <button type="button" className="btn-secondary w-full" onClick={() => variants.append(newVariant())}>
              {c.addOption}
            </button>
          </div>

          <div className="card space-y-4 p-5">
            <h2 className="font-extrabold">{c.customTitle}</h2>
            <Check label={c.customToggle} {...register('hasCustom')} />
            {hasCustom && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={c.unitPrice} error={errors.custom?.unitPrice?.message}>
                  <input className="input font-bold tabular-nums" {...numeric('custom.unitPrice')} />
                </Field>
                <Field label={c.min} error={errors.custom?.min?.message}>
                  <input className="input tabular-nums" {...numeric('custom.min')} />
                </Field>
                <Field label={c.max} error={errors.custom?.max?.message}>
                  <input className="input tabular-nums" {...numeric('custom.max')} />
                </Field>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="card space-y-4 p-5">
            <h2 className="font-extrabold">{c.settings}</h2>
            <Field label={c.category} error={errors.categoryId?.message}>
              <select className="input" {...register('categoryId')}>
                <option value="">{c.choose}</option>
                {categories.map((x) => (
                  <option key={x.id} value={x.id}>
                    {localText(x.name, lang)}
                  </option>
                ))}
              </select>
            </Field>
            <Check label={c.isActive} {...register('isActive')} />
            <Check label={c.isFeatured} {...register('isFeatured')} />
            <div role="group" aria-label={c.ask} className="space-y-2.5 border-t border-slate-100 pt-4">
              <p className="text-sm font-semibold">{c.ask}</p>
              {FIELD_KEYS.map((k) => (
                <Check key={k} label={c.askFields[k]} value={k} {...register('requiredFields')} />
              ))}
            </div>
            <Field label={c.image} error={errors.imageUrl?.message} hint={c.imageHint}>
              <input className="input" type="url" placeholder="https://" {...register('imageUrl')} />
            </Field>
          </div>

          <div className="space-y-3">
            {Object.keys(errors).length > 0 && (
              <Alert type="error">{(errors.options as { message?: string } | undefined)?.message ?? c.errors.check}</Alert>
            )}
            {save.isError && <Alert type="error">{adminError(save.error)}</Alert>}
            {showSaved && <Alert type="success">{c.saved}</Alert>}
            <button className="btn-primary w-full py-3.5" disabled={save.isPending || (!!product && !formState.isDirty)}>
              {save.isPending ? c.saving : c.save}
            </button>
          </div>
        </aside>
      </div>
    </form>
  )
}

type InputElement = ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>

function Field({ label, error, hint, className = '', children }: { label: string; error?: string; hint?: string; className?: string; children: InputElement }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={`space-y-1.5 text-sm ${error ? '[&_.input]:border-red-400' : ''} ${className}`}>
      <label htmlFor={id} className="block truncate font-semibold">
        {label}
      </label>
      {cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={`text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

function Check({ label, ...input }: { label: string } & React.ComponentProps<'input'>) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
      <input type="checkbox" className="h-5 w-5 shrink-0 cursor-pointer accent-brand-500" {...input} />
      <span>{label}</span>
    </label>
  )
}
