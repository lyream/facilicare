import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Upload } from 'lucide-react'
import api, { errMsg, photoUrl } from '../api'
import { CATEGORIES } from '../constants'

export default function ReportForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', category: CATEGORIES[0], location: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  useEffect(() => {
    if (!editing) return
    api.get(`/reports/${id}`)
      .then(({ data }) => {
        setForm({ title: data.title, description: data.description, category: data.category, location: data.location })
        setPreview(photoUrl(data.photo))
      })
      .catch((err) => setError(errMsg(err)))
  }, [id, editing])

  const onFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const data = new FormData()
      Object.entries(form).forEach(([k, v]) => data.append(k, v))
      if (file) data.append('photo', file)
      const res = editing ? await api.put(`/reports/${id}`, data) : await api.post('/reports', data)
      navigate(`/reports/${res.data.id}`)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="section-bar rounded-t-lg">{editing ? 'Edit report' : 'Report damaged facility'}</div>
      <div className="card rounded-t-none p-6">
        {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Title</label>
              <input required value={form.title} onChange={set('title')} placeholder="e.g. Broken chair" className="field" />
            </div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={set('category')} className="field">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Location</label>
            <input required value={form.location} onChange={set('location')} placeholder="e.g. Room 204, 2nd floor" className="field" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea required rows={4} value={form.description} onChange={set('description')}
              placeholder="Describe the damage and how it affects use of the facility…" className="field" />
          </div>
          <div>
            <label className="label">Photo (optional, max 5 MB)</label>
            <div className="flex items-center gap-3">
              <div className="field flex-1 truncate text-gray-500">{file ? file.name : 'No file chosen'}</div>
              <label className="btn cursor-pointer">
                <Upload size={14} /> Upload
                <input type="file" accept="image/*" onChange={onFile} className="hidden" />
              </label>
            </div>
            {preview && <img src={preview} alt="Preview" className="mt-3 max-h-64 rounded-md border" />}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-outline px-4 py-2">Cancel</button>
            <button disabled={busy} className="btn-deep">{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}