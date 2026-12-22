import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '@/api/supabaseClient';
import { queryClientInstance } from '@/lib/query-client';
import { toast } from '@/components/ui/use-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    let timer;
    let revision = 0;
    let userId;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // A broadcast from another tab is a notification, not this tab's session.
      // Read after the SDK has released its auth lock.
      const current = ++revision;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const session = await supabase.auth.getSession().then(({ data }) => data.session, () => null);
        if (!active || revision !== current) return;
        if (userId && userId !== session?.user.id) queryClientInstance.clear();
        userId = session?.user.id;
        setUser(session?.user ?? null);
        setIsLoadingAuth(false);
      }, 0);
    });

    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) toast({ variant: 'destructive', description: 'Could not sign out. Check your connection and try again.' });
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: Boolean(user),
      isLoadingAuth,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
