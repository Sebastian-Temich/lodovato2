import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HASLO_TESTOWE, KONTA, type Konto } from "./konta";
import { dzisWarszawa } from "../../src/lib/dataLokalna";

// Dane spoza seeda dla testów e2e/pos-b2b/ (issue #14, T7; karty F-20..F-26). Każdy test zakłada
// własną „scenę” (konto, punkt, dostawy, zamówienia) kluczem service_role lokalnego Supabase i po
// sobie ją usuwa (`sprzatnij`), więc testy są niezależne od kolejności i nie zmieniają danych seeda,
// z których korzystają inne specyfikacje. Seed (supabase/seed.sql) i konta.ts zostają bez zmian.
//
// Adres i klucz daje job CI e2e z `supabase status` (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY); klucz
// zostaje w procesie testów, nie trafia do przeglądarki. Dane wyłącznie syntetyczne, @example.test.

/** Identyfikatory z supabase/seed.sql (T2, #8), których używają testy. */
export const SEED = {
  liderRynku: "a0000000-0000-4000-8000-000000000007",
  klientB2b: "a0000000-0000-4000-8000-000000000008",
  logistyk: "a0000000-0000-4000-8000-000000000005",
  kierowca: "a0000000-0000-4000-8000-000000000006",
  mroznia: "4e26573c-b007-4136-aea4-c2ba110dcda2",
  rynek: "b0000000-0000-4000-8000-000000000002",
  kawiarnia: "b0000000-0000-4000-8000-000000000004",
  auto1: "b0000000-0000-4000-8000-000000000005",
  /** LOD-2026-9001, Śmietanka, 10 dni (bez dojrzewania), w mroźni. */
  partiaSmietanka: "d0000000-0000-4000-8000-000000000001",
  /** LOD-2026-9003, Truskawka, 2 dni, w mroźni. */
  partiaTruskawka: "d0000000-0000-4000-8000-000000000003",
} as const;

// „Dziś” to dzień w Polsce (Europe/Warsaw), ta sama funkcja co w aplikacji i ta sama reguła co w
// seedzie od N8 (ADR-026 pkt 2).
export { dzisWarszawa };

function klientSerwisowy(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const klucz = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !klucz) {
    throw new Error("Brak SUPABASE_URL albo SUPABASE_SERVICE_ROLE_KEY (lokalny Supabase, job CI e2e)");
  }
  const host = new URL(url).hostname;
  if (!["127.0.0.1", "localhost"].includes(host)) {
    throw new Error(`SUPABASE_URL musi wskazywać lokalny Supabase (ADR-002), a jest: ${host}`);
  }
  return createClient(url, klucz, { auth: { persistSession: false, autoRefreshToken: false } });
}

function sprawdz<T>(wynik: { data: T | null; error: { message: string } | null }, opis: string): T {
  if (wynik.error) throw new Error(`Fikstura pos-b2b: ${opis}: ${wynik.error.message}`);
  if (wynik.data === null) throw new Error(`Fikstura pos-b2b: ${opis}: brak danych`);
  return wynik.data;
}

/** Scena testu: klient service_role i lista sprzątań wykonywanych w odwrotnej kolejności. */
export interface Scena {
  db: SupabaseClient;
  sprzatanie: { opis: string; akcja: () => Promise<void> }[];
}

export function nowaScena(): Scena {
  return { db: klientSerwisowy(), sprzatanie: [] };
}

/** Usuwa wszystko, co założyła scena (od ostatniego). Błędy zbiera i zgłasza na końcu. */
export async function sprzatnij(scena: Scena): Promise<void> {
  const bledy: string[] = [];
  for (const krok of [...scena.sprzatanie].reverse()) {
    try {
      await krok.akcja();
    } catch (e) {
      bledy.push(`${krok.opis}: ${(e as Error).message}`);
    }
  }
  scena.sprzatanie = [];
  if (bledy.length > 0) throw new Error(`Sprzątanie fikstury pos-b2b nie powiodło się: ${bledy.join("; ")}`);
}

async function usun(scena: Scena, tabela: string, kolumna: string, wartosc: string): Promise<void> {
  const { error } = await scena.db.from(tabela).delete().eq(kolumna, wartosc);
  if (error) throw new Error(`${tabela}.${kolumna}: ${error.message}`);
}

export async function idSmaku(scena: Scena, slug: string): Promise<string> {
  const smak = sprawdz(
    await scena.db.from("flavors").select("id").eq("slug", slug).single(),
    `smak ${slug}`,
  ) as { id: string };
  return smak.id;
}

// ---------------------------------------------------------------------------------------------------
// Konta i punkty
// ---------------------------------------------------------------------------------------------------

export interface KontoFikstury {
  konto: Konto;
  userId: string;
}

/**
 * Konto z rolą `pos_leader` albo `b2b_client` (hasło testowe seeda), do logowania przez /login
 * funkcją `zaloguj` z konta.ts. Alert „Nowa rejestracja” z triggera handle_new_user jest usuwany
 * od razu (nie zaśmieca pulpitu admina innych testów).
 */
export async function zalozKonto(
  scena: Scena,
  rola: "pos_leader" | "b2b_client",
): Promise<KontoFikstury> {
  const wzor = rola === "pos_leader" ? KONTA.pos_leader : KONTA.b2b_client;
  const email = `e2e-${rola === "pos_leader" ? "punkt" : "klient"}-${randomUUID().slice(0, 8)}@example.test`;
  const imie = rola === "pos_leader" ? "E2E Kierownik Punktu" : "E2E Klient Hurtowy";
  // N18 (ADR-043 pkt 3 i 8): zgoda na adres przed założeniem i stan „hasło własne” po nim.
  const zgoda = await scena.db.rpc("konto_zgoda_zalozenia", { _email: email });
  if (zgoda.error) throw new Error(`Fikstura pos-b2b: zgoda ${rola}: ${zgoda.error.message}`);
  const { data, error } = await scena.db.auth.admin.createUser({
    email,
    password: HASLO_TESTOWE,
    email_confirm: true,
    user_metadata: { name: imie },
  });
  if (error || !data.user) throw new Error(`Fikstura pos-b2b: konto ${rola}: ${error?.message ?? "brak"}`);
  const userId = data.user.id;
  scena.sprzatanie.push({
    opis: `konto ${rola}`,
    akcja: async () => {
      await usun(scena, "user_roles", "user_id", userId);
      const { error: bladUsuniecia } = await scena.db.auth.admin.deleteUser(userId);
      if (bladUsuniecia) throw new Error(bladUsuniecia.message);
      await scena.db.from("alerts").delete().like("message", `%(${email})%`);
    },
  });
  const stan = await scena.db.rpc("haslo_zakoncz_zmiane", { _user_id: userId });
  if (stan.error) throw new Error(`Fikstura pos-b2b: stan hasła ${rola}: ${stan.error.message}`);
  sprawdz(await scena.db.from("user_roles").insert({ user_id: userId, role: rola }).select("id"), "rola");
  await scena.db.from("alerts").delete().like("message", `%(${email})%`);
  return {
    konto: { rola, email, imie, panel: wzor.panel, etykieta: wzor.etykieta },
    userId,
  };
}

export interface Punkt {
  id: string;
  nazwa: string;
  adres: string;
}

/**
 * Lokalizacja z liderem: punkt sprzedaży (`pos`) albo punkt klienta hurtowego (`b2b_virtual`, jak
 * w seedzie i w panelu admina). Sprzątanie usuwa też wszystko, co testy i aplikacja zapisały dla tego
 * punktu: ruchy, inwentaryzacje, zapotrzebowania, dostawy, raporty suche i poziomy optymalne.
 */
export async function zalozPunkt(
  scena: Scena,
  liderId: string,
  typ: "pos" | "b2b_virtual" = "pos",
): Promise<Punkt> {
  const znacznik = randomUUID().slice(0, 8);
  const nazwa = `${typ === "pos" ? "Punkt E2E" : "Klient E2E"} ${znacznik}`;
  const adres = `ul. Testowa E2E ${znacznik}, 00-001 Testowo`;
  const wiersz = sprawdz(
    await scena.db
      .from("pos_locations")
      .insert({
        name: nazwa,
        address: adres,
        type: typ,
        leader_id: liderId,
        has_display_case: typ === "pos",
        has_pos_freezer: typ === "pos",
        display_capacity: typ === "pos" ? 10 : 0,
        freezer_capacity: typ === "pos" ? 10 : 0,
      })
      .select("id")
      .single(),
    `punkt ${typ}`,
  ) as { id: string };
  const id = wiersz.id;
  scena.sprzatanie.push({
    opis: `punkt ${nazwa}`,
    akcja: async () => {
      await usun(scena, "inventory_moves", "to_location", id);
      await usun(scena, "inventory_moves", "from_location", id);
      await usun(scena, "delivery_points", "location_id", id);
      await usun(scena, "transfer_orders", "recipient_id", id);
      await usun(scena, "pos_inventories", "location_id", id);
      await usun(scena, "pos_requests", "location_id", id);
      await usun(scena, "dry_stock_reports", "location_id", id);
      await usun(scena, "pos_classic_optimal_levels", "pos_id", id);
      await usun(scena, "pos_ice_optimal_levels", "pos_id", id);
      await usun(scena, "pos_dry_optimal_levels", "pos_id", id);
      await usun(scena, "pos_locations", "id", id);
    },
  });
  return { id, nazwa, adres };
}

/** Konto kierownika z własnym, pustym punktem sprzedaży (bez inwentaryzacji, dostaw i optimów). */
export async function zalozKierownikaZPunktem(scena: Scena): Promise<KontoFikstury & { punkt: Punkt }> {
  const kierownik = await zalozKonto(scena, "pos_leader");
  const punkt = await zalozPunkt(scena, kierownik.userId, "pos");
  return { ...kierownik, punkt };
}

// ---------------------------------------------------------------------------------------------------
// Punkt sprzedaży: inwentaryzacje, optima, zapotrzebowania, ruchy
// ---------------------------------------------------------------------------------------------------

export interface PozycjaInwentaryzacji {
  smak: string; // slug
  szafa: number; // kuwety
  gora?: number; // gramy
  dol?: number; // gramy
}

/** Inwentaryzacja punktu w modelu v2 (section = NULL), jak zapisuje submit_pos_inventory_v2. */
export async function dodajInwentaryzacje(
  scena: Scena,
  punktId: string,
  autorId: string,
  pozycje: PozycjaInwentaryzacji[],
  suche: { produktId: string; ilosc: number }[] = [],
): Promise<string> {
  const inw = sprawdz(
    await scena.db
      .from("pos_inventories")
      .insert({ location_id: punktId, created_by: autorId, empty_containers_qty: 0 })
      .select("id")
      .single(),
    "inwentaryzacja",
  ) as { id: string };
  for (const p of pozycje) {
    const smakId = await idSmaku(scena, p.smak);
    sprawdz(
      await scena.db
        .from("pos_inventory_items")
        .insert({
          inventory_id: inw.id,
          flavor_id: smakId,
          section: null,
          quantity: p.szafa,
          freezer_units: p.szafa,
          display_top_grams: p.gora ?? 0,
          display_bottom_grams: p.dol ?? 0,
        })
        .select("id"),
      `pozycja inwentaryzacji ${p.smak}`,
    );
  }
  for (const s of suche) {
    sprawdz(
      await scena.db
        .from("pos_inventory_dry_items")
        .insert({ inventory_id: inw.id, dry_product_id: s.produktId, quantity: s.ilosc })
        .select("id"),
      "pozycja sucha inwentaryzacji",
    );
  }
  return inw.id;
}

export async function dodajOptimumKlasyka(
  scena: Scena,
  punktId: string,
  klasyk: "cream" | "chocolate" | "strawberry",
  ilosc: number,
): Promise<void> {
  sprawdz(
    await scena.db
      .from("pos_classic_optimal_levels")
      .insert({ pos_id: punktId, classic_type: klasyk, optimal_qty: ilosc })
      .select("id"),
    `optimum klasyka ${klasyk}`,
  );
}

/** Ruch magazynowy (pełne kuwety). Ruchy do i z punktu fikstury usuwa też sprzątanie punktu. */
export async function dodajRuch(
  scena: Scena,
  ruch: {
    partiaId: string;
    z: string | null;
    do: string | null;
    ilosc: number;
    typ: "transfer" | "delivery" | "correction";
    autorId: string;
    uwagi: string;
  },
): Promise<string> {
  const wiersz = sprawdz(
    await scena.db
      .from("inventory_moves")
      .insert({
        batch_id: ruch.partiaId,
        from_location: ruch.z,
        to_location: ruch.do,
        quantity: ruch.ilosc,
        type: ruch.typ,
        batch_type: "full",
        created_by: ruch.autorId,
        notes: ruch.uwagi,
      })
      .select("id")
      .single(),
    `ruch ${ruch.typ}`,
  ) as { id: string };
  scena.sprzatanie.push({
    opis: `ruch ${ruch.typ}`,
    akcja: () => usun(scena, "inventory_moves", "id", wiersz.id),
  });
  return wiersz.id;
}

export async function dodajZapotrzebowanie(
  scena: Scena,
  punktId: string,
  autorId: string,
  status: "submitted" | "in_route",
  uwagi: string,
): Promise<string> {
  const wiersz = sprawdz(
    await scena.db
      .from("pos_requests")
      .insert({ location_id: punktId, created_by: autorId, status, notes: uwagi })
      .select("id")
      .single(),
    "zapotrzebowanie",
  ) as { id: string };
  scena.sprzatanie.push({
    opis: "zapotrzebowanie",
    akcja: () => usun(scena, "pos_requests", "id", wiersz.id),
  });
  return wiersz.id;
}

// ---------------------------------------------------------------------------------------------------
// Dostawy
// ---------------------------------------------------------------------------------------------------

export interface Dostawa {
  dostawaId: string;
  zlecenieId: string;
}

/**
 * Zlecenie wydania (transfer_orders) z pozycją i punkt dostawy (delivery_points, delivery_items) do
 * `punkt`, powiązane z zamówieniem `zamowienieId` (pos_requests albo b2b_orders, jak w seedzie).
 * - `stan: "do_potwierdzenia"`: dostawa sprzed N16, którą kierowca oznaczył jako dostarczoną, a odbiorca
 *   jeszcze nie potwierdził (status `delivered`, `recipient_confirmed = false`), jak DP7 i DP8 w seedzie;
 *   odbiorca domyka ją w „Dostawach” (potwierdz_odbior, ADR-039 pkt 5);
 * - `stan: "w_trasie"`: dostawa kierowcy z seeda na dziś po „Załaduj” z kierowcą (N16, ADR-039 pkt 2):
 *   status `pending`, `truck_id` = Auto Testowe 1, towar przeniesiony z mroźni na to auto (ruch
 *   `transfer`), do potwierdzenia przez odbiorcę (potwierdz_dostawe_odbiorcy przenosi go z auta).
 */
export async function dodajDostawe(
  scena: Scena,
  opcje: {
    punkt: Punkt;
    typOdbiorcy: "pos" | "b2b";
    zamowienieId: string | null;
    stan: "do_potwierdzenia" | "w_trasie";
    partiaId: string;
    ilosc: number;
  },
): Promise<Dostawa> {
  const partia = sprawdz(
    await scena.db
      .from("production_batches")
      .select("flavor_id, flavors(name)")
      .eq("id", opcje.partiaId)
      .single(),
    "partia",
  ) as unknown as { flavor_id: string; flavors: { name: string } | null };

  const zlecenie = sprawdz(
    await scena.db
      .from("transfer_orders")
      .insert({
        recipient_type: opcje.typOdbiorcy,
        recipient_id: opcje.punkt.id,
        recipient_name: opcje.punkt.nazwa,
        created_by: SEED.logistyk,
        order_id: opcje.zamowienieId,
      })
      .select("id")
      .single(),
    "zlecenie wydania",
  ) as { id: string };
  scena.sprzatanie.push({
    opis: "zlecenie wydania",
    akcja: () => usun(scena, "transfer_orders", "id", zlecenie.id),
  });
  sprawdz(
    await scena.db
      .from("transfer_order_items")
      .insert({
        transfer_order_id: zlecenie.id,
        batch_id: opcje.partiaId,
        flavor_name: partia.flavors?.name ?? "?",
        quantity: opcje.ilosc,
      })
      .select("id"),
    "pozycja zlecenia",
  );

  const dostarczona = opcje.stan === "do_potwierdzenia";
  if (!dostarczona) {
    // Załadunek jak zaladuj_z_kierowca: towar z mroźni na auto kierowcy, z którego zdejmie go potwierdzenie
    // odbiorcy (straż prevent_negative_stock wymaga stanu na aucie).
    await dodajRuch(scena, {
      partiaId: opcje.partiaId,
      z: SEED.mroznia,
      do: SEED.auto1,
      ilosc: opcje.ilosc,
      typ: "transfer",
      autorId: SEED.logistyk,
      uwagi: `E2E załadunek ${opcje.punkt.nazwa}`,
    });
  }
  const teraz = new Date().toISOString();
  const dostawa = sprawdz(
    await scena.db
      .from("delivery_points")
      .insert({
        driver_id: SEED.kierowca,
        truck_id: dostarczona ? null : SEED.auto1,
        location_id: opcje.punkt.id,
        transfer_order_id: zlecenie.id,
        name: opcje.punkt.nazwa,
        address: opcje.punkt.adres,
        status: dostarczona ? "delivered" : "pending",
        delivery_date: dzisWarszawa(),
        delivered_at: dostarczona ? teraz : null,
        recipient_confirmed: false,
        recipient_confirmed_at: null,
      })
      .select("id")
      .single(),
    "punkt dostawy",
  ) as { id: string };
  scena.sprzatanie.push({
    opis: "punkt dostawy",
    akcja: () => usun(scena, "delivery_points", "id", dostawa.id),
  });
  // Ruch „delivery” auto → odbiorca z potwierdz_dostawe_odbiorcy (notatka „Dostawa do <8 znaków id>”):
  // usuwany także dla lokalizacji z seeda, których sprzątanie punktu nie obejmuje.
  scena.sprzatanie.push({
    opis: "ruch dostawy odbiorcy",
    akcja: () => usun(scena, "inventory_moves", "notes", `Dostawa do ${dostawa.id.slice(0, 8)}`),
  });
  sprawdz(
    await scena.db
      .from("delivery_items")
      .insert({
        delivery_point_id: dostawa.id,
        flavor_id: partia.flavor_id,
        batch_id: opcje.partiaId,
        quantity: opcje.ilosc,
      })
      .select("id"),
    "pozycja dostawy",
  );
  return { dostawaId: dostawa.id, zlecenieId: zlecenie.id };
}

export async function odczytajDostawe(
  scena: Scena,
  dostawaId: string,
): Promise<{ status: string; recipient_confirmed: boolean }> {
  return sprawdz(
    await scena.db
      .from("delivery_points")
      .select("status, recipient_confirmed")
      .eq("id", dostawaId)
      .single(),
    "odczyt dostawy",
  ) as { status: string; recipient_confirmed: boolean };
}

// ---------------------------------------------------------------------------------------------------
// Odczyty punktu sprzedaży
// ---------------------------------------------------------------------------------------------------

export async function zapotrzebowaniaPunktu(
  scena: Scena,
  punktId: string,
): Promise<{ id: string; status: string; notes: string | null; created_at: string }[]> {
  return sprawdz(
    await scena.db
      .from("pos_requests")
      .select("id, status, notes, created_at")
      .eq("location_id", punktId)
      .order("created_at", { ascending: true }),
    "odczyt zapotrzebowań",
  ) as { id: string; status: string; notes: string | null; created_at: string }[];
}

/** Pozycje braków otwartych (submitted) zapotrzebowań punktu (N9, B-121, W-46/K7). */
export async function pozycjeZapotrzebowaniaPunktu(
  scena: Scena,
  punktId: string,
): Promise<{ shortage_type: string; reference_key: string; quantity: number }[]> {
  const otwarte = (await zapotrzebowaniaPunktu(scena, punktId)).filter((z) => z.status === "submitted");
  if (otwarte.length === 0) return [];
  return sprawdz(
    await scena.db
      .from("pos_request_shortage_items")
      .select("shortage_type, reference_key, quantity")
      .in(
        "request_id",
        otwarte.map((z) => z.id),
      )
      .order("shortage_type")
      .order("reference_key"),
    "odczyt pozycji zapotrzebowania",
  ) as { shortage_type: string; reference_key: string; quantity: number }[];
}

export async function statusZapotrzebowania(scena: Scena, id: string): Promise<string> {
  const z = sprawdz(
    await scena.db.from("pos_requests").select("status").eq("id", id).single(),
    "odczyt zapotrzebowania",
  ) as { status: string };
  return z.status;
}

export async function liczbaInwentaryzacji(scena: Scena, punktId: string): Promise<number> {
  const { count, error } = await scena.db
    .from("pos_inventories")
    .select("id", { count: "exact", head: true })
    .eq("location_id", punktId);
  if (error) throw new Error(`Fikstura pos-b2b: liczba inwentaryzacji: ${error.message}`);
  return count ?? 0;
}

export interface ProduktSuchy {
  id: string;
  name: string;
  optimal_qty: number;
}

export async function aktywneProduktySuche(scena: Scena): Promise<ProduktSuchy[]> {
  return sprawdz(
    await scena.db
      .from("dry_products")
      .select("id, name, optimal_qty")
      .eq("is_active", true)
      .order("name"),
    "produkty suche",
  ) as ProduktSuchy[];
}

export async function pozycjeOstatniegoRaportuSuchego(
  scena: Scena,
  punktId: string,
): Promise<{ product_id: string; current_qty: number; optimal_qty: number; shortage_qty: number }[]> {
  const raporty = sprawdz(
    await scena.db
      .from("dry_stock_reports")
      .select("id")
      .eq("location_id", punktId)
      .order("created_at", { ascending: false })
      .limit(1),
    "raport suchy",
  ) as { id: string }[];
  if (raporty.length === 0) return [];
  return sprawdz(
    await scena.db
      .from("dry_stock_report_items")
      .select("product_id, current_qty, optimal_qty, shortage_qty")
      .eq("report_id", raporty[0].id),
    "pozycje raportu suchego",
  ) as { product_id: string; current_qty: number; optimal_qty: number; shortage_qty: number }[];
}

// ---------------------------------------------------------------------------------------------------
// Klient hurtowy: zamówienia
// ---------------------------------------------------------------------------------------------------

export type StatusB2B =
  | "submitted"
  | "accepted"
  | "ready_for_dispatch"
  | "in_route"
  | "delivered"
  | "partial"
  | "cancelled"
  | "rejected";

/**
 * Zamówienie B2B klienta z pozycją i rezerwacją (aktywną tylko dla submitted/accepted, jak w seedzie).
 * Sprzątanie usuwa zamówienie (pozycje i rezerwacje kaskadą).
 */
export async function dodajZamowienieB2B(
  scena: Scena,
  klientId: string,
  status: StatusB2B,
  smak: string,
  ilosc: number,
  uwagi: string,
): Promise<string> {
  const smakId = await idSmaku(scena, smak);
  const zam = sprawdz(
    await scena.db
      .from("b2b_orders")
      .insert({ client_id: klientId, status, delivery_date: dzisWarszawa(), notes: uwagi })
      .select("id")
      .single(),
    `zamówienie B2B ${status}`,
  ) as { id: string };
  scena.sprzatanie.push({
    opis: `zamówienie B2B ${status}`,
    akcja: () => usun(scena, "b2b_orders", "id", zam.id),
  });
  sprawdz(
    await scena.db
      .from("b2b_order_items")
      .insert({ order_id: zam.id, flavor_id: smakId, quantity: ilosc, price: 100 })
      .select("id"),
    "pozycja zamówienia B2B",
  );
  sprawdz(
    await scena.db
      .from("b2b_reservations")
      .insert({
        order_id: zam.id,
        flavor_id: smakId,
        quantity: ilosc,
        is_active: status === "submitted" || status === "accepted",
      })
      .select("id"),
    "rezerwacja B2B",
  );
  return zam.id;
}

/** Zamówienia klienta (do sprzątania zamówień złożonych w UI i do asercji). */
export async function zamowieniaKlienta(
  scena: Scena,
  klientId: string,
): Promise<{ id: string; status: string }[]> {
  return sprawdz(
    await scena.db
      .from("b2b_orders")
      .select("id, status")
      .eq("client_id", klientId)
      .order("created_at", { ascending: true }),
    "zamówienia klienta",
  ) as { id: string; status: string }[];
}

/** Rejestruje usunięcie wszystkich zamówień klienta fikstury (np. złożonych przez UI). */
export function sprzatajZamowieniaKlienta(scena: Scena, klientId: string): void {
  scena.sprzatanie.push({
    opis: "zamówienia klienta fikstury",
    akcja: () => usun(scena, "b2b_orders", "client_id", klientId),
  });
}

export async function odczytajZamowienie(
  scena: Scena,
  id: string,
): Promise<{ status: string; rezerwacjeAktywne: number; rezerwacje: number }> {
  const zam = sprawdz(
    await scena.db.from("b2b_orders").select("status").eq("id", id).single(),
    "odczyt zamówienia",
  ) as { status: string };
  const rez = sprawdz(
    await scena.db.from("b2b_reservations").select("is_active").eq("order_id", id),
    "odczyt rezerwacji",
  ) as { is_active: boolean }[];
  return {
    status: zam.status,
    rezerwacje: rez.length,
    rezerwacjeAktywne: rez.filter((r) => r.is_active).length,
  };
}

/**
 * Ustawia status zamówienia B2B sesją konta `konto` (RLS jak w przeglądarce), tak jak
 * `useConfirmReceipt` po potwierdzeniu odbioru. `kluczAnon` to nagłówek `apikey` z żądania aplikacji
 * (klucz publiczny z buildu; testy nie dostają go z env). Zwraca liczbę zmienionych wierszy.
 */
export async function ustawStatusZamowieniaSesja(
  kluczAnon: string,
  konto: Konto,
  id: string,
  status: StatusB2B,
): Promise<number> {
  const url = process.env.SUPABASE_URL;
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("SUPABASE_URL musi wskazywać lokalny Supabase (ADR-002)");
  }
  const sesja = createClient(url, kluczAnon, { auth: { persistSession: false, autoRefreshToken: false } });
  const logowanie = await sesja.auth.signInWithPassword({ email: konto.email, password: HASLO_TESTOWE });
  if (logowanie.error) throw new Error(`Fikstura pos-b2b: logowanie ${konto.email}: ${logowanie.error.message}`);
  try {
    const wynik = await sesja.from("b2b_orders").update({ status }).eq("id", id).select("id");
    if (wynik.error) throw new Error(`Fikstura pos-b2b: zmiana statusu zamówienia: ${wynik.error.message}`);
    return wynik.data.length;
  } finally {
    await sesja.auth.signOut({ scope: "local" });
  }
}

/** Skrót zamówienia w UI: `#` i cztery ostatnie znaki identyfikatora wielkimi literami. */
export function numerZamowienia(id: string): string {
  return `#${id.slice(-4).toUpperCase()}`;
}
