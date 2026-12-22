import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Wspólne środowisko testów integracyjnych (issue #11, T4): lokalny Supabase z joba CI `integracja`
// (ADR-002, ADR-003 pkt 2). Klucze lokalne z `supabase status -o env`, nigdy chmura.

export const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

function sprawdzSrodowisko(): void {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Brak SUPABASE_URL, SUPABASE_ANON_KEY albo SUPABASE_SERVICE_ROLE_KEY (supabase status -o env)",
    );
  }
  const host = new URL(SUPABASE_URL).hostname;
  if (!["127.0.0.1", "localhost"].includes(host)) {
    throw new Error(`SUPABASE_URL musi wskazywać lokalny Supabase (ADR-002), a jest: ${host}`);
  }
}

const BEZ_SESJI = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Klient z kluczem anon, bez sesji (jak przeglądarka przed logowaniem). */
export function klientAnon(): SupabaseClient {
  sprawdzSrodowisko();
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, BEZ_SESJI);
}

/** Klient z lokalnym kluczem service_role: tylko do przygotowania danych i odczytu skutków. */
export function klientSerwisowy(): SupabaseClient {
  sprawdzSrodowisko();
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BEZ_SESJI);
}

export interface Sesja {
  klient: SupabaseClient;
  token: string;
  userId: string;
}

/** Loguje e-mailem i hasłem; błąd bez adresu w komunikacie (adresy kont nie trafiają do logów). */
export async function zaloguj(email: string, haslo: string, opis: string): Promise<Sesja> {
  const klient = klientAnon();
  const { data, error } = await klient.auth.signInWithPassword({ email, password: haslo });
  if (error || !data.session) {
    throw new Error(`Logowanie nie powiodło się: ${opis} (${error?.status ?? "brak sesji"})`);
  }
  return { klient, token: data.session.access_token, userId: data.session.user.id };
}

/** true, gdy konto loguje się podanym hasłem. Do asercji „hasło zmienione / bez zmian”. */
export async function czyLoguje(email: string, haslo: string): Promise<boolean> {
  const { data, error } = await klientAnon().auth.signInWithPassword({ email, password: haslo });
  return !error && Boolean(data.session);
}

// Konta i dane z supabase/seed.sql (T2, #8). Dane syntetyczne, domena @example.test.
export const HASLO_SEED = "seed-lokalne-haslo-testowe";
/** Hasło tymczasowe konta SEED.hasloTymczasowe (N18, ADR-043 pkt 8). */
export const HASLO_SEED_TYMCZASOWE = "seed-tymczasowe-haslo-1";
export const SEED = {
  hasloTymczasowe: { email: "haslo-tymczasowe@example.test", id: "a0000000-0000-4000-8000-000000000010" },
  admin: { email: "admin@example.test", id: "a0000000-0000-4000-8000-000000000001" },
  // Konto dawnego prezesa: od N17 (ADR-041 pkt 5) drugie konto z rolą admin; klucz i adres bez zmian.
  prezes: { email: "prezes@example.test", id: "a0000000-0000-4000-8000-000000000002" },
  magazyn: { email: "magazyn@example.test", id: "a0000000-0000-4000-8000-000000000004" },
  klientB2b: { email: "klient-b2b@example.test", id: "a0000000-0000-4000-8000-000000000008" },
  liderRynku: { email: "punkt@example.test", id: "a0000000-0000-4000-8000-000000000007" },
  pinPracownika: "1234", // PIN testowy pracownika Rynku z seeda (F-24), tylko lokalnie
  mroznia: "4e26573c-b007-4136-aea4-c2ba110dcda2",
  punktRynek: "b0000000-0000-4000-8000-000000000002",
  auto1: "b0000000-0000-4000-8000-000000000005",
  partiaSmietanka: "d0000000-0000-4000-8000-000000000001",
  zamowienieZlozone: "e0000000-0000-4000-8000-000000000001",
} as const;

export type Autoryzacja =
  | { rodzaj: "brak" }
  | { rodzaj: "anon" }
  | { rodzaj: "sesja"; token: string };

export const BEZ_NAGLOWKA: Autoryzacja = { rodzaj: "brak" };
export const KLUCZ_ANON: Autoryzacja = { rodzaj: "anon" };
export function sesja(s: Sesja): Autoryzacja {
  return { rodzaj: "sesja", token: s.token };
}

export interface OdpowiedzFunkcji {
  status: number;
  dane: Record<string, unknown> | null;
}

/**
 * Wywołuje edge function przez `supabase functions serve` (POST, JSON). Odpowiedzi nie wypisuje:
 * asercje idą na status, typy i liczby, bez adresów kont w komunikatach.
 */
export async function wywolajFunkcje(
  nazwa: string,
  autoryzacja: Autoryzacja,
  tresc: unknown = {},
): Promise<OdpowiedzFunkcji> {
  sprawdzSrodowisko();
  const naglowki: Record<string, string> = { "Content-Type": "application/json" };
  if (autoryzacja.rodzaj === "anon") {
    naglowki.apikey = SUPABASE_ANON_KEY;
    naglowki.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  } else if (autoryzacja.rodzaj === "sesja") {
    naglowki.apikey = SUPABASE_ANON_KEY;
    naglowki.Authorization = `Bearer ${autoryzacja.token}`;
  }
  const odp = await fetch(`${SUPABASE_URL}/functions/v1/${nazwa}`, {
    method: "POST",
    headers: naglowki,
    body: JSON.stringify(tresc),
  });
  const tekst = await odp.text();
  let dane: Record<string, unknown> | null = null;
  try {
    const json: unknown = JSON.parse(tekst);
    dane = json && typeof json === "object" ? (json as Record<string, unknown>) : null;
  } catch {
    dane = null;
  }
  return { status: odp.status, dane };
}
