import { HASLO_TESTOWE, type Konto } from "./konta";

// Dane testów panelu admina (issue #12, T5), których nie ma w supabase/seed.sql.
//
// Zasady (testy niezależne od kolejności, także między chromium i webkit na tej samej bazie):
// - wiersze seeda tylko czytamy; każdy test, który coś zmienia, zmienia wyłącznie dane założone
//   tutaj, z unikalną nazwą (`unikalny`);
// - po teście sprzątamy (`sprzatnij*`) tak, żeby specyfikacje innych zadań (T6, T7) w tym samym
//   jobie e2e widziały stan seeda: usuwamy albo wyłączamy to, co założyliśmy;
// - zapis i odczyt idą przez PostgREST i Auth admin API kluczem service_role lokalnego Supabase
//   (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY z `supabase status` w jobie CI e2e). Klucz zostaje w
//   procesie testów, nie trafia do przeglądarki.

// ---------------------------------------------------------------------------------------------------
// Stałe seeda (supabase/seed.sql) i migracji.
// ---------------------------------------------------------------------------------------------------

/** Mroźnia Centralna: stały identyfikator z migracji (`MROZNIA_ID` w kodzie). */
export const MROZNIA_ID = "4e26573c-b007-4136-aea4-c2ba110dcda2";

export const UZYTKOWNICY_SEEDA = {
  admin: "a0000000-0000-4000-8000-000000000001",
  /** Dawne konto prezesa (prezes@example.test), od N17 (W-89, ADR-041) z rolą admin. */
  drugi_admin: "a0000000-0000-4000-8000-000000000002",
  production_manager: "a0000000-0000-4000-8000-000000000003",
  warehouse: "a0000000-0000-4000-8000-000000000004",
  logistics: "a0000000-0000-4000-8000-000000000005",
  driver: "a0000000-0000-4000-8000-000000000006",
  pos_leader: "a0000000-0000-4000-8000-000000000007",
  b2b_client: "a0000000-0000-4000-8000-000000000008",
  bez_roli: "a0000000-0000-4000-8000-000000000009",
} as const;

export const LOKALIZACJE_SEEDA = {
  mroznia: MROZNIA_ID,
  magazynSuchy: "b0000000-0000-4000-8000-000000000001",
  rynek: "b0000000-0000-4000-8000-000000000002",
  park: "b0000000-0000-4000-8000-000000000003",
  kawiarnia: "b0000000-0000-4000-8000-000000000004",
  auto1: "b0000000-0000-4000-8000-000000000005",
  auto2: "b0000000-0000-4000-8000-000000000006",
  dworzec: "b0000000-0000-4000-8000-000000000007",
} as const;

// ---------------------------------------------------------------------------------------------------
// Dostęp do lokalnego Supabase kluczem service_role.
// ---------------------------------------------------------------------------------------------------

function srodowisko(): { url: string; klucz: string } {
  const url = process.env.SUPABASE_URL;
  const klucz = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !klucz) {
    throw new Error("Brak SUPABASE_URL albo SUPABASE_SERVICE_ROLE_KEY (lokalny Supabase, job CI e2e)");
  }
  return { url, klucz };
}

type Metoda = "GET" | "POST" | "PATCH" | "DELETE";

async function zapytanie<T>(metoda: Metoda, sciezka: string, cialo?: unknown, prefer?: string): Promise<T> {
  const { url, klucz } = srodowisko();
  const naglowki: Record<string, string> = {
    apikey: klucz,
    Authorization: `Bearer ${klucz}`,
    "Content-Type": "application/json",
  };
  if (prefer) naglowki.Prefer = prefer;
  const odpowiedz = await fetch(`${url}${sciezka}`, {
    method: metoda,
    headers: naglowki,
    body: cialo === undefined ? undefined : JSON.stringify(cialo),
  });
  const tekst = await odpowiedz.text();
  if (!odpowiedz.ok) {
    throw new Error(`${metoda} ${sciezka}: HTTP ${odpowiedz.status} ${tekst}`);
  }
  return (tekst ? JSON.parse(tekst) : null) as T;
}

/** Wiersz tabeli jako luźny słownik (testy nie korzystają z typów aplikacji). */
export type Wiersz = Record<string, unknown>;

/**
 * Odczyt PostgREST: `tabela` i zapytanie w składni PostgREST, np.
 * `pobierz("b2b_orders", "select=id&status=eq.submitted")`.
 */
export async function pobierz<T extends Wiersz = Wiersz>(tabela: string, zapytanieRest = "select=*"): Promise<T[]> {
  return zapytanie<T[]>("GET", `/rest/v1/${tabela}?${zapytanieRest}`);
}

/** Wstawia wiersze i zwraca je (z kolumnami nadanymi przez bazę). */
export async function wstaw<T extends Wiersz = Wiersz>(tabela: string, wiersze: Wiersz | Wiersz[]): Promise<T[]> {
  return zapytanie<T[]>("POST", `/rest/v1/${tabela}`, wiersze, "return=representation");
}

/** Zmienia wiersze pasujące do filtra PostgREST (np. `id=eq.UUID`) i zwraca je. */
export async function aktualizuj<T extends Wiersz = Wiersz>(tabela: string, filtr: string, zmiany: Wiersz): Promise<T[]> {
  return zapytanie<T[]>("PATCH", `/rest/v1/${tabela}?${filtr}`, zmiany, "return=representation");
}

/** Usuwa wiersze pasujące do filtra PostgREST (np. `id=eq.UUID`). Pusty filtr jest odrzucany. */
export async function usun(tabela: string, filtr: string): Promise<void> {
  if (!filtr) throw new Error("usun: wymagany filtr");
  await zapytanie<null>("DELETE", `/rest/v1/${tabela}?${filtr}`);
}

/** Usuwa wiersze i nie przerywa sprzątania, gdy baza odmówi (np. klucz obcy); zwraca, czy się udało. */
export async function sprobujUsunac(tabela: string, filtr: string): Promise<boolean> {
  try {
    await usun(tabela, filtr);
    return true;
  } catch {
    return false;
  }
}

/** Wywołanie RPC (funkcji SQL) kluczem service_role. */
export async function rpc<T = unknown>(funkcja: string, argumenty: Wiersz = {}): Promise<T> {
  return zapytanie<T>("POST", `/rest/v1/rpc/${funkcja}`, argumenty);
}

/** Unikalny napis do nazw danych testu: prefiks + znacznik czasu + losowy sufiks. */
export function unikalny(prefiks: string): string {
  return `${prefiks} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Identyfikator smaku po slugu z migracji (smietanka, czekolada, truskawka, pistacja, mango, …). */
export async function idSmaku(slug: string): Promise<string> {
  const [smak] = await pobierz<{ id: string }>("flavors", `select=id&slug=eq.${encodeURIComponent(slug)}`);
  if (!smak) throw new Error(`Brak smaku o slugu ${slug}`);
  return smak.id;
}

// ---------------------------------------------------------------------------------------------------
// Konta testowe spoza seeda (Auth admin API).
// ---------------------------------------------------------------------------------------------------

export interface KontoTestowe extends Konto {
  id: string;
}

const PANELE: Record<string, { panel: string; etykieta: string }> = {
  admin: { panel: "/admin", etykieta: "ADMINISTRATOR" },
  production_manager: { panel: "/production", etykieta: "PRODUKCJA" },
  warehouse: { panel: "/warehouse", etykieta: "MAGAZYN" },
  logistics: { panel: "/logistics", etykieta: "LOGISTYKA" },
  driver: { panel: "/logistics", etykieta: "KIEROWCA" },
  pos_leader: { panel: "/pos", etykieta: "PUNKT SPRZEDAŻY" },
  b2b_client: { panel: "/b2b", etykieta: "KLIENT B2B" },
};

/**
 * Zakłada potwierdzone konto w lokalnym Auth (hasło `HASLO_TESTOWE`), opcjonalnie z rolą w
 * `user_roles`. Profil tworzy trigger `on_auth_user_created`; jego alert „Nowa rejestracja” od razu
 * zamykamy, żeby nie zmieniał alertów innych testów (konto bez roli zostawia alert otwarty tylko,
 * gdy `zostawAlert`).
 */
export async function zalozKonto(
  opcje: { prefiks: string; rola: Konto["rola"]; zostawAlert?: boolean },
): Promise<KontoTestowe> {
  const znacznik = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const email = `${opcje.prefiks}-${znacznik}@example.test`;
  const imie = `Seed Test ${opcje.prefiks} ${znacznik}`;
  // N18 (ADR-043 pkt 3 i 8): zgoda na adres przed założeniem i stan „hasło własne” po nim.
  await rpc("konto_zgoda_zalozenia", { _email: email });
  const uzytkownik = await zapytanie<{ id: string }>("POST", "/auth/v1/admin/users", {
    email,
    password: HASLO_TESTOWE,
    email_confirm: true,
    user_metadata: { name: imie },
  });
  await rpc("haslo_zakoncz_zmiane", { _user_id: uzytkownik.id });
  if (opcje.rola) {
    await wstaw("user_roles", { user_id: uzytkownik.id, role: opcje.rola });
  }
  if (!opcje.zostawAlert) {
    await aktualizuj("alerts", `message=like.*${encodeURIComponent(email)}*&is_resolved=eq.false`, {
      is_resolved: true,
    });
  }
  const panel = opcje.rola ? PANELE[opcje.rola] : { panel: "/oczekiwanie", etykieta: null };
  return { id: uzytkownik.id, rola: opcje.rola, email, imie, panel: panel.panel, etykieta: panel.etykieta };
}

/** Usuwa konto testowe (rola, profil i użytkownik Auth); błędy sprzątania pomija. */
export async function usunKonto(id: string): Promise<void> {
  await sprobujUsunac("user_roles", `user_id=eq.${id}`);
  await sprobujUsunac("profiles", `user_id=eq.${id}`);
  try {
    await zapytanie<null>("DELETE", `/auth/v1/admin/users/${id}`);
  } catch {
    // sprzątanie: konto mogło już zniknąć albo mieć zależności
  }
}

// ---------------------------------------------------------------------------------------------------
// F-02..F-05: pulpit, użytkownicy, smaki, lokalizacje.
// ---------------------------------------------------------------------------------------------------

/** Wzorzec RegExp dopasowujący napis dosłownie (kropki w e-mailach, nawiasy w nazwach). */
export function wzorzecDoslowny(tekst: string, flagi = ""): RegExp {
  return new RegExp(tekst.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flagi);
}

/** Filtr PostgREST `kolumna=in.(…)` dla listy identyfikatorów. */
function filtrIn(kolumna: string, ids: string[]): string {
  return `${kolumna}=in.(${ids.join(",")})`;
}

/** F-02/K1: zamówienia B2B w statusie `submitted` (klient B2B z seeda), zwraca ich id. */
export async function zalozZamowieniaZlozone(ile: number, notatka: string): Promise<string[]> {
  const wiersze = Array.from({ length: ile }, (_, i) => ({
    client_id: UZYTKOWNICY_SEEDA.b2b_client,
    status: "submitted",
    notes: `${notatka} #${i + 1}`,
  }));
  const zalozone = await wstaw<{ id: string }>("b2b_orders", wiersze);
  return zalozone.map((z) => z.id);
}

/** Usuwa zamówienia B2B testu (pozycje i rezerwacje kaskadowo albo wcześniej). */
export async function usunZamowieniaB2B(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await sprobujUsunac("b2b_reservations", filtrIn("order_id", ids));
  await sprobujUsunac("b2b_order_items", filtrIn("order_id", ids));
  await sprobujUsunac("b2b_orders", filtrIn("id", ids));
}

/** F-02/K3: nierozwiązany alert z unikalną treścią. */
export async function zalozAlertTestowy(
  opcje: { tresc: string; typ?: "error" | "warning" | "info" },
): Promise<string> {
  const [alert] = await wstaw<{ id: string }>("alerts", {
    type: opcje.typ ?? "warning",
    message: opcje.tresc,
    location: "E2E",
    is_resolved: false,
  });
  return alert.id;
}

/**
 * F-02/K4: zamyka wszystkie nierozwiązane alerty i zwraca ich id; po teście `przywrocAlerty`
 * z dokładnie tą listą.
 */
export async function zamknijOtwarteAlerty(): Promise<string[]> {
  const otwarte = await pobierz<{ id: string }>("alerts", "select=id&is_resolved=eq.false");
  const ids = otwarte.map((a) => a.id);
  if (ids.length > 0) {
    await aktualizuj("alerts", filtrIn("id", ids), { is_resolved: true });
  }
  return ids;
}

/** Przywraca `is_resolved=false` alertom o podanych id. */
export async function przywrocAlerty(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await aktualizuj("alerts", filtrIn("id", ids), { is_resolved: false });
}

/** Wiersz `user_roles` do przywrócenia po teście. */
export interface RolaUzytkownika extends Wiersz {
  id: string;
  user_id: string;
  role: string;
  assigned_by: string | null;
  created_at: string;
}

/**
 * F-03/K4: odbiera rolę admin wszystkim poza wskazanym kontem (zostaje jedynym administratorem;
 * od N17, W-89/K5, licznik ostatniego administratora liczy tylko admin). Zwraca usunięte wiersze do
 * `przywrocRole`.
 */
export async function zostawJedynegoAdmina(userId: string): Promise<RolaUzytkownika[]> {
  const inni = await pobierz<RolaUzytkownika>(
    "user_roles",
    `select=id,user_id,role,assigned_by,created_at&role=eq.admin&user_id=neq.${userId}`,
  );
  if (inni.length > 0) {
    await usun("user_roles", filtrIn("id", inni.map((r) => r.id)));
  }
  return inni;
}

/** Przywraca wiersze `user_roles` zapisane przez `zostawJedynegoAdmina`. */
export async function przywrocRole(wiersze: RolaUzytkownika[]): Promise<void> {
  if (wiersze.length === 0) return;
  await wstaw("user_roles", wiersze);
}

/** Slug jak `toSlug` w src/hooks/useAdmin.ts (tu tylko ASCII z `unikalny`). */
function slugTestowy(nazwa: string): string {
  return nazwa
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export type SmakTestowy = { id: string; name: string };

/** Smak spoza seeda z unikalną nazwą (domyślnie aktywny i dostępny B2B). */
export async function zalozSmakTestowy(
  opcje: { prefiks: string; b2b?: boolean; aktywny?: boolean },
): Promise<SmakTestowy> {
  const name = unikalny(opcje.prefiks);
  const [smak] = await wstaw<SmakTestowy>("flavors", {
    name,
    slug: slugTestowy(name),
    category: "Klasyczne",
    price: 50,
    is_active: opcje.aktywny ?? true,
    is_b2b_available: opcje.b2b ?? true,
  });
  return { id: smak.id, name: smak.name };
}

/** Partia produkcyjna smaku testowego (bez ruchu magazynowego); zwraca id partii. */
export async function zalozPartieTestowa(flavorId: string): Promise<string> {
  const [partia] = await wstaw<{ id: string }>("production_batches", {
    batch_number: unikalny("E2E-PARTIA").replace(/\s+/g, "-"),
    flavor_id: flavorId,
    quantity: 1,
    produced_by: UZYTKOWNICY_SEEDA.production_manager,
  });
  return partia.id;
}

/**
 * Usuwa smak testowy razem z jego partiami i ruchami. Gdy baza odmówi (klucze obce z innych
 * tabel), wyłącza smak (`is_active=false`, `is_b2b_available=false`).
 */
export async function usunSmakTestowy(flavorId: string): Promise<void> {
  const partie = await pobierz<{ id: string }>("production_batches", `select=id&flavor_id=eq.${flavorId}`);
  const idsPartii = partie.map((p) => p.id);
  if (idsPartii.length > 0) {
    await sprobujUsunac("inventory_moves", filtrIn("batch_id", idsPartii));
    await sprobujUsunac("production_batches", filtrIn("id", idsPartii));
  }
  if (!(await sprobujUsunac("flavors", `id=eq.${flavorId}`))) {
    await aktualizuj("flavors", `id=eq.${flavorId}`, { is_active: false, is_b2b_available: false });
  }
}

/** Usuwa smaki o podanej nazwie (sprzątanie po teście, w którym smak nie powinien powstać). */
export async function usunSmakiONazwie(nazwa: string): Promise<void> {
  const smaki = await pobierz<{ id: string }>("flavors", `select=id&name=eq.${encodeURIComponent(nazwa)}`);
  for (const s of smaki) await usunSmakTestowy(s.id);
}

export type LokalizacjaTestowa = { id: string; name: string };

/** Lokalizacja spoza seeda z unikalną nazwą (domyślnie punkt sprzedaży bez lidera). */
export async function zalozLokalizacjeTestowa(
  opcje: { prefiks: string; typ?: string; liderId?: string | null },
): Promise<LokalizacjaTestowa> {
  const name = unikalny(opcje.prefiks);
  const [lok] = await wstaw<LokalizacjaTestowa>("pos_locations", {
    name,
    address: "ul. Testowa E2E 1, 00-001 Testowo",
    type: opcje.typ ?? "pos",
    leader_id: opcje.liderId ?? null,
  });
  return { id: lok.id, name: lok.name };
}

/** F-05/K1: ruch magazynowy (korekta przyjęcia) do lokalizacji; zwraca id ruchu. */
export async function zalozRuchPrzyjecia(lokalizacjaId: string, partiaId: string): Promise<string> {
  const [ruch] = await wstaw<{ id: string }>("inventory_moves", {
    batch_id: partiaId,
    from_location: null,
    to_location: lokalizacjaId,
    quantity: 1,
    type: "correction",
    notes: "E2E F-05: ruch blokujący usunięcie",
    created_by: UZYTKOWNICY_SEEDA.admin,
  });
  return ruch.id;
}

/** Usuwa lokalizację testową z zależnościami założonymi w testach (ruchy, pracownicy, stany). */
export async function usunLokalizacjeTestowa(lokalizacjaId: string): Promise<void> {
  await sprobujUsunac("inventory_moves", `to_location=eq.${lokalizacjaId}`);
  await sprobujUsunac("inventory_moves", `from_location=eq.${lokalizacjaId}`);
  await sprobujUsunac("point_employees", `location_id=eq.${lokalizacjaId}`);
  await sprobujUsunac("location_stocks", `location_id=eq.${lokalizacjaId}`);
  await sprobujUsunac("pos_locations", `id=eq.${lokalizacjaId}`);
}

/** Usuwa lokalizacje o podanej nazwie (sprzątanie po teście, w którym nie powinny powstać). */
export async function usunLokalizacjeONazwie(nazwa: string): Promise<void> {
  const lokalizacje = await pobierz<{ id: string }>("pos_locations", `select=id&name=eq.${encodeURIComponent(nazwa)}`);
  for (const l of lokalizacje) await usunLokalizacjeTestowa(l.id);
}

// ---------------------------------------------------------------------------------------------------
// F-06..F-09: konfiguracja POS i magazyn suchy, mroźnia i stan, korekty i dziennik, zamówienia B2B.
// ---------------------------------------------------------------------------------------------------

const DOBA_MS_F06_F09 = 24 * 3600 * 1000;

/** Znacznik do nazw i slugów: czas + losowy sufiks (ASCII). */
function znacznikF06F09(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export interface SmakMrozni {
  id: string;
  nazwa: string;
  /** Partia z ruchem `production` do Mroźni Centralnej albo null, gdy smak bez stanu. */
  partiaId: string | null;
  numerPartii: string | null;
}

/**
 * Smak testowy z unikalną nazwą i (gdy `pelne > 0`) partią z ruchem `production` do Mroźni
 * Centralnej, jak seed w sekcji 5. Partia sprzed 3 dni: bez ostrzeżenia o dojrzewaniu w katalogu.
 */
export async function zalozSmakMrozni(opcje: {
  prefiks: string;
  pelne?: number;
  b2bWidoczne?: number;
  b2b?: boolean;
  aktywny?: boolean;
}): Promise<SmakMrozni> {
  const znacznik = znacznikF06F09();
  const nazwa = `${opcje.prefiks} ${znacznik}`;
  const [smak] = await wstaw<{ id: string }>("flavors", {
    slug: `e2e-f0609-${znacznik}`,
    name: nazwa,
    category: "Klasyczne",
    color: "#E0F2FE",
    price: 40,
    is_active: opcje.aktywny ?? true,
    is_b2b_available: opcje.b2b ?? false,
    b2b_visible_qty: opcje.b2bWidoczne ?? 0,
  });
  const pelne = opcje.pelne ?? 0;
  if (pelne <= 0) return { id: smak.id, nazwa, partiaId: null, numerPartii: null };

  const numerPartii = `E2E-F0609-${znacznik.toUpperCase()}`;
  const produkcja = new Date(Date.now() - 3 * DOBA_MS_F06_F09).toISOString();
  const [partia] = await wstaw<{ id: string }>("production_batches", {
    batch_number: numerPartii,
    flavor_id: smak.id,
    quantity: pelne,
    production_date: produkcja,
    produced_by: UZYTKOWNICY_SEEDA.production_manager,
    created_at: produkcja,
    status: "active",
  });
  await wstaw("inventory_moves", {
    batch_id: partia.id,
    from_location: null,
    to_location: MROZNIA_ID,
    quantity: pelne,
    type: "production",
    batch_type: "full",
    weight_net_total: pelne * 4000,
    created_by: UZYTKOWNICY_SEEDA.production_manager,
    notes: `E2E: partia testowa ${numerPartii}`,
    created_at: produkcja,
  });
  return { id: smak.id, nazwa, partiaId: partia.id, numerPartii };
}

/** Ruch `transfer` partii z Mroźni Centralnej do lokalizacji (np. auta testowego). */
export async function wydajZMrozni(partiaId: string, doLokalizacji: string, ilosc: number): Promise<void> {
  await wstaw("inventory_moves", {
    batch_id: partiaId,
    from_location: MROZNIA_ID,
    to_location: doLokalizacji,
    quantity: ilosc,
    type: "transfer",
    batch_type: "full",
    created_by: UZYTKOWNICY_SEEDA.warehouse,
    notes: "E2E: wydanie testowe z mroźni",
  });
}

/** Ruchy magazynowe partii (dziennik), od najstarszego. */
export async function ruchyPartii(partiaId: string): Promise<Wiersz[]> {
  return pobierz("inventory_moves", `select=*&batch_id=eq.${partiaId}&order=created_at.asc`);
}

/** Stan PEŁNE smaku w Mroźni Centralnej z widoku freezer_summary (źródło zakładki „Mroźnia”). */
export async function pelneWMrozni(smakId: string): Promise<number> {
  const [wiersz] = await pobierz<{ total_full_qty: number | string }>(
    "freezer_summary",
    `select=total_full_qty&flavor_id=eq.${smakId}`,
  );
  return wiersz ? Number(wiersz.total_full_qty) : 0;
}

/** Nazwa lokalizacji (np. Mroźni Centralnej z migracji). */
export async function nazwaLokalizacji(id: string): Promise<string> {
  const [lok] = await pobierz<{ name: string }>("pos_locations", `select=name&id=eq.${id}`);
  if (!lok) throw new Error(`Brak lokalizacji ${id}`);
  return lok.name;
}

/**
 * Sprząta smak testowy: alerty z jego nazwą (korekty mroźni), ruchy, partie, smak. Gdy baza odmówi
 * usunięcia, smak zostaje wyłączony (is_active=false, is_b2b_available=false, b2b_visible_qty=0),
 * żeby nie pojawiał się w widokach operacyjnych innych testów.
 */
export async function usunSmakMrozni(smak: { id: string; nazwa: string }): Promise<void> {
  await sprobujUsunac("alerts", `message=like.*${encodeURIComponent(smak.nazwa)}*`);
  const partie = await pobierz<{ id: string }>("production_batches", `select=id&flavor_id=eq.${smak.id}`);
  let ruchyUsuniete = true;
  for (const p of partie) {
    ruchyUsuniete = (await sprobujUsunac("inventory_moves", `batch_id=eq.${p.id}`)) && ruchyUsuniete;
    ruchyUsuniete = (await sprobujUsunac("production_batches", `id=eq.${p.id}`)) && ruchyUsuniete;
  }
  const usuniety = ruchyUsuniete && (await sprobujUsunac("flavors", `id=eq.${smak.id}`));
  if (!usuniety) {
    await aktualizuj("flavors", `id=eq.${smak.id}`, {
      is_active: false,
      is_b2b_available: false,
      b2b_visible_qty: 0,
    }).catch(() => undefined);
  }
}

/**
 * Zamówienie B2B z pozycjami i rezerwacjami jak w seedzie (sekcja 6): rezerwacje aktywne tylko dla
 * `submitted`/`accepted` (chyba że `rezerwacje` mówi inaczej). Zwraca id zamówienia.
 */
export async function zalozZamowienieZRezerwacja(opcje: {
  klientId: string;
  status: string;
  pozycje: { smakId: string; ilosc: number }[];
  rezerwacje?: boolean;
}): Promise<string> {
  const [zamowienie] = await wstaw<{ id: string }>("b2b_orders", {
    client_id: opcje.klientId,
    status: opcje.status,
    delivery_date: new Date(Date.now() + DOBA_MS_F06_F09).toISOString().slice(0, 10),
    notes: "E2E F-06..F-09: zamówienie testowe",
  });
  await wstaw(
    "b2b_order_items",
    opcje.pozycje.map((p) => ({ order_id: zamowienie.id, flavor_id: p.smakId, quantity: p.ilosc, price: 40 })),
  );
  const aktywne = opcje.rezerwacje ?? ["submitted", "accepted"].includes(opcje.status);
  await wstaw(
    "b2b_reservations",
    opcje.pozycje.map((p) => ({ order_id: zamowienie.id, flavor_id: p.smakId, quantity: p.ilosc, is_active: aktywne })),
  );
  return zamowienie.id;
}

/** Usuwa zamówienie testowe (pozycje i rezerwacje); gdy baza odmówi, anuluje je. */
export async function usunZamowienieZRezerwacja(id: string): Promise<void> {
  await sprobujUsunac("b2b_reservations", `order_id=eq.${id}`);
  await sprobujUsunac("b2b_order_items", `order_id=eq.${id}`);
  if (!(await sprobujUsunac("b2b_orders", `id=eq.${id}`))) {
    await aktualizuj("b2b_orders", `id=eq.${id}`, { status: "cancelled" }).catch(() => undefined);
  }
}

export interface LokalizacjaF0609 {
  id: string;
  nazwa: string;
}

/** Lokalizacja testowa (punkt `pos` z liderem i pojemnością albo auto `truck`). */
export async function zalozLokalizacjeF0609(opcje: {
  prefiks: string;
  typ: "pos" | "truck";
  liderId?: string | null;
  witryna?: number;
  szafa?: number;
}): Promise<LokalizacjaF0609> {
  const nazwa = `${opcje.prefiks} ${znacznikF06F09()}`;
  const witryna = opcje.witryna ?? 0;
  const szafa = opcje.szafa ?? 0;
  const [lok] = await wstaw<{ id: string }>("pos_locations", {
    name: nazwa,
    address: "ul. Testowa E2E 6, 00-001 Testowo",
    type: opcje.typ,
    leader_id: opcje.liderId ?? null,
    has_display_case: witryna > 0,
    has_pos_freezer: szafa > 0,
    display_capacity: witryna,
    freezer_capacity: szafa,
  });
  return { id: lok.id, nazwa };
}

/**
 * Usuwa lokalizację testową z danymi testu (inwentaryzacje i raporty suche kasują się kaskadą,
 * ruchy usuwa najpierw `usunSmakMrozni`); gdy baza odmówi, zdejmuje lidera.
 */
export async function usunLokalizacjeF0609(id: string): Promise<void> {
  await sprobujUsunac("dry_stock_reports", `location_id=eq.${id}`);
  await sprobujUsunac("pos_inventories", `location_id=eq.${id}`);
  if (!(await sprobujUsunac("pos_locations", `id=eq.${id}`))) {
    await aktualizuj("pos_locations", `id=eq.${id}`, { leader_id: null }).catch(() => undefined);
  }
}

/** Inwentaryzacja punktu z liczbą pustych kuwet (wpływa na zajętość w pos_location_summary). */
export async function wstawInwentaryzacjeZPustymi(lokalizacjaId: string, autorId: string, puste: number): Promise<void> {
  await wstaw("pos_inventories", {
    location_id: lokalizacjaId,
    created_by: autorId,
    empty_containers_qty: puste,
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  });
}

export interface ProduktSuchy {
  id: string;
  nazwa: string;
}

/** Produkt suchy testowy (dry_products) z unikalną nazwą. */
export async function zalozProduktSuchy(opcje: { prefiks: string; aktywny: boolean; optimum?: number }): Promise<ProduktSuchy> {
  const nazwa = `${opcje.prefiks} ${znacznikF06F09()}`;
  const [produkt] = await wstaw<{ id: string }>("dry_products", {
    name: nazwa,
    optimal_qty: opcje.optimum ?? 5,
    is_active: opcje.aktywny,
  });
  return { id: produkt.id, nazwa };
}

/** Usuwa produkt suchy testowy; gdy baza odmówi, wyłącza go. */
export async function usunProduktSuchy(id: string): Promise<void> {
  await sprobujUsunac("pos_dry_optimal_levels", `dry_product_id=eq.${id}`);
  await sprobujUsunac("dry_stock_report_items", `product_id=eq.${id}`);
  if (!(await sprobujUsunac("dry_products", `id=eq.${id}`))) {
    await aktualizuj("dry_products", `id=eq.${id}`, { is_active: false }).catch(() => undefined);
  }
}

/** Raport magazynu suchego punktu (dry_stock_reports z pozycjami) z datą `godzinTemu`. */
export async function wstawRaportSuchy(opcje: {
  lokalizacjaId: string;
  autorId: string;
  godzinTemu: number;
  pozycje: { produktId: string; obecnie: number; optimum: number }[];
}): Promise<string> {
  const [raport] = await wstaw<{ id: string }>("dry_stock_reports", {
    location_id: opcje.lokalizacjaId,
    created_by: opcje.autorId,
    created_at: new Date(Date.now() - opcje.godzinTemu * 3600 * 1000).toISOString(),
  });
  await wstaw(
    "dry_stock_report_items",
    opcje.pozycje.map((p) => ({
      report_id: raport.id,
      product_id: p.produktId,
      current_qty: p.obecnie,
      optimal_qty: p.optimum,
      shortage_qty: Math.max(0, p.optimum - p.obecnie),
    })),
  );
  return raport.id;
}

// ---------------------------------------------------------------------------------------------------
// F-10..F-13: alokacje, zapotrzebowania i stan POS, blokada partii, trasy i porządkowanie.
// ---------------------------------------------------------------------------------------------------

const DOBA_MS_F10_F13 = 24 * 3600 * 1000;

/** Chwila sprzed `dni` dni (ułamki dozwolone), jako ISO do kolumn timestamptz. */
export function momentDniTemu(dni: number): string {
  return new Date(Date.now() - dni * DOBA_MS_F10_F13).toISOString();
}

/** Alokacja klienta B2B (b2b_allocations); zwraca id. */
export async function wstawAlokacjeKlienta(
  klientId: string,
  smakId: string,
  limit: number,
  okres: "weekly" | "monthly",
): Promise<string> {
  const [wiersz] = await wstaw<{ id: string }>("b2b_allocations", {
    client_id: klientId,
    flavor_id: smakId,
    max_quantity: limit,
    period: okres,
  });
  return wiersz.id;
}

/**
 * Zamówienie B2B klienta testowego z pozycjami, wprost w tabelach (bez RPC i bez rezerwacji, więc
 * nie zmienia dostępności mroźni). Zwraca id zamówienia.
 */
export async function wstawZamowienieKlienta(opcje: {
  klientId: string;
  status: string;
  pozycje: { smakId: string; ilosc: number }[];
  notatka?: string;
  utworzono?: string;
}): Promise<string> {
  const [zamowienie] = await wstaw<{ id: string }>("b2b_orders", {
    client_id: opcje.klientId,
    status: opcje.status,
    delivery_date: new Date(Date.now() + DOBA_MS_F10_F13).toISOString().slice(0, 10),
    notes: opcje.notatka ?? null,
    ...(opcje.utworzono ? { created_at: opcje.utworzono, updated_at: opcje.utworzono } : {}),
  });
  if (opcje.pozycje.length > 0) {
    await wstaw(
      "b2b_order_items",
      opcje.pozycje.map((p) => ({ order_id: zamowienie.id, flavor_id: p.smakId, quantity: p.ilosc, price: 0 })),
    );
  }
  return zamowienie.id;
}

/** Dostępność smaku w katalogu B2B z RPC get_b2b_availability (to samo źródło, co ekran klienta). */
export async function dostepnaIloscB2B(smakId: string): Promise<number> {
  const wiersze = await rpc<{ flavor_id: string; available_qty: number | string }[]>("get_b2b_availability");
  const wiersz = wiersze.find((w) => w.flavor_id === smakId);
  return wiersz ? Number(wiersz.available_qty) : 0;
}

/** Usuwa klienta B2B testowego razem z jego alokacjami i zamówieniami (pozycje kasują się kaskadą). */
export async function usunKlientaB2BzDanymi(klientId: string): Promise<void> {
  await sprobujUsunac("b2b_allocations", `client_id=eq.${klientId}`);
  await sprobujUsunac("b2b_orders", `client_id=eq.${klientId}`);
  await usunKonto(klientId);
}

/** Punkt sprzedaży testowy (pos_locations, typ `pos`, bez lidera i bez konfiguracji); zwraca id. */
export async function zalozPunktStanuPos(nazwa: string): Promise<string> {
  const [punkt] = await wstaw<{ id: string }>("pos_locations", {
    name: nazwa,
    address: `${nazwa}, ul. Testowa 99, 00-001 Testowo`,
    type: "pos",
  });
  return punkt.id;
}

/** Inwentaryzacja punktu z datą `utworzono` (pos_inventories, bez pozycji); zwraca id. */
export async function wstawInwentaryzacjePunktu(lokalizacjaId: string, utworzono: string): Promise<string> {
  const [inwentaryzacja] = await wstaw<{ id: string }>("pos_inventories", {
    location_id: lokalizacjaId,
    created_by: UZYTKOWNICY_SEEDA.admin,
    empty_containers_qty: 0,
    created_at: utworzono,
  });
  return inwentaryzacja.id;
}

/** Zapotrzebowanie punktu (pos_requests) z jedną pozycją smaku; zwraca id. */
export async function wstawZapotrzebowaniePunktu(opcje: {
  lokalizacjaId: string;
  status: string;
  smakId: string;
  ilosc: number;
  notatka?: string;
  utworzono?: string;
}): Promise<string> {
  const [zapotrzebowanie] = await wstaw<{ id: string }>("pos_requests", {
    location_id: opcje.lokalizacjaId,
    created_by: UZYTKOWNICY_SEEDA.pos_leader,
    status: opcje.status,
    notes: opcje.notatka ?? null,
    ...(opcje.utworzono ? { created_at: opcje.utworzono } : {}),
  });
  await wstaw("pos_request_items", { request_id: zapotrzebowanie.id, flavor_id: opcje.smakId, quantity: opcje.ilosc });
  return zapotrzebowanie.id;
}

/** Usuwa punkt testowy z jego zapotrzebowaniami i inwentaryzacjami. */
export async function usunPunktStanuPos(lokalizacjaId: string): Promise<void> {
  await sprobujUsunac("pos_requests", `location_id=eq.${lokalizacjaId}`);
  await sprobujUsunac("pos_inventories", `location_id=eq.${lokalizacjaId}`);
  await sprobujUsunac("pos_locations", `id=eq.${lokalizacjaId}`);
}

export interface PartiaDoBlokady {
  smakId: string;
  smakNazwa: string;
  partiaId: string;
  numer: string;
  ilosc: number;
}

/**
 * Aktywna partia w Mroźni Centralnej na własnym smaku testowym (jak seed, sekcja 5: partia i ruch
 * `production`). Własny smak: partia nie zmienia stanów smaków z seeda i nie koliduje z unikalnością
 * (smak, dzień produkcji). Data produkcji 3 dni temu, więc bez ostrzeżenia o dojrzewaniu.
 */
export async function zalozPartieDoBlokady(prefiks: string, ilosc = 3): Promise<PartiaDoBlokady> {
  const znacznik = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const smakNazwa = `${prefiks} ${znacznik}`;
  const [smak] = await wstaw<{ id: string }>("flavors", {
    slug: `e2e-${prefiks.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${znacznik}`,
    name: smakNazwa,
    category: "Klasyczne",
    is_active: true,
    is_b2b_available: false,
    price: 0,
  });
  const numer = `E2E-${znacznik.toUpperCase()}`;
  const produkcja = momentDniTemu(3);
  const [partia] = await wstaw<{ id: string }>("production_batches", {
    batch_number: numer,
    flavor_id: smak.id,
    quantity: ilosc,
    production_date: produkcja,
    produced_by: UZYTKOWNICY_SEEDA.production_manager,
    created_at: produkcja,
    status: "active",
  });
  await wstaw("inventory_moves", {
    batch_id: partia.id,
    from_location: null,
    to_location: MROZNIA_ID,
    quantity: ilosc,
    type: "production",
    batch_type: "full",
    weight_net_total: ilosc * 4000,
    created_by: UZYTKOWNICY_SEEDA.production_manager,
    notes: `E2E: partia testowa ${numer}`,
    created_at: produkcja,
  });
  return { smakId: smak.id, smakNazwa, partiaId: partia.id, numer, ilosc };
}

/** Alerty dotyczące partii testowej (np. „Zablokowano partię …”). */
export async function alertyPartii(numer: string): Promise<{ id: string; message: string; is_resolved: boolean }[]> {
  return pobierz<{ id: string; message: string; is_resolved: boolean }>(
    "alerts",
    `select=id,message,is_resolved&message=like.*${encodeURIComponent(numer)}*`,
  );
}

/**
 * Druga aktywna partia tego samego smaku testowego w Mroźni Centralnej, wyprodukowana `dniTemu` dni
 * temu (inny dzień niż partia główna: unikalność smak + dzień produkcji). Zwraca numer partii.
 */
export async function dolozPartieSmaku(partia: PartiaDoBlokady, ilosc: number, dniTemu: number): Promise<string> {
  const numer = `${partia.numer}-B`;
  const produkcja = momentDniTemu(dniTemu);
  const [druga] = await wstaw<{ id: string }>("production_batches", {
    batch_number: numer,
    flavor_id: partia.smakId,
    quantity: ilosc,
    production_date: produkcja,
    produced_by: UZYTKOWNICY_SEEDA.production_manager,
    created_at: produkcja,
    status: "active",
  });
  await wstaw("inventory_moves", {
    batch_id: druga.id,
    from_location: null,
    to_location: MROZNIA_ID,
    quantity: ilosc,
    type: "production",
    batch_type: "full",
    weight_net_total: ilosc * 4000,
    created_by: UZYTKOWNICY_SEEDA.production_manager,
    notes: `E2E: partia testowa ${numer}`,
    created_at: produkcja,
  });
  return numer;
}

/**
 * Sprząta partie smaku testowego: alerty z ich numerami, ruchy, partie i smak. Gdy baza nie pozwoli
 * usunąć ruchów albo partii, partie zostają zablokowane, a smak wyłączony (is_active=false), żeby nie
 * pojawiały się w widokach operacyjnych innych testów.
 */
export async function usunPartieDoBlokady(partia: PartiaDoBlokady): Promise<void> {
  const partie = await pobierz<{ id: string; batch_number: string }>(
    "production_batches",
    `select=id,batch_number&flavor_id=eq.${partia.smakId}`,
  ).catch(() => [{ id: partia.partiaId, batch_number: partia.numer }]);
  let wszystkieUsuniete = true;
  for (const p of partie) {
    await sprobujUsunac("alerts", `message=like.*${encodeURIComponent(p.batch_number)}*`);
    await sprobujUsunac("inventory_moves", `batch_id=eq.${p.id}`);
    if (!(await sprobujUsunac("production_batches", `id=eq.${p.id}`))) {
      wszystkieUsuniete = false;
      await aktualizuj("production_batches", `id=eq.${p.id}`, {
        status: "blocked",
        blocked_by: UZYTKOWNICY_SEEDA.admin,
        blocked_at: new Date().toISOString(),
      }).catch(() => undefined);
    }
  }
  const smakUsuniety = wszystkieUsuniete && (await sprobujUsunac("flavors", `id=eq.${partia.smakId}`));
  if (!smakUsuniety) {
    await aktualizuj("flavors", `id=eq.${partia.smakId}`, { is_active: false }).catch(() => undefined);
  }
}

/**
 * Trasa dostawy testowa (delivery_points) do Punktu Testowego Park z seeda. Kierowca: `kierowcaId`,
 * konto kierowcy założone w teście (`zalozKonto({ rola: "driver" })`), inne niż konto admina, którym
 * test się loguje. Celowo (W-73/K6, issue #147): dawniej `driver_id = admin`, więc archiwizacja
 * przechodziła przez politykę „Drivers can update own deliveries” i test nie wykrywał błędu zapisu
 * zarządu dla tras innych kierowców. Konto kierowcy z seeda nie dostaje cudzych punktów na swoją trasę.
 * `archiwalna`: wstawiona od razu jako zarchiwizowana (trigger guard_archive_columns pilnuje tylko
 * UPDATE). Zwraca id.
 */
export async function wstawTraseFikstury(opcje: {
  nazwa: string;
  status: "pending" | "delivered";
  kierowcaId: string;
  archiwalna?: boolean;
  utworzono?: string;
}): Promise<string> {
  const dostarczona = opcje.status === "delivered";
  const [punkt] = await wstaw<{ id: string }>("delivery_points", {
    driver_id: opcje.kierowcaId,
    location_id: LOKALIZACJE_SEEDA.park,
    name: opcje.nazwa,
    address: "ul. Testowa 3, 00-001 Testowo",
    status: opcje.status,
    delivery_date: new Date(Date.now() - DOBA_MS_F10_F13).toISOString().slice(0, 10),
    delivered_at: dostarczona ? momentDniTemu(1) : null,
    recipient_confirmed: false,
    ...(opcje.utworzono ? { created_at: opcje.utworzono } : {}),
    ...(opcje.archiwalna
      ? { archived_at: momentDniTemu(0.5), archived_by: UZYTKOWNICY_SEEDA.admin, archive_reason: "E2E: trasa testowa w archiwum" }
      : {}),
  });
  return punkt.id;
}

/** Usuwa trasy testowe (pozycje dostaw kasują się kaskadą). */
export async function usunTrasyFikstury(ids: string[]): Promise<void> {
  for (const id of ids) {
    await sprobujUsunac("delivery_points", `id=eq.${id}`);
  }
}
