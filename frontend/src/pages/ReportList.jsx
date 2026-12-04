import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES, STATUSES, fmtDate, overdueText } from '../constants'
import StatusBadge from '../components/StatusBadge'

const DEFAULT_FILTERS = { search: '', status: '', category: '', assignee: '', from: '', to: '', overdue: false, sort: 'newest' }

export default function ReportList() {
  const { isAdmin, isMaintenance } = useAuth()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [f, setF] = useState(DEFAULT_FILTERS)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    api.get('/reports')
      .then((res) => setReports(res.data))
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false))
  }, [])

  const counts = useMemo(() => {
    const c = { Pending: 0, Ongoing: 0, Resolved: 0, Overdue: 0 }
    reports.forEach((r) => { c[r.status]++; if (r.is_overdue) c.Overdue++ })
    return c
  }, [reports])

  const assignees = useMemo(() => {
    const map = new Map()
    reports.forEach((r) => r.assigned_to && map.set(r.assigned_to, r.assigned_name))
    return [...map].map(([id, name]) => ({ id, name }))
  }, [reports])

  const filtered = useMemo(() => {
    const q = f.search.toLowerCase()
    const from = f.from ? new Date(`${f.from}T00:00:00`) : null
    const to = f.to ? new Date(`${f.to}T23:59:59`) : null

    const list = reports.filter((r) => {
      const created = new Date(r.created_at)
      return (
        (!f.status || r.status === f.status) &&
        (!f.category || r.category === f.category) &&
        (!f.assignee || (f.assignee === 'none' ? !r.assigned_to : String(r.assigned_to) === f.assignee)) &&
        (!f.overdue || r.is_overdue) &&
        (!from || created >= from) &&
        (!to || created <= to) &&
        (!q || [r.title, r.location, r.description, r.reporter_name, r.assigned_name].some((x) => x?.toLowerCase().includes(q)))
      )
    })

    const bySort = {
      newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
      target: (a, b) => (a.target_date || '9999').localeCompare(b.target_date || '9999'),
      overdue: (a, b) => b.days_overdue - a.days_overdue,
    }
    return list.sort(bySort[f.sort])
  }, [reports, f])

  const filtersActive = JSON.stringify(f) !== JSON.stringify(DEFAULT_FILTERS)
  const showReporter = isAdmin || isMaintenance
  const title = isAdmin ? 'All damage reports' : isMaintenance ? 'Reports assigned to me' : 'My reports'

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
        {!isMaintenance && <Link to="/reports/new" className="btn"><Plus size={16} /> New report</Link>}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[['Total', reports.length, ''], ['Pending', counts.Pending, ''], ['Ongoing', counts.Ongoing, ''],
          ['Resolved', counts.Resolved, ''], ['Overdue', counts.Overdue, 'text-brand']].map(([label, n, color]) => (
          <div key={label} className="rounded-lg bg-white p-4 shadow">
            <p className={`text-xs uppercase tracking-wide ${color || 'text-gray-500'}`}>{label}</p>
            <p className={`text-3xl font-semibold ${color || 'text-gray-900'}`}>{n}</p>
          </div>
        ))}
      </div>

      <div className="card mb-4 space-y-3 p-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input value={f.search} onChange={set('search')} placeholder="Search title, location, reporter, assigned person…" className="field pl-9" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select value={f.status} onChange={set('status')} className="field">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={f.category} onChange={set('category')} className="field">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          {isAdmin && (
            <select value={f.assignee} onChange={set('assignee')} className="field">
              <option value="">Assigned: anyone</option>
              <option value="none">Unassigned</option>
              {assignees.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <select value={f.sort} onChange={set('sort')} className="field">
            <option value="newest">Sort: newest first</option>
            <option value="oldest">Sort: oldest first</option>
            <option value="target">Sort: target date</option>
            <option value="overdue">Sort: most overdue</option>
          </select>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label">Reported from</label>
            <input type="date" value={f.from} onChange={set('from')} className="field" />
          </div>
          <div>
            <label className="label">Reported to</label>
            <input type="date" value={f.to} onChange={set('to')} className="field" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm text-gray-700">
            <input type="checkbox" checked={f.overdue} onChange={(e) => setF({ ...f, overdue: e.target.checked })} className="h-4 w-4 accent-brand" />
            Overdue only
          </label>
          {filtersActive && (
            <button onClick={() => setF(DEFAULT_FILTERS)} className="pb-2 text-sm text-brand hover:underline">Clear filters</button>
          )}
          <span className="ml-auto pb-2 text-xs text-gray-500">Showing {filtered.length} of {reports.length}</span>
        </div>
      </div>

      {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="py-10 text-center text-gray-500">Loading reports…</p>
      ) : filtered.length === 0 ? (
        <p className="card py-12 text-center text-gray-500">No reports found.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-brand bg-brand-soft text-xs uppercase text-brand-dark">
              <tr>
                <th className="px-4 py-3">#</th><th className="px-4 py-3">Issue</th><th className="px-4 py-3">Reported</th>
                {showReporter && <th className="px-4 py-3">Reported by</th>}
                {!isMaintenance && <th className="px-4 py-3">Assigned to</th>}
                <th className="px-4 py-3">Target date</th><th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((r, i) => (
                <tr key={r.id} className="hover:bg-brand-soft/50">
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link to={`/reports/${r.id}`} className="font-medium text-brand hover:underline">{r.title}</Link>
                    <p className="text-xs text-gray-500">{r.location} · {r.category}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.created_at)}</td>
                  {showReporter && <td className="px-4 py-3">{r.reporter_name}</td>}
                  {!isMaintenance && (
                    <td className="px-4 py-3">{r.assigned_name || <span className="text-gray-400">Unassigned</span>}</td>
                  )}
                  <td className="whitespace-nowrap px-4 py-3">
                    {fmtDate(r.target_date)}
                    {r.is_overdue && <p className="text-xs font-medium text-brand">{overdueText(r)}</p>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}