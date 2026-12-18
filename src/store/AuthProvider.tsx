import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { friendlyAuthError, supabase, supabaseConfigured } from '../lib/supabase';

type Result = { error?: string; needsConfirmation?: boolean };

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** First name for greetings, from sign-up (falls back to the email). */
  firstName: string;
  fullName: string;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (fullName: string, email: string, password: string, timezone: string) => Promise<Result>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Knows who is logged in, and remembers it between app launches. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      setReady(true);
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => {})
      .finally(() => setReady(true));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<Result> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? { error: friendlyAuthError(error.message) } : {};
    } catch (e) {
      return { error: friendlyAuthError((e as Error).message) };
    }
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string, timezone: string): Promise<Result> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), timezone } },
      });
      if (error) return { error: friendlyAuthError(error.message) };
      // With "Confirm email" switched on in Supabase, there's no session until the link is clicked.
      return data.session ? {} : { needsConfirmation: true };
    } catch (e) {
      return { error: friendlyAuthError((e as Error).message) };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    setSession(null);
  }, []);

  const user = session?.user ?? null;
  const fullName = (user?.user_metadata?.full_name as string | undefined)?.trim() || user?.email?.split('@')[0] || '';
  const firstName = fullName.split(/\s+/)[0] ?? '';

  const value = useMemo(
    () => ({ session, user, firstName, fullName, configured: supabaseConfigured, signIn, signUp, signOut }),
    [session, user, firstName, fullName, signIn, signUp, signOut],
  );

  if (!ready) return null; // a split second while the saved login is read
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
