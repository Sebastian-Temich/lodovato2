import { randomUUID } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { klientSerwisowy } from "./srodowisko";

// Neutralna fikstura kont (issue #31, ADR-005 pkt 3; zastępuje konta-qa.ts i ADR-003 pkt 6).
// Zakłada i usuwa konta wyłącznie w lokalnym Auth kluczem service_role, tylko na adresach
// @example.test generowanych w teście, z syntetycznym hasłem startowym i rolą. Nie czyta żadnych plików
// z supabase/functions/. Komunikaty błędów podają indeks konta albo kod błędu, nigdy adres ani hasło.

const DOMENA = "@example.test";

/** Nowy, unikalny adres konta fikstury w domenie @example.test. */
export function nowyAdres(przedrostek: string): string {
  return `${przedrostek}-${randomUUID()}${DOMENA}`;
}

/** Syntetyczne hasło startowe konta fikstury (inne w każdym przebiegu, nigdzie nie wypisywane). */
export function hasloStartowe(): string {
  return `fikstura-${randomUUID()}`;
}

function sprawdzAdresy(adresy: readonly string[]): void {
  for (const [indeks, email] of adresy.entries()) {
    if (!email.endsWith(DOMENA)) {
      throw new Error(`Fikstura kont: adres o indeksie ${indeks} spoza domeny ${DOMENA}`);
    }
  }
}

export interface KontoFikstury {
  indeks: number;
  email: string;
  userId: string;
}

/** Konta Auth po adresach (lista do 1000 kont wystarcza lokalnej bazie). */
export async function znajdzKonta(adresy: readonly string[]): Promise<Map<string, User>> {
  const { data, error } = await klientSerwisowy().auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`Fikstura kont: listUsers nie powiodło się (${error.status ?? "?"})`);
  const szukane = new Set(adresy);
  const wynik = new Map<string, User>();
  for (const u of data.users) {
    if (u.email && szukane.has(u.email)) wynik.set(u.email, u);
  }
  return wynik;
}

/** Identyfikatory wszystkich kont w Auth, posortowane (odczyt kluczem service_role). */
export async function idKontAuth(): Promise<string[]> {
  const { data, error } = await klientSerwisowy().auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`Fikstura kont: listUsers nie powiodło się (${error.status ?? "?"})`);
  return data.users.map((u) => u.id).sort();
}

/**
 * Zakłada potwierdzone konta Auth na adresach @example.test z hasłem startowym. Profil tworzy trigger
 * on_auth_user_created; `rola` (syntetyczna) trafia do user_roles, gdy podana. Każde konto dostaje przed
 * założeniem zgodę, a po nim stan „hasło własne” (N18, ADR-043 pkt 3 i 8), chyba że `tymczasowe`.
 */
export async function zalozKonta(
  adresy: readonly string[],
  haslo: string,
  rola?: string,
  opcje: { tymczasowe?: boolean } = {},
): Promise<KontoFikstury[]> {
  sprawdzAdresy(adresy);
  const serwis = klientSerwisowy();
  const konta: KontoFikstury[] = [];
  for (const [indeks, email] of adresy.entries()) {
    const { error: bladZgody } = await serwis.rpc("konto_zgoda_zalozenia", { _email: email });
    if (bladZgody) throw new Error(`Fikstura kont: zgoda dla konta o indeksie ${indeks} (${bladZgody.code})`);
    const { data, error } = await serwis.auth.admin.createUser({
      email,
      password: haslo,
      email_confirm: true,
      user_metadata: { name: `Fikstura ${indeks}` },
    });
    if (error || !data.user) {
      throw new Error(`Fikstura kont: nie założono konta o indeksie ${indeks} (${error?.status ?? "?"})`);
    }
    if (!opcje.tymczasowe) {
      const { error: bladHasla } = await serwis.rpc("haslo_zakoncz_zmiane", { _user_id: data.user.id });
      if (bladHasla) throw new Error(`Fikstura kont: stan hasła konta o indeksie ${indeks} (${bladHasla.code})`);
    }
    if (rola) {
      const { error: bladRoli } = await serwis.from("user_roles").insert({ user_id: data.user.id, role: rola });
      if (bladRoli) throw new Error(`Fikstura kont: rola konta o indeksie ${indeks} (${bladRoli.code})`);
    }
    konta.push({ indeks, email, userId: data.user.id });
  }
  return konta;
}

/**
 * Usuwa konta fikstury o podanych adresach (@example.test) wraz z rolami, profilami (kaskada) i
 * alertami „Nowa rejestracja” z adresem (trigger handle_new_user).
 */
export async function usunKonta(adresy: readonly string[]): Promise<void> {
  sprawdzAdresy(adresy);
  const serwis = klientSerwisowy();
  const istniejace = await znajdzKonta(adresy);
  for (const u of istniejace.values()) {
    await serwis.from("user_roles").delete().eq("user_id", u.id);
    const { error } = await serwis.auth.admin.deleteUser(u.id);
    if (error) throw new Error(`Fikstura kont: nie usunięto konta (${error.status ?? "?"})`);
  }
  for (const email of adresy) {
    await serwis.from("alerts").delete().like("message", `%(${email})%`);
  }
}

/** Liczba wierszy user_roles konta z daną rolą (odczyt kluczem service_role). */
export async function liczbaRol(userId: string, rola: string): Promise<number> {
  const { count, error } = await klientSerwisowy()
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", rola);
  if (error) throw new Error(`Odczyt user_roles nie powiódł się (${error.code})`);
  return count ?? 0;
}

/** Role konta posortowane (odczyt kluczem service_role). */
export async function roleKonta(userId: string): Promise<string[]> {
  const { data, error } = await klientSerwisowy().from("user_roles").select("role").eq("user_id", userId);
  if (error) throw new Error(`Odczyt user_roles nie powiódł się (${error.code})`);
  return (data ?? []).map((r: { role: string }) => r.role).sort();
}

/** Profil konta: user_id, email i name (odczyt kluczem service_role). */
export async function profilKonta(
  userId: string,
): Promise<{ user_id: string; email: string; name: string | null } | null> {
  const { data, error } = await klientSerwisowy()
    .from("profiles")
    .select("user_id, email, name")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Odczyt profiles nie powiódł się (${error.code})`);
  return data;
}
