import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const api = axios.create({ baseURL: `${API_URL}/api` })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const photoUrl = (name) =>
  name
    ? name.startsWith('http')
      ? name
      : `${API_URL}/uploads/${name}`
    : null;
export const errMsg = (err) => err.response?.data?.message || 'Something went wrong. Please try again.'

export default api