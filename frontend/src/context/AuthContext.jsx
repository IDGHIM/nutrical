import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI, profileAPI } from '../lib/api'
import { calcMacros } from '../lib/nutrition'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [profile, setProfile] = useState(null)
  const [macros, setMacros]   = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem('nc_token')
    if (!token) { setLoading(false); return }
    authAPI.me()
      .then(({ user, profile }) => {
        setUser(user)
        if (profile) {
          setProfile(profile)
          setMacros(calcMacros(profile))
        }
      })
      .catch(() => localStorage.removeItem('nc_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password })
    localStorage.setItem('nc_token', res.token)
    setUser(res.user)
    if (res.hasProfile) {
      const { profile } = await profileAPI.get()
      setProfile(profile)
      setMacros(calcMacros(profile))
    }
    return res
  }, [])

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data)
    localStorage.setItem('nc_token', res.token)
    setUser(res.user)
    return res
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('nc_token')
    setUser(null)
    setProfile(null)
    setMacros(null)
  }, [])

  const updateProfile = useCallback(async (data) => {
    const res = await profileAPI.update(data)
    setProfile(res.profile)
    setMacros(calcMacros(res.profile))
    return res
  }, [])

  return (
    <AuthContext.Provider value={{ user, profile, macros, loading, login, register, logout, updateProfile, setProfile, setMacros }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
