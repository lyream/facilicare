import { NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, ClipboardList, Clock, LayoutDashboard, LogOut, Plus, Users, Wrench, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Sidebar({ open, onClose }) {
  const { logout, isAdmin, isMaintenance } = useAuth()
  const navigate = useNavigate()

  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 px-4 py-3 text-sm ${isActive ? 'bg-brand-dark' : 'hover:bg-brand-dark/60'}`

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      onClose()
      logout()
      navigate('/login')
    }
  }

  const Item = ({ to, end, icon: Icon, label }) => (
    <NavLink to={to} end={end} className={linkClass} onClick={onClose}>
      {({ isActive }) => (
        <>
          <span className="flex items-center gap-3"><Icon size={16} />{label}</span>
          {isActive && <ArrowRight size={14} />}
        </>
      )}
    </NavLink>
  )

  const reportsLabel = isAdmin ? 'All reports' : isMaintenance ? 'Assigned to me' : 'My reports'

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden print:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-56 shrink-0 transform bg-brand text-white transition-transform duration-200 md:static md:translate-x-0 print:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-12 items-center justify-between bg-brand-dark px-4 font-semibold tracking-wide">
          <span className="flex items-center gap-2"><Wrench size={18} /> FACILICARE</span>
          <button onClick={onClose} className="md:hidden" aria-label="Close menu"><X size={20} /></button>
        </div>
        <p className="mt-6 px-4 py-2 text-sm font-medium tracking-wide">MAIN MENU</p>
        <nav className="mt-1">
          <Item to="/reports" end icon={ClipboardList} label={reportsLabel} />
          {!isMaintenance && <Item to="/reports/new" icon={Plus} label="New report" />}
          {(isAdmin || isMaintenance) && <Item to="/overdue" icon={Clock} label="Overdue" />}
          {isAdmin && <Item to="/staff" icon={Users} label="Maintenance staff" />}
          {isAdmin && <Item to="/analytics" icon={LayoutDashboard} label="Analytics" />}
          <button onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-brand-dark/60">
            <LogOut size={16} />Logout
          </button>
        </nav>
      </aside>
    </>
  )
}