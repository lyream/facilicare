import { useEffect, useState } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import api, { errMsg } from '../api'

export default function MaintenanceStaff() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const load = () =>
    api.get('/users/maintenance')
      .then((res) => setStaff(res.data))
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const add = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api.post('/users/maintenance', form)
      setForm({ full_name: '', email: '', password: '' })
      await load()
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (s) => {
    if (!window.confirm(`Remove ${s.full_name}? Their reports will become unassigned.`)) return
    try {
      await api.delete(`/users/maintenance/${s.id}`)
      await load()
    } catch (err) {
      setError(errMsg(err))
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-4 text-2xl font-semibold text-gray-900">Maintenance staff</h1>
      {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

      <div className="mb-5">
        <div className="section-bar rounded-t-lg">Add maintenance staff</div>
        <form onSubmit={add} className="card rounded-t-none p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">Full name</label>
              <input required value={form.full_name} onChange={set('full_name')} placeholder="e.g. Mr. Cruz" className="field" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" required value={form.email} onChange={set('email')} placeholder="name@school.edu" className="field" />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="Min. 6 characters" className="field" />
            </div>
          </div>
          <button disabled={busy} className="btn-deep mt-3"><UserPlus size={14} /> {busy ? 'Adding…' : 'Add staff'}</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="section-bar">Current maintenance team ({staff.length})</h2>
        {loading ? (
          <p className="py-8 text-center text-gray-500">Loading…</p>
        ) : staff.length === 0 ? (
          <p className="py-8 text-center text-gray-500">No maintenance staff yet. Add the first one above.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-brand bg-brand-soft text-xs uppercase text-brand-dark">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Open reports</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">{s.full_name}</td>
                  <td className="px-4 py-3 text-gray-600">{s.email}</td>
                  <td className="px-4 py-3">{s.open_reports}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => remove(s)} className="btn-outline text-brand ring-brand/40 hover:bg-brand-soft"><Trash2 size={14} /> Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}