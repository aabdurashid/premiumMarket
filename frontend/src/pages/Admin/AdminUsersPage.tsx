import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listUsers, setUserBlocked, setUserRole } from '../../services/admin-users.service'
import { errorMessage } from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import Alert from '../../components/common/Alert'
import Spinner from '../../components/common/Spinner'
import UserAvatar from '../../components/common/UserAvatar'
import { displayName, type AdminUser, type UserRole } from '../../types/user'
import { useI18n } from '../../hooks/useI18n'
import { formatDate } from '../../utils/format'

const LIMIT = 20

export default function AdminUsersPage() {
  const { t } = useI18n()
  const { user: me } = useAuth()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [page, setPage] = useState(1)
  const [actionError, setActionError] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['admin', 'users', { search: appliedSearch, role, page }],
    queryFn: () => listUsers({ search: appliedSearch || undefined, role: role || undefined, page, limit: LIMIT }),
    placeholderData: keepPreviousData,
  })

  const callbacks = {
    onSuccess: () => {
      setActionError(null)
      qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (err: unknown) => setActionError(errorMessage(err)),
  }
  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => setUserRole(id, role),
    ...callbacks,
  })
  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked }: { id: string; isBlocked: boolean }) => setUserBlocked(id, isBlocked),
    ...callbacks,
  })

  const toggleRole = (u: AdminUser) => {
    const next: UserRole = u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN'
    const text = next === 'ADMIN' ? t.admin.confirmMakeAdmin(displayName(u)) : t.admin.confirmRemoveAdmin(displayName(u))
    if (window.confirm(text)) roleMutation.mutate({ id: u.id, role: next })
  }

  const toggleBlock = (u: AdminUser) => {
    const text = u.isBlocked ? t.admin.confirmUnblock(displayName(u)) : t.admin.confirmBlock(displayName(u))
    if (window.confirm(text)) blockMutation.mutate({ id: u.id, isBlocked: !u.isBlocked })
  }

  const users = query.data?.data ?? []
  const meta = query.data?.meta

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t.admin.title}</h1>
          {meta && <p className="text-sm text-slate-500">{t.admin.total(meta.total)}</p>}
        </div>

        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            setAppliedSearch(search.trim())
          }}
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.searchPlaceholder}
            className="w-64 rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm"
          />
          <select
            value={role}
            onChange={(e) => {
              setPage(1)
              setRole(e.target.value as UserRole | '')
            }}
            className="rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm"
          >
            <option value="">{t.admin.allRoles}</option>
            <option value="CUSTOMER">{t.admin.customers}</option>
            <option value="ADMIN">{t.admin.admins}</option>
          </select>
          <button className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            {t.common.search}
          </button>
        </form>
      </div>

      {actionError && <Alert type="error">{actionError}</Alert>}
      {query.isError && <Alert type="error">{errorMessage(query.error)}</Alert>}

      {query.isLoading ? (
        <Spinner />
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-surface py-12 text-center text-slate-500">
          {t.admin.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.colUser}</th>
                <th className="px-4 py-3 font-medium">Telegram ID</th>
                <th className="px-4 py-3 font-medium">{t.admin.colRole}</th>
                <th className="px-4 py-3 font-medium">{t.admin.colStatus}</th>
                <th className="px-4 py-3 font-medium">{t.admin.colRegistered}</th>
                <th className="px-4 py-3 text-right font-medium">{t.admin.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isMe = u.id === me?.id
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={u} />
                        <div>
                          <div className="font-medium">
                            {displayName(u)} {isMe && <span className="text-xs text-slate-400">({t.common.you})</span>}
                          </div>
                          {u.username && <div className="text-xs text-slate-500">@{u.username}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{u.telegramId}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === 'ADMIN' ? t.admin.roleAdmin : t.admin.roleCustomer}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.isBlocked ? (
                        <span className="text-red-600">{t.admin.blocked}</span>
                      ) : (
                        <span className="text-green-600">{t.admin.active}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt, false)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          disabled={isMe || roleMutation.isPending}
                          onClick={() => toggleRole(u)}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 disabled:opacity-40"
                        >
                          {u.role === 'ADMIN' ? t.admin.removeAdmin : t.admin.makeAdmin}
                        </button>
                        <button
                          disabled={isMe || blockMutation.isPending}
                          onClick={() => toggleBlock(u)}
                          className={`rounded-md border px-2.5 py-1 text-xs disabled:opacity-40 ${
                            u.isBlocked
                              ? 'border-green-300 text-green-700 hover:bg-green-50'
                              : 'border-red-300 text-red-700 hover:bg-red-50'
                          }`}
                        >
                          {u.isBlocked ? t.admin.unblock : t.admin.block}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
          >
            ← {t.common.prev}
          </button>
          <span>
            {meta.page} / {meta.pages}
          </span>
          <button
            disabled={page >= meta.pages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40"
          >
            {t.common.next} →
          </button>
        </div>
      )}
    </section>
  )
}
