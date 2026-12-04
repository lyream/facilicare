import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../api'
import AuthBackground from '../components/AuthBackground'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await login(form)
      navigate('/reports')
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthBackground>
      <div className="overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="bg-brand px-6 py-5 text-white">
          <div className="flex items-center gap-2 font-semibold tracking-wide"><Wrench size={20} /> FACILICARE</div>
          <p className="mt-1 text-sm text-red-100">School facility damage reporting</p>
        </div>
        <div className="bg-[#f3f3f3] p-6">
          <h1 className="text-xl font-semibold text-gray-900">Welcome back</h1>
          <p className="mb-4 text-sm text-gray-500">Log in to report and track damaged facilities.</p>
          {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <form onSubmit={submit} className="space-y-3">
            <input type="email" required placeholder="Email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" />
            <input type="password" required placeholder="Password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} className="field" />
            <button disabled={busy} className="btn w-full">{busy ? 'Logging in…' : 'Log in'}</button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-500">
            No account? <Link to="/register" className="font-medium text-brand hover:underline">Register</Link>
          </p>
        </div>
      </div>
    </AuthBackground>
  )
}