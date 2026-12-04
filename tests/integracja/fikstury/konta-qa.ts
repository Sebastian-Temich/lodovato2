import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { User } from "@supabase/supabase-js";
import { klientSerwisowy } from "./srodowisko";

// Fikstura kont dla funkcji qa-* (issue #11, ADR-003 pkt 6; wyjątek właściciela z 2026-12-04).
// Adresy i hasła NIE są w repo testów: fikstura czyta je w czasie testu z kodu funkcji
// supabase/functions/qa-*/index.ts i zakłada konta wyłącznie w lokalnym Auth (klucz service_role z
// `supabase status` w jobie CI). Nazwy, hasła startowe i role kont fikstury są syntetyczne.
// Adresów i haseł nie wypisuje żaden komunikat: błędy i asercje podają tylko indeks konta.

const KATALOG_FUNKCJI = path.resolve(process.cwd(), "supabase/functions");

function kodFunkcji(nazwa: string): string {
  return readFileSync(path.join(KATALOG_FUNKCJI, nazwa, "index.ts"), "utf8");
}

function jedno(kod: string, wzorzec: RegExp, opis: string): string {
  const wynik = wzorzec.exec(kod);
  if (!wynik) throw new Error(`Fikstura qa-*: nie znaleziono ${opis} w kodzie funkcji`);
  return wynik[1];
}

function wszystkie(tekst: string, wzorzec: RegExp): string[] {
  return Array.from(tekst.matchAll(wzorzec), (m) => m[1]);
}

const ADRES = /"([^"\s]+@[^"\s]+)"/g;

function wczytajQa() {
  const kierowca = kodFunkcji("qa-create-driver");
  const sprzatanie = kodFunkcji("qa-cleanup-users");
  const reset = kodFunkcji("qa-reset-passwords");

  const keepBlok = jedno(sprzatanie, /const KEEP = \[([\s\S]*?)\];/, "listy KEEP (qa-cleanup-users)");
  const keepAdresy = wszystkie(keepBlok, /email:\s*"([^"]+)"/g);
  const keepRole = wszystkie(keepBlok, /role:\s*"([^"]+)"/g);
  if (keepAdresy.length === 0 || keepAdresy.length !== keepRole.length) {
    throw new Error("Fikstura qa-*: lista KEEP (qa-cleanup-users) ma niespójne pola");
  }
  const usunBlok = jedno(sprzatanie, /const DELETE = \[([\s\S]*?)\];/, "listy DELETE (qa-cleanup-users)");
  const celeBlok = jedno(reset, /const targets = \[([\s\S]*?)\];/, "listy targets (qa-reset-passwords)");

  return {
    kierowca: {
      email: jedno(kierowca, /const email = "([^"]+)"/, "adresu (qa-create-driver)"),
      haslo: jedno(kierowca, /const password = "([^"]+)"/, "hasła (qa-create-driver)"),
    },
    sprzatanie: {
      zachowaj: keepAdresy.map((email, i) => ({ email, rola: keepRole[i] })),
      usun: wszystkie(usunBlok, ADRES),
      haslo: jedno(sprzatanie, /const PASSWORD = "([^"]+)"/, "hasła (qa-cleanup-users)"),
    },
    reset: {
      cele: wszystkie(celeBlok, ADRES),
      haslo: jedno(reset, /const newPwd = "([^"]+)"/, "hasła (qa-reset-passwords)"),
    },
  };
}

export const QA = wczytajQa();

/** Wszystkie adresy zaszyte w funkcjach qa-* (suma list, bez powtórzeń). */
export const ADRESY_QA: readonly string[] = Array.from(
  new Set([
    QA.kierowca.email,
    ...QA.sprzatanie.zachowaj.map((k) => k.email),
    ...QA.sprzatanie.usun,
    ...QA.reset.cele,
  ]),
);

/** Syntetyczne hasło startowe konta fikstury (inne w każdym przebiegu, nigdzie nie wypisywane). */
export function hasloStartowe(): string {
  return `fikstura-${randomUUID()}`;
}

export interface KontoFikstury {
  indeks: number;
  email: string;
  userId: string;
}

/** Konta Auth po adresach (lista do 1000 kont wystarcza lokalnej bazie). */
export async function znajdzKonta(adresy: readonly string[]): Promise<Map<string, User>> {
  const { data, error } = await klientSerwisowy().auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`Fikstura qa-*: listUsers nie powiodło się (${error.status ?? "?"})`);
  const szukane = new Set(adresy);
  const wynik = new Map<string, User>();
  for (const u of data.users) {
    if (u.email && szukane.has(u.email)) wynik.set(u.email, u);
  }
  return wynik;
}

/**
 * Zakłada potwierdzone konta Auth na podanych adresach z hasłem startowym. Profil tworzy trigger
 * on_auth_user_created; `rola` (syntetyczna) trafia do user_roles, gdy podana.
 */
export async function zalozKonta(
  adresy: readonly string[],
  haslo: string,
  rola?: string,
): Promise<KontoFikstury[]> {
  const serwis = klientSerwisowy();
  const konta: KontoFikstury[] = [];
  for (const [indeks, email] of adresy.entries()) {
    const { data, error } = await serwis.auth.admin.createUser({
      email,
      password: haslo,
      email_confirm: true,
      user_metadata: { name: `Fikstura ${indeks}` },
    });
    if (error || !data.user) {
      throw new Error(`Fikstura: nie założono konta o indeksie ${indeks} (${error?.status ?? "?"})`);
    }
    if (rola) {
      const { error: bladRoli } = await serwis.from("user_roles").insert({ user_id: data.user.id, role: rola });
      if (bladRoli) throw new Error(`Fikstura: rola konta o indeksie ${indeks} (${bladRoli.code})`);
    }
    konta.push({ indeks, email, userId: data.user.id });
  }
  return konta;
}

/**
 * Usuwa konta o podanych adresach wraz z ich śladami: auta z liderem (qa-create-driver), role,
 * profile (kaskada) i alerty „Nowa rejestracja” z adresem (trigger handle_new_user).
 */
export async function usunKonta(adresy: readonly string[]): Promise<void> {
  const serwis = klientSerwisowy();
  const istniejace = await znajdzKonta(adresy);
  for (const u of istniejace.values()) {
    await serwis.from("pos_locations").delete().eq("leader_id", u.id).eq("type", "truck");
    await serwis.from("user_roles").delete().eq("user_id", u.id);
    const { error } = await serwis.auth.admin.deleteUser(u.id);
    if (error) throw new Error(`Fikstura: nie usunięto konta (${error.status ?? "?"})`);
  }
  for (const email of adresy) {
    await serwis.from("alerts").delete().like("message", `%(${email})%`);
  }
}

/** Usuwa wszystkie konta na adresach z funkcji qa-* (przed i po każdym teście funkcji). */
export async function usunKontaQa(): Promise<void> {
  await usunKonta(ADRESY_QA);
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
