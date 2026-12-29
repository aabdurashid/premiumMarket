import type { OrderStatus } from '../types/order'

/** Holat ranglari. Matnlar lug'atda: t.status[...] */
export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  NEW: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  AWAITING_PAYMENT: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  PROCESSING: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  COMPLETED: 'bg-green-50 text-green-700 ring-1 ring-green-200',
  REJECTED: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
}

export const ORDER_STATUS_LIST = Object.keys(ORDER_STATUS_STYLE) as OrderStatus[]
