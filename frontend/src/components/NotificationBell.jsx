import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import api from '../api'
import { timeAgo } from '../constants'

export default function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [data, setData] = useState({ items: [], unread: 0 })
  const box = useRef(null)

  const load = useCallback(() => {
    api.get('/notifications').then((res) => setData(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const toggle = () => { if (!open) load(); setOpen(!open) }

  const openItem = async (n) => {
    if (!n.is_read) await api.patch(`/notifications/${n.id}/read`).catch(() => {})
    setOpen(false)
    load()
    if (n.report_id) navigate(`/reports/${n.report_id}`)
  }

  const readAll = async () => {
    await api.patch('/notifications/read-all').catch(() => {})
    load()
  }

  return (
    <div ref={box} className="relative">
      <button onClick={toggle} className="relative flex items-center" aria-label="Notifications">
        <Bell size={20} />
        {data.unread > 0 && (
          <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-white px-1 text-center text-[10px] font-semibold leading-4 text-brand-dark">
            {data.unread > 9 ? '9+' : data.unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-3 w-72 overflow-hidden rounded-lg bg-white text-sm text-gray-800 shadow-xl ring-1 ring-gray-200">
          <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2">
            <span className="font-medium">Notifications</span>
            {data.unread > 0 && <button onClick={readAll} className="text-xs text-brand hover:underline">Mark all as read</button>}
          </div>
          {data.items.length === 0 ? (
            <p className="px-3 py-6 text-center text-gray-500">No notifications yet.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-gray-200 overflow-y-auto">
              {data.items.map((n) => (
                <li key={n.id}>
                  <button onClick={() => openItem(n)} className={`block w-full px-3 py-2 text-left hover:bg-gray-50 ${n.is_read ? '' : 'bg-brand-soft'}`}>
                    <p className={n.is_read ? 'text-gray-600' : 'font-medium'}>{n.message}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{timeAgo(n.created_at)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}