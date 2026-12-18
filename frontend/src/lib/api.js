import axios from 'axios'

export const TOKEN_KEY = 'pms_token'
export const USER_KEY = 'pms_user'

const baseURL = `${import.meta.env.VITE_API_URL || 'http://localhost:9090'}/api`

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let onUnauthorized = null
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

// A 401 on any protected endpoint means the token is missing, invalid or expired (24h).
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) return 'Cannot reach the server. Check that the backend is running.'
  return error.response.data?.message || fallback
}

// Backend validation errors: { fieldErrors: { email: "..." } }
export const getFieldErrors = (error) => error?.response?.data?.fieldErrors ?? {}
