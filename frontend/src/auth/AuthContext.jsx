import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, setUnauthorizedHandler, TOKEN_KEY, USER_KEY } from '../lib/api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const qc = useQueryClient()
  const [user, setUser] = useState(readStoredUser)
  // When a token exists we confirm it with GET /users/me before rendering protected pages.
  const [ready, setReady] = useState(() => !localStorage.getItem(TOKEN_KEY))

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
    qc.clear()
  }, [qc])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
  }, [clearSession])

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    api
      .get('/users/me')
      .then(({ data }) => {
        localStorage.setItem(USER_KEY, JSON.stringify(data))
        setUser(data)
      })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem(TOKEN_KEY, data.accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }, [])

  // Signup returns only the user (no token), so we log in right after.
  const signup = useCallback(
    async ({ name, email, password }) => {
      await api.post('/auth/signup', { name, email, password })
      return login(email, password)
    },
    [login],
  )

  const value = useMemo(
    () => ({ user, ready, isAdmin: user?.role === 'ADMIN', login, signup, logout: clearSession }),
    [user, ready, login, signup, clearSession],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
