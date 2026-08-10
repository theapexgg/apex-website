import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  authAvailable,
  fetchMe,
  logout as apiLogout,
  type MeResponse,
} from '../lib/auth'

interface AuthContextValue {
  me: MeResponse | null
  loading: boolean
  available: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
  setMe: (me: MeResponse | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null)
  const [loading, setLoading] = useState(authAvailable())
  const available = authAvailable()

  const refresh = useCallback(async () => {
    if (!available) {
      setMe(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      setMe(await fetchMe())
    } catch {
      setMe(null)
    } finally {
      setLoading(false)
    }
  }, [available])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      /* ignore */
    }
    setMe(null)
  }, [])

  return (
    <AuthContext.Provider value={{ me, loading, available, refresh, logout, setMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth requires AuthProvider')
  return ctx
}
