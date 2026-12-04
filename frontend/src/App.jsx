import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import ReportList from './pages/ReportList'
import ReportForm from './pages/ReportForm'
import ReportDetail from './pages/ReportDetail'
import Overdue from './pages/Overdue'
import MaintenanceStaff from './pages/MaintenanceStaff'
import Analytics from './pages/Analytics'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/reports" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/reports" element={<ReportList />} />
        <Route path="/reports/new" element={<ProtectedRoute roles={['student', 'staff', 'admin']}><ReportForm /></ProtectedRoute>} />
        <Route path="/reports/:id" element={<ReportDetail />} />
        <Route path="/reports/:id/edit" element={<ProtectedRoute roles={['student', 'staff', 'admin']}><ReportForm /></ProtectedRoute>} />
        <Route path="/overdue" element={<ProtectedRoute roles={['admin', 'maintenance']}><Overdue /></ProtectedRoute>} />
        <Route path="/staff" element={<ProtectedRoute roles={['admin']}><MaintenanceStaff /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute roles={['admin']}><Analytics /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<p className="py-20 text-center text-gray-500">Page not found.</p>} />
    </Routes>
  )
}