import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../api'
import AuthBackground from '../components/AuthBackground'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'student' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await register(form)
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
          <h1 className="text-xl font-semibold text-gray-900">Create account</h1>
          <p className="mb-4 text-sm text-gray-500">For students and school personnel.</p>
          {error && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <form onSubmit={submit} className="space-y-3">
            <input required placeholder="Full name" value={form.full_name} onChange={set('full_name')} className="field" />
            <input type="email" required placeholder="Email" value={form.email} onChange={set('email')} className="field" />
            <input type="password" required minLength={6} placeholder="Password (min. 6 characters)" value={form.password} onChange={set('password')} className="field" />
            <select value={form.role} onChange={set('role')} className="field">
              <option value="student">Student</option>
              <option value="staff">School Personnel</option>
            </select>
            <button disabled={busy} className="btn w-full">{busy ? 'Creating…' : 'Register'}</button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-500">
            Already registered? <Link to="/login" className="font-medium text-brand hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </AuthBackground>
  )
}