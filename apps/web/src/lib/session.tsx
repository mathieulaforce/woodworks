import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './backend'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed_out' }
  | { status: 'signed_in'; email: string; demo: boolean }

const AuthContext = createContext<AuthState>({ status: 'loading' })

function fromSession(session: Session | null): AuthState {
  return session
    ? { status: 'signed_in', email: session.user.email ?? '', demo: false }
    : { status: 'signed_out' }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(
    supabase ? { status: 'loading' } : { status: 'signed_in', email: 'demo', demo: true },
  )

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setState(fromSession(data.session)))
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState(fromSession(session)),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
