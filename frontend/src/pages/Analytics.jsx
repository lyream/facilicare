import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Printer } from 'lucide-react'
import api, { errMsg } from '../api'
import { fmtDate } from '../constants'
import StatusBadge from '../components/StatusBadge'

export default function Analytics() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })

  const load = () => {
    api.get('/reports/stats/summary', { params: { from: range.from || undefined, to: range.to || undefined } })
      .then((res) => { setData(res.data); setError('') })
      .catch((err) => setError(errMsg(err)))
  }
  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  const exportCsv = () => {
    const rows = [['ID', 'Title', 'Category', 'Location', 'Status', 'Reported by', 'Date reported', 'Days open']]
    data.unresolved.forEach((r) =>
      rows.push([r.id, r.title, r.category, r.location, r.status, r.reporter_name, fmtDate(r.created_at), r.days_open]))
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `unresolved-reports-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  if (error) return <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>
  if (!data) return <p className="py-10 text-center text-gray-500">Loading…</p>

  const count = (s) => data.byStatus.find((x) => x.status === s)?.total || 0
  const total = data.byStatus.reduce((n, x) => n + x.total, 0)
  const th = 'px-4 py-2 text-xs uppercase'
  const thead = 'border-b-2 border-brand bg-brand-soft text-left text-brand-dark'

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Facility damage report</h1>
        <div className="flex gap-2 print:hidden">
          <button onClick={exportCsv} className="btn-outline px-3 py-2"><Download size={14} /> Export unresolved (CSV)</button>
          <button onClick={() => window.print()} className="btn"><Printer size={14} /> Print</button>
        </div>
      </div>

      <div className="card mb-5 flex flex-wrap items-end gap-3 p-4 print:hidden">
        <div>
          <label className="label">From</label>
          <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className="field" />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} className="field" />
        </div>
        <button onClick={load} className="btn-deep">Generate</button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Total reports', total], ['Pending', count('Pending')], ['Ongoing', count('Ongoing')], ['Resolved', count('Resolved')]].map(([l, n]) => (
          <div key={l} className="rounded-lg bg-white p-4 shadow">
            <p className="text-xs uppercase tracking-wide text-gray-500">{l}</p>
            <p className="text-3xl font-semibold text-gray-900">{n}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 grid gap-5 md:grid-cols-2">
        {[['By category', 'category', data.byCategory], ['Most affected locations', 'location', data.byLocation]].map(([title, key, rows]) => (
          <div key={key} className="card overflow-hidden">
            <h2 className="section-bar">{title}</h2>
            <table className="w-full text-sm">
              <thead className={thead}><tr><th className={th}>{key}</th><th className={th}>Total</th><th className={th}>Unresolved</th></tr></thead>
              <tbody className="divide-y divide-gray-200">
                {rows.length === 0 && <tr><td colSpan={3} className="px-4 py-4 text-center text-gray-500">No data</td></tr>}
                {rows.map((r) => (
                  <tr key={r[key]}><td className="px-4 py-2">{r[key]}</td><td className="px-4 py-2">{r.total}</td>
                    <td className="px-4 py-2 font-medium text-brand">{r.unresolved}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="section-bar">Unresolved maintenance concerns ({data.unresolved.length})</h2>
        <table className="w-full text-sm">
          <thead className={thead}>
            <tr><th className={th}>#</th><th className={th}>Issue</th><th className={th}>Location</th><th className={th}>Reported</th><th className={th}>Days open</th><th className={th}>Status</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.unresolved.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-500">Nothing unresolved</td></tr>}
            {data.unresolved.map((r, i) => (
              <tr key={r.id}>
                <td className="px-4 py-2 text-gray-500">{i + 1}</td>
                <td className="px-4 py-2"><Link to={`/reports/${r.id}`} className="text-brand hover:underline">{r.title}</Link></td>
                <td className="px-4 py-2">{r.location}</td>
                <td className="whitespace-nowrap px-4 py-2">{fmtDate(r.created_at)}</td>
                <td className={`px-4 py-2 ${r.days_open > 7 ? 'font-semibold text-brand' : ''}`}>{r.days_open}</td>
                <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}