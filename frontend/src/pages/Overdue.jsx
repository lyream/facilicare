import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { fmtDate } from '../constants'
import StatusBadge from '../components/StatusBadge'

export default function Overdue() {
  const { isAdmin } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/reports/overdue')
      .then((res) => setRows(res.data))
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-gray-900">Overdue reports</h1>
        <span className="rounded-full bg-red-200 px-3 py-1 text-xs font-medium text-red-800">{rows.length} overdue</span>
      </div>

      {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

      <div className="card overflow-x-auto">
        <h2 className="section-bar">Past the target completion date and not yet resolved</h2>
        {loading ? (
          <p className="py-10 text-center text-gray-500">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-gray-500">No overdue reports.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-brand bg-brand-soft text-xs uppercase text-brand-dark">
              <tr>
                <th className="px-4 py-3">#</th><th className="px-4 py-3">Issue</th>
                <th className="px-4 py-3">Reported by</th>
                {isAdmin && <th className="px-4 py-3">Assigned to</th>}
                <th className="px-4 py-3">Target date</th><th className="px-4 py-3">Days overdue</th><th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.map((r, i) => (
                <tr key={r.id} className="hover:bg-brand-soft/50">
                  <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link to={`/reports/${r.id}`} className="font-medium text-brand hover:underline">{r.title}</Link>
                    <p className="text-xs text-gray-500">{r.location}</p>
                  </td>
                  <td className="px-4 py-3">{r.reporter_name}</td>
                  {isAdmin && <td className="px-4 py-3">{r.assigned_name || <span className="text-gray-400">Unassigned</span>}</td>}
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.target_date)}</td>
                  <td className="px-4 py-3 font-semibold text-brand">{r.days_overdue}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-500">Oldest target date first.{!isAdmin && ' Only reports assigned to you are shown.'}</p>
    </div>
  )
}