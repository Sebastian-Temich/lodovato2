import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/auth';
import { pobierzSciezkeStartowa } from '@/hooks/useUprawnieniaWidokow';

interface AppUser {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
  /** Hasło nadał administrator: do ustawienia własnego tylko `/ustaw-haslo` (W-93 R2, ADR-043 pkt 9). */
  hasloTymczasowe: boolean;
}

interface WynikZmianyHasla {
  success: boolean;
  /** Hasło zmienione, ale serwer nie dokończył unieważnienia innych sesji. */
  czesciowo?: boolean;
  /** Powód odmowy z serwera; brak przy błędzie serwera (5xx), sieci, limicie czasu i odpowiedzi bez powodu. */
  error?: string;
}

interface AuthContextType {
  user: AppUser | null;
  session: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; redirectTo?: string; error?: string }>;
  /** Konto z hasłem tymczasowym nie podaje obecnego hasła; o trybie decyduje serwer (ADR-043 pkt 5). */
  zmienHaslo: (noweHaslo: string, obecneHaslo?: string) => Promise<WynikZmianyHasla>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

/** Limit czasu zmiany hasła z kart W-93 i W-94 („Odpowiedzi i błędy”). */
const LIMIT_ZMIANY_HASLA_MS = 10_000;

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

/** Stan hasła i świeżość tokenu; `null`, gdy odczyt się nie udał. */
async function fetchStanHasla(): Promise<{ haslo_tymczasowe: boolean; token_aktualny: boolean } | null> {
  const { data, error } = await supabase.rpc('stan_mojego_hasla').single();
  return error ? null : data;
}

async function buildAppUser(authUser: User): Promise<Omit<AppUser, 'hasloTymczasowe'>> {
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

/** Status i powód odmowy z odpowiedzi edge function spoza 2xx (`error.context` to Response). */
async function odmowaFunkcji(error: unknown): Promise<{ status?: number; powod?: string }> {
  const odpowiedz = (error as { context?: unknown } | null)?.context;
  if (!(odpowiedz instanceof Response)) return {};
  const tresc: unknown = await odpowiedz.json().catch(() => null);
  const powod = (tresc as { error?: unknown } | null)?.error;
  return { status: odpowiedz.status, powod: typeof powod === 'string' ? powod : undefined };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Token bieżącej sesji: odpowiedź dla wcześniejszego tokenu (np. sprzed zmiany hasła) nie nadpisze
  // użytkownika i nie wyloguje nowej sesji.
  const biezacyToken = useRef<string | null>(null);
  // Trwa `login`: użytkownika ustawia tylko jego odczyt i tylko ze znanym stanem hasła. Inaczej ekran logowania
  // przeszedłby dalej i zniknął, zanim pokaże błąd.
  const trwaLogowanie = useRef(false);

  const przyjmijSesje = useCallback((nowa: Session | null) => {
    biezacyToken.current = nowa?.access_token ?? null;
    setSession(nowa);
  }, []);

  /** Tylko to urządzenie: domyślny zakres signOut wylogowałby też sesję z nowym hasłem na innym. */
  const wylogujLokalnie = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' });
    przyjmijSesje(null);
    setUser(null);
  }, [przyjmijSesje]);

  /** Wczytuje użytkownika sesji; token sprzed zmiany hasła kończy sesję (ADR-043 pkt 2, 9). */
  const wczytajUzytkownika = useCallback(async (sesja: Session) => {
    const [dane, stan] = await Promise.all([buildAppUser(sesja.user), fetchStanHasla()]);
    if (biezacyToken.current !== sesja.access_token) return null;

    if (stan && !stan.token_aktualny) {
      await wylogujLokalnie();
    } else if (stan || !trwaLogowanie.current) {
      // Nieudany odczyt stanu nie zdejmuje znanej blokady; danych i tak pilnuje baza.
      setUser((poprzedni) => ({
        ...dane,
        hasloTymczasowe: stan?.haslo_tymczasowe ?? (poprzedni?.id === dane.id && poprzedni.hasloTymczasowe),
      }));
    }
    setIsLoading(false);
    return { dane, stan };
  }, [wylogujLokalnie]);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        przyjmijSesje(newSession);

        if (newSession?.user) {
          // Defer Supabase calls to avoid deadlock
          if (!trwaLogowanie.current) setTimeout(() => void wczytajUzytkownika(newSession), 0);
        } else {
          setUser(null);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session: existingSession } }) => {
      przyjmijSesje(existingSession);
      if (existingSession?.user) {
        void wczytajUzytkownika(existingSession);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [przyjmijSesje, wczytajUzytkownika]);

  const zaloguj = useCallback(async (email: string, password: string) => {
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

    if (data.session) {
      przyjmijSesje(data.session);
      const wczytany = await wczytajUzytkownika(data.session);
      if (wczytany?.stan?.token_aktualny) {
        // R8: pierwszy włączony widok roli w kolejności menu (W-69, ADR-031 pkt 5).
        const redirectTo = wczytany.stan.haslo_tymczasowe
          ? '/ustaw-haslo'
          : await pobierzSciezkeStartowa(wczytany.dane.role);
        return { success: true, redirectTo };
      }
      // Bez stanu hasła konto z hasłem tymczasowym wyglądałoby jak konto bez roli.
      await wylogujLokalnie();
    }

    return { success: false, error: 'Nie udało się załadować profilu użytkownika' };
  }, [przyjmijSesje, wczytajUzytkownika, wylogujLokalnie]);

  const login = useCallback(async (email: string, password: string) => {
    trwaLogowanie.current = true;
    try {
      return await zaloguj(email, password);
    } finally {
      trwaLogowanie.current = false;
    }
  }, [zaloguj]);

  const zmienHaslo = useCallback(async (noweHaslo: string, obecneHaslo?: string): Promise<WynikZmianyHasla> => {
    const { data: { session: biezaca } } = await supabase.auth.getSession();
    if (!biezaca?.user.email) return { success: false };

    const { data, error } = await supabase.functions.invoke('konto-haslo', {
      body: obecneHaslo === undefined ? { noweHaslo } : { noweHaslo, obecneHaslo },
      timeout: LIMIT_ZMIANY_HASLA_MS,
    });
    if (error) {
      const { status, powod } = await odmowaFunkcji(error);
      if (status === 401) await wylogujLokalnie();
      // Błąd po naszej stronie (5xx): tekst z karty ma ekran, a nie serwer.
      return { success: false, error: status !== undefined && status >= 500 ? undefined : powod };
    }

    // Serwer unieważnił wszystkie sesje konta: to urządzenie loguje się od nowa nowym hasłem.
    const logowanie = await login(biezaca.user.email, noweHaslo);
    // Hasło już obowiązuje, więc nieudane ponowne logowanie kończy się ekranem logowania.
    if (!logowanie.success) await wylogujLokalnie();
    // Hasło zapisane, ale konto dalej tymczasowe: użytkownik zostaje na „Ustaw własne hasło”.
    if (logowanie.redirectTo === '/ustaw-haslo') return { success: false };
    return { success: true, czesciowo: data?.czesciowo === true };
  }, [login, wylogujLokalnie]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    przyjmijSesje(null);
  }, [przyjmijSesje]);

  const refreshUser = useCallback(async () => {
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession?.user) {
      przyjmijSesje(currentSession);
      await wczytajUzytkownika(currentSession);
    }
  }, [przyjmijSesje, wczytajUzytkownika]);

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAuthenticated: !!user && !!session,
      isLoading,
      login,
      zmienHaslo,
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
