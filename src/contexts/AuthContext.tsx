import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/auth';
import { pobierzSciezkeStartowa } from '@/hooks/useUprawnieniaWidokow';

interface AppUser {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
}

interface AuthContextType {
  user: AppUser | null;
  session: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; redirectTo?: string; error?: string }>;
  register: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

async function fetchUserRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data.role as UserRole;
}

async function fetchUserProfile(userId: string): Promise<{ name: string; email: string } | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('name, email')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return { name: data.name, email: data.email };
}

async function buildAppUser(authUser: User): Promise<AppUser | null> {
  const [profile, role] = await Promise.all([
    fetchUserProfile(authUser.id),
    fetchUserRole(authUser.id),
  ]);

  // Fallback: if profile row hasn't been created yet, use auth user data
  const name = profile?.name ?? (authUser.user_metadata?.name as string | undefined) ?? authUser.email?.split('@')[0] ?? '';
  const email = profile?.email ?? authUser.email ?? '';

  return {
    id: authUser.id,
    email,
    name,
    role: role, // null when user has no role assigned yet
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        setSession(newSession);

        if (newSession?.user) {
          // Defer Supabase calls to avoid deadlock
          setTimeout(async () => {
            const appUser = await buildAppUser(newSession.user);
            setUser(appUser);
            setIsLoading(false);
          }, 0);
        } else {
          setUser(null);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session: existingSession } }) => {
      setSession(existingSession);
      if (existingSession?.user) {
        buildAppUser(existingSession.user).then((appUser) => {
          setUser(appUser);
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    });

    if (error) {
      const errorMessages: Record<string, string> = {
        'Invalid login credentials': 'Nieprawidłowy email lub hasło',
        'Email not confirmed': 'Email nie został potwierdzony',
      };
      return {
        success: false,
        error: errorMessages[error.message] || 'Wystąpił błąd podczas logowania',
      };
    }

    if (data.user) {
      const appUser = await buildAppUser(data.user);
      if (appUser) {
        setUser(appUser);
        // R8: pierwszy włączony widok roli w kolejności menu (W-69, ADR-031 pkt 5).
        const redirectTo = await pobierzSciezkeStartowa(appUser.role);
        return { success: true, redirectTo };
      }
    }

    return { success: false, error: 'Nie udało się załadować profilu użytkownika' };
  }, []);

  const register = useCallback(async (email: string, password: string, name: string) => {
    const emailLower = email.toLowerCase().trim();

    // Validate
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLower)) {
      return { success: false, error: 'Nieprawidłowy format adresu email' };
    }
    if (name.trim().length < 2) {
      return { success: false, error: 'Imię i nazwisko musi mieć minimum 2 znaki' };
    }
    if (password.length < 6) {
      return { success: false, error: 'Hasło musi mieć minimum 6 znaków' };
    }

    const redirectUrl = `${window.location.origin}/aktywacja`;

    const { error } = await supabase.auth.signUp({
      email: emailLower,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { name: name.trim() },
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        return { success: false, error: 'Użytkownik z tym adresem email już istnieje' };
      }
      return { success: false, error: 'Wystąpił błąd podczas rejestracji' };
    }

    return { success: true };
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const emailLower = email.toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLower)) {
      return { success: false, error: 'Nieprawidłowy format adresu email' };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(emailLower, {
      redirectTo: `${window.location.origin}/login`,
    });

    if (error) {
      return { success: false, error: 'Wystąpił błąd podczas resetowania hasła' };
    }

    return { success: true };
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession?.user) {
      const appUser = await buildAppUser(currentSession.user);
      setUser(appUser);
    }
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAuthenticated: !!user && !!session,
      isLoading,
      login,
      register,
      resetPassword,
      logout,
      refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
