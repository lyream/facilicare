import { Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'

export default function Topbar({ onMenu }) {
  const { user } = useAuth()
  const initials = user.full_name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <header className="flex h-12 items-center justify-between gap-3 bg-brand-dark px-4 text-sm text-white print:hidden">
      <button onClick={onMenu} className="md:hidden" aria-label="Open menu"><Menu size={22} /></button>
      <div className="ml-auto flex items-center gap-4">
        <NotificationBell />
        <span className="rounded-full bg-white px-3 py-0.5 text-xs capitalize text-gray-600">{user.role}</span>
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand-dark">
            {initials}
          </span>
          <span className="hidden sm:inline">{user.full_name}</span>
        </span>
      </div>
    </header>
  )
}