import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session from Supabase on mount
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        try {
          const profile = await api.me();
          setUser(profile);
          localStorage.setItem('pos_user', JSON.stringify(profile));
        } catch {
          await supabase.auth.signOut();
          localStorage.removeItem('pos_user');
        }
      }
      setLoading(false);
    });

    // Keep user state in sync with Supabase auth events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null);
        localStorage.removeItem('pos_user');
        localStorage.removeItem('pos_token');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (username, password) => {
    const data = await api.login(username, password);
    localStorage.setItem('pos_token', data.token);
    localStorage.setItem('pos_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    // Clear app state immediately so routes never render /login while user is still set
    // (that used to bounce Login → / and flash the dashboard).
    setUser(null);
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore — session may already be gone */
    }
  };

  const hasRole = (...roles) => user && roles.includes(user.role);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
