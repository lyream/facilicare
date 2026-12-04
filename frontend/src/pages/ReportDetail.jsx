import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Lock, MapPin, Pencil, RotateCcw, Trash2, Upload } from 'lucide-react'
import api, { errMsg, photoUrl } from '../api'
import { useAuth } from '../context/AuthContext'
import { STATUSES, STATUS_STYLES, fmtDate, fmtDateTime, overdueText } from '../constants'
import StatusBadge from '../components/StatusBadge'

export default function ReportDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin, isMaintenance } = useAuth()
  const canWork = isAdmin || isMaintenance 

  const [report, setReport] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [status, setStatus] = useState('Pending')
  const [remarks, setRemarks] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [staff, setStaff] = useState([])
  const [notes, setNotes] = useState([])
  const [newNote, setNewNote] = useState('')
  const [reopening, setReopening] = useState(false)
  const [reason, setReason] = useState('')

  const sync = (r) => {
    setReport(r)
    setStatus(r.status)
    setRemarks(r.admin_remarks || '')
    setAssignedTo(r.assigned_to ? String(r.assigned_to) : '')
    setTargetDate(r.target_date || '')
  }
  const flash = (text, ok = true) => {
    setNotice({ text, ok })
    setTimeout(() => setNotice(null), 3000)
  }
  const loadNotes = () => api.get(`/reports/${id}/notes`).then((res) => setNotes(res.data)).catch(() => {})

  useEffect(() => {
    api.get(`/reports/${id}`).then((res) => sync(res.data)).catch((err) => setLoadError(errMsg(err)))
    if (canWork) api.get(`/reports/${id}/notes`).then((res) => setNotes(res.data)).catch(() => {})
    if (isAdmin) api.get('/users/maintenance').then((res) => setStaff(res.data)).catch(() => {})
  }, [id, canWork, isAdmin])

  if (loadError) return <p className="rounded bg-red-50 p-3 text-red-700">{loadError}</p>
  if (!report) return <p className="py-10 text-center text-gray-500">Loading…</p>

  const canModify = isAdmin || (report.user_id === user.id && report.status === 'Pending')
  const resolved = report.status === 'Resolved'

  const run = async (fn, okText) => {
    try {
      await fn()
      if (okText) flash(okText)
    } catch (err) {
      flash(errMsg(err), false)
    }
  }

  const saveManage = () =>
    run(async () => {
      const { data } = await api.patch(`/reports/${id}/manage`, { assigned_to: assignedTo || null, target_date: targetDate })
      sync(data)
    }, 'Assignment and target date saved.')

  const saveStatus = () =>
    run(async () => {
      const { data } = await api.patch(`/reports/${id}/status`, { status, admin_remarks: remarks })
      sync(data)
    }, 'Status updated.')

  const uploadAfter = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    run(async () => {
      const fd = new FormData()
      fd.append('after_photo', file)
      const { data } = await api.post(`/reports/${id}/after-photo`, fd)
      sync(data)
    }, 'After photo uploaded.')
  }

  const addNote = (e) => {
    e.preventDefault()
    if (!newNote.trim()) return
    run(async () => {
      const { data } = await api.post(`/reports/${id}/notes`, { note: newNote })
      setNotes([data, ...notes])
      setNewNote('')
    })
  }

  const reopen = () =>
    run(async () => {
      const { data } = await api.post(`/reports/${id}/reopen`, { reason })
      sync(data)
      setReopening(false)
      setReason('')
      await loadNotes()
    }, 'Report reopened.')

  const remove = async () => {
    if (!window.confirm('Delete this report? This cannot be undone.')) return
    run(async () => {
      await api.delete(`/reports/${id}`)
      navigate('/reports')
    })
  }

  const showPhotos = report.photo || report.after_photo || canWork

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/reports" className="mb-3 inline-flex items-center gap-1 text-sm text-brand hover:underline">
        <ArrowLeft size={14} /> Back to reports
      </Link>

      {notice && (
        <p className={`mb-3 rounded p-2 text-sm ${notice.ok ? 'bg-green-100 text-green-800' : 'bg-red-50 text-red-700'}`}>{notice.text}</p>
      )}

      <div className="section-bar flex items-center justify-between rounded-t-lg">
        <span>Report details</span>
        <span className="flex items-center gap-2">
          {report.reopened_count > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-brand-dark">
              <RotateCcw size={12} /> Reopened {report.reopened_count}×
            </span>
          )}
          <StatusBadge status={report.status} />
        </span>
      </div>
      <div className="card rounded-t-none p-6">
        <h1 className="text-2xl font-semibold">{report.title}</h1>
        <p className="mt-2 flex items-center gap-1 text-sm text-gray-600"><MapPin size={14} /> {report.location}</p>
        <p className="mt-1 text-sm text-gray-500">{report.category}</p>

        {showPhotos && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-brand-dark">Before</p>
              {report.photo ? (
                <img src={photoUrl(report.photo)} alt="Before repair" className="h-48 w-full rounded-md border object-cover" />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-md bg-gray-100 text-sm text-gray-400">No photo</div>
              )}
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-brand-dark">After</p>
              {report.after_photo ? (
                <img src={photoUrl(report.after_photo)} alt="After repair" className="h-48 w-full rounded-md border object-cover" />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-md border border-dashed border-gray-300 text-sm text-gray-400">
                  {canWork ? 'No after photo yet' : 'Not available yet'}
                </div>
              )}
              {canWork && (
                <label className="btn-outline mt-2 cursor-pointer">
                  <Upload size={14} /> {report.after_photo ? 'Replace after photo' : 'Upload after photo'}
                  <input type="file" accept="image/*" onChange={uploadAfter} className="hidden" />
                </label>
              )}
            </div>
          </div>
        )}

        <h2 className="mt-5 text-sm font-medium uppercase tracking-wide text-brand-dark">Description</h2>
        <p className="mt-1 whitespace-pre-wrap">{report.description}</p>

        <dl className="mt-5 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-gray-500">Reported by</dt><dd>{report.reporter_name} ({report.reporter_role})</dd></div>
          <div><dt className="text-gray-500">Date reported</dt><dd>{fmtDate(report.created_at)}</dd></div>
          <div>
            <dt className="text-gray-500">Assigned to</dt>
            <dd className={report.assigned_name ? 'font-medium' : 'text-gray-400'}>{report.assigned_name || 'Unassigned'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Target date</dt>
            <dd>
              {fmtDate(report.target_date)}
              {report.is_overdue && (
                <span className="ml-2 rounded-full bg-red-200 px-2 py-0.5 text-xs font-medium text-red-800">{overdueText(report)}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">{resolved ? 'Resolved on' : 'Last updated'}</dt>
            <dd>{fmtDate(resolved ? report.resolved_at : report.updated_at)}</dd>
          </div>
        </dl>

        {report.admin_remarks && (
          <div className="mt-4 rounded-md bg-brand-soft p-3 text-sm">
            <p className="font-medium text-brand-dark">Maintenance remarks</p>
            <p className="whitespace-pre-wrap">{report.admin_remarks}</p>
          </div>
        )}

        {canModify && (
          <div className="mt-5 flex gap-2 border-t pt-4">
            <Link to={`/reports/${id}/edit`} className="btn-outline"><Pencil size={14} /> Edit</Link>
            <button onClick={remove} className="btn-outline text-brand ring-brand/40 hover:bg-brand-soft">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        )}
      </div>

      {canWork && (
        <div className="mt-5">
          <div className="flex items-center justify-between rounded-t-lg bg-brand-deep px-4 py-2 text-sm font-medium text-white">
            <span className="flex items-center gap-1.5"><Lock size={14} /> Internal notes</span>
            <span className="text-xs font-normal opacity-80">Admin and maintenance only</span>
          </div>
          <div className="card rounded-t-none p-4">
            <form onSubmit={addNote} className="flex gap-2">
              <input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Add an internal note…" className="field" />
              <button className="btn shrink-0">Add note</button>
            </form>
            {notes.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No internal notes yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-200 text-sm">
                {notes.map((n) => (
                  <li key={n.id} className="py-2">
                    <p className="whitespace-pre-wrap">{n.note}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{n.author_name} · {fmtDateTime(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {canWork && (
        <div className="mt-5">
          <div className="section-bar rounded-t-lg">{isAdmin ? 'Manage report' : 'Update repair status'}</div>
          <div className="card rounded-t-none p-6">
            {isAdmin && (
              <div className="mb-5 border-b border-gray-200 pb-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Assign to</label>
                    <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="field">
                      <option value="">Unassigned</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.open_reports} open)</option>)}
                    </select>
                    {staff.length === 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        No maintenance staff yet. <Link to="/staff" className="text-brand hover:underline">Add some here.</Link>
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="label">Target completion date</label>
                    <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="field" />
                  </div>
                </div>
                <button onClick={saveManage} className="btn-deep mt-3">Save assignment</button>
              </div>
            )}

            {resolved ? (
              <div>
                <p className="text-sm text-gray-700">This report is resolved{report.resolved_at ? ` (${fmtDate(report.resolved_at)})` : ''}.</p>
                {isAdmin && !reopening && (
                  <button onClick={() => setReopening(true)} className="btn-outline mt-3 text-brand ring-brand/40 hover:bg-brand-soft">
                    <RotateCcw size={14} /> Reopen report
                  </button>
                )}
                {isAdmin && reopening && (
                  <div className="mt-3">
                    <label className="label">Why is it being reopened?</label>
                    <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. The chair broke again after the repair" className="field" />
                    <div className="mt-2 flex gap-2">
                      <button onClick={reopen} className="btn-deep">Confirm reopen</button>
                      <button onClick={() => { setReopening(false); setReason('') }} className="btn-outline px-4 py-2">Cancel</button>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">The report goes back to Pending with a new 7-day target date, and the reporter is notified.</p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button key={s} onClick={() => setStatus(s)}
                      className={`rounded-md px-4 py-1.5 text-sm ring-1 ${status === s ? STATUS_STYLES[s] : 'bg-white text-gray-700 ring-gray-300 hover:bg-gray-50'}`}>
                      {s}
                    </button>
                  ))}
                </div>
                <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Remarks visible to the reporter (e.g. parts ordered, scheduled for Monday…)" className="field mt-3" />
                {status === 'Resolved' && !report.after_photo && (
                  <p className="mt-2 text-xs text-gray-500">Tip: upload an after photo above to show the finished repair.</p>
                )}
                <button onClick={saveStatus} className="btn-deep mt-3">Save status</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}