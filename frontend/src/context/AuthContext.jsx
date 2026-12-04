import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!localStorage.getItem('token')) return setLoading(false)
    api.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  const authenticate = async (path, payload) => {
    const { data } = await api.post(path, payload)
    localStorage.setItem('token', data.token)
    setUser(data.user)
    return data.user
  }

  const login = (payload) => authenticate('/auth/login', payload)
  const register = (payload) => authenticate('/auth/register', payload)
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  const isAdmin = user?.role === 'admin'
  const isMaintenance = user?.role === 'maintenance'

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAdmin, isMaintenance }}>
      {children}
    </AuthContext.Provider>
  )
}