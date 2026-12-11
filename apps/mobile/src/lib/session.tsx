import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './backend';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed_out' }
  | { status: 'signed_in'; demo: boolean };

const AuthContext = createContext<AuthState>({ status: 'loading' });

const fromSession = (s: Session | null): AuthState =>
  s ? { status: 'signed_in', demo: false } : { status: 'signed_out' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(
    supabase ? { status: 'loading' } : { status: 'signed_in', demo: true },
  );
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setState(fromSession(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setState(fromSession(s)));
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
