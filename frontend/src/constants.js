export const CATEGORIES = [
  'Furniture (chairs, desks, tables)',
  'Electrical (lights, outlets, fans)',
  'Plumbing (faucets, pipes, toilets)',
  'Electronics / Equipment (projector, PC)',
  'Building / Structure (walls, doors, windows)',
  'Sanitation / Restroom',
  'Other',
]
export const STATUSES = ['Pending', 'Ongoing', 'Resolved']

export const STATUS_STYLES = {
  Pending: 'bg-red-200 text-red-800 ring-red-300',
  Ongoing: 'bg-yellow-200 text-yellow-800 ring-yellow-300',
  Resolved: 'bg-green-200 text-green-800 ring-green-300',
}

export const fmtDate = (d) => {
  if (!d) return '—'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00`) : new Date(d)
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'

export const overdueText = (r) => `Overdue ${r.days_overdue} day${r.days_overdue === 1 ? '' : 's'}`

export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} hr ago`
  const days = Math.floor(h / 24)
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  return fmtDate(d)
}