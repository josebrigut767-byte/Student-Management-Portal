import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getMe } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const SIGNED_OUT = { loading: false, session: null, profile: null, profileError: false };

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ...SIGNED_OUT, loading: true });
  const sessionRef = useRef(null);
  const signingIn = useRef(false);

  // The role always comes from the server (database), never from the browser.
  const loadProfile = useCallback(async (session) => {
    const stale = () => sessionRef.current?.user?.id !== session.user.id;
    try {
      const profile = await getMe();
      if (stale()) return;
      setState({ loading: false, session, profile, profileError: false });
    } catch (err) {
      if (stale()) return;
      if (err.status === 401 || err.status === 403) {
        await supabase.auth.signOut();
        return;
      }
      setState({ loading: false, session, profile: null, profileError: true });
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setState(SIGNED_OUT);
      return undefined;
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      sessionRef.current = session;
      if (!session) return setState(SIGNED_OUT);
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return setState((s) => ({ ...s, session }));
      if (signingIn.current) return undefined; // signIn() finishes the job itself
      // Deferred: calling Supabase inside this callback can deadlock
      setTimeout(() => loadProfile(session), 0);
      return undefined;
    });
    return () => data.subscription.unsubscribe();
  }, [loadProfile]);

  const signIn = useCallback(async (email, password, expectedRole) => {
    if (!supabase) throw new Error('Sign-in is not set up. Add the VITE_SUPABASE_* values to .env and restart the client.');
    signingIn.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) {
        throw new Error(error.code === 'invalid_credentials' || /invalid/i.test(error.message) ? 'Incorrect email or password.' : error.message);
      }
      sessionRef.current = data.session;

      let profile;
      try {
        profile = await getMe();
      } catch (e) {
        await supabase.auth.signOut();
        throw e;
      }
      if (profile.role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(expectedRole === 'admin'
          ? 'This account does not have administrator access.'
          : 'This is an administrator account. Use the administrator sign in.');
      }
      setState({ loading: false, session: data.session, profile, profileError: false });
      return profile;
    } finally {
      signingIn.current = false;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setState(SIGNED_OUT);
  }, []);

  const retry = useCallback(() => {
    if (sessionRef.current) loadProfile(sessionRef.current);
  }, [loadProfile]);

  return <AuthContext.Provider value={{ ...state, signIn, signOut, retry }}>{children}</AuthContext.Provider>;
}
