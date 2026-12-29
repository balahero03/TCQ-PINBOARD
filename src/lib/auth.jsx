// Who is logged in, and their contributor profile (status, role, TCQ account).
import { useCallback, useEffect, useState } from 'react'
import { api, mode } from './api.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: mode !== 'none', session: null, profile: null, recovery: false })

  const load = useCallback(async (session, event) => {
    let profile = null
    if (session) profile = await api.getProfile().catch(() => null)
    setState((s) => ({
      loading: false,
      session,
      profile,
      // Opened from a reset email: the session exists only to set a new password.
      recovery: event === 'PASSWORD_RECOVERY' ? true : session ? s.recovery : false,
    }))
  }, [])

  useEffect(() => {
    if (mode === 'none') return
    let off = () => {}
    let alive = true
    const hasAuthCallback = /access_token=|type=recovery|[?&]code=/.test(window.location.href)
    api.onAuthChange((event, session) => { if (alive) load(session, event) }).then((f) => { off = f })
    api.getSession().then((s) => {
      if (!alive) return
      // Wait for Supabase's onAuthStateChange when the URL carries a recovery/code token.
      if (s || !hasAuthCallback) load(s)
    }).catch(() => {
      if (alive) setState((x) => ({ ...x, loading: false }))
    })
    return () => { alive = false; off() }
  }, [load])

  const refresh = useCallback(async () => load(await api.getSession()), [load])

  return <AuthContext.Provider value={{ ...state, refresh }}>{children}</AuthContext.Provider>
}
