import { test as base, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HASLO_TESTOWE, zaloguj, type Konto, type Rola } from "./konta";
import { dataKalendarza, dzisWarszawa, zakresDniaWarszawa } from "../../src/lib/dataLokalna";

// Dane spoza seeda dla testów e2e/operacje/ (issue #13, F-14..F-19). Każdy test zakłada własne
// konta, smaki, partie, lokalizacje i dostawy z unikalnym sufiksem, a po teście je usuwa. Dzięki
// temu testy nie zależą od kolejności ani od przebiegu w drugiej przeglądarce (chromium, webkit na
// tej samej bazie) i nie zmieniają danych seeda, które czytają inne specyfikacje.
//
// Zapis i odczyt kluczem service_role lokalnego Supabase (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY z
// joba CI e2e, `supabase status`). Klucz zostaje w procesie testów, do przeglądarki trafia tylko klucz
// anon z buildu. Dane wyłącznie syntetyczne, adresy e-mail w domenie @example.test.

/** Mroźnia Centralna z migracji (MROZNIA_ID w src/hooks). */
export const MROZNIA_ID = "4e26573c-b007-4136-aea4-c2ba110dcda2";

/** Aktywny produkt suchy z seeda („Wafle (karton)”), klucz braku typu `dry` (N9, W-46/K6). */
export const PRODUKT_SUCHY_SEED = { id: "c0000000-0000-4000-8000-000000000001", nazwa: "Wafle (karton)" } as const;

const BEZ_SESJI = { auth: { persistSession: false, autoRefreshToken: false } } as const;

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
  return createClient(url, klucz, BEZ_SESJI);
}

// ---------------------------------------------------------------------------------------------
// Daty względem now(). Od N8 aplikacja liczy „dziś” jako dzień w Polsce (Europe/Warsaw), więc fikstury
// liczą go tą samą funkcją z src/lib/dataLokalna.ts (ADR-026 pkt 2), także daty pochodne (jutro,
// wczoraj): dzisWarszawa ± n dni kalendarza. Wynik nie zależy od godziny przebiegu CI (UTC).
// ---------------------------------------------------------------------------------------------

const GODZINA_MS = 60 * 60 * 1000;
const DOBA_MS = 24 * GODZINA_MS;

export { dzisWarszawa, zakresDniaWarszawa };

/**
 * Dzień kalendarzowy `dni` dni od dzisiejszego dnia polskiego chwili `teraz` (1 = jutro, -1 = wczoraj),
 * RRRR-MM-DD. Liczy od dzisWarszawa na kalendarzu, nie +24 h, więc zmiana czasu nie przeskakuje dnia.
 */
export function dzienWarszawaZa(dni: number, teraz: Date = new Date()): string {
  const [rok, miesiac, dzien] = dzisWarszawa(teraz).split("-").map(Number);
  // Arytmetyka na dniach kalendarza (data lokalna procesu tylko jako licznik dni, bez godziny).
  return dataKalendarza(new Date(rok, miesiac - 1, dzien + dni));
}

/**
 * Ostatnia miniona chwila 23:30 UTC (latem 01:30, zimą 00:30 następnego dnia w Polsce): dzień polski
 * jest wtedy o jeden dalej niż dzień UTC. Do testów „B-602 po północy w Polsce” z zamrożonym zegarem
 * przeglądarki (ADR-026 pkt 3).
 */
export function ostatniaChwilaPoPolnocyWPolsce(teraz: Date = new Date()): Date {
  const dzisiaj = Date.UTC(teraz.getUTCFullYear(), teraz.getUTCMonth(), teraz.getUTCDate(), 23, 30);
  return new Date(dzisiaj <= teraz.getTime() ? dzisiaj : dzisiaj - DOBA_MS);
}

/** Chwila `godzin` godzin przed `teraz` (ISO). */
export function godzinTemu(godzin: number, teraz: Date = new Date()): string {
  return new Date(teraz.getTime() - godzin * GODZINA_MS).toISOString();
}

/**
 * Chwila co najwyżej `godzin` godzin przed `teraz`, ale nadal tego samego dnia w Polsce: tuż po
 * północy czasu polskiego cofa się tylko do minuty po północy. Do partii, które mają być na liście
 * „Dziś Wyprodukowano”.
 */
export function dzisiajNajwyzejGodzinTemu(godzin: number, teraz: Date = new Date()): string {
  const t = teraz.getTime();
  const polnoc = Date.parse(zakresDniaWarszawa(teraz).od);
  return new Date(Math.max(t - godzin * GODZINA_MS, Math.min(polnoc + 60_000, t))).toISOString();
}

// ---------------------------------------------------------------------------------------------
// Typy fikstur
// ---------------------------------------------------------------------------------------------

export interface KontoTestowe extends Konto {
  id: string;
}

export interface Smak {
  id: string;
  nazwa: string;
  kategoria: string;
  /** Slug smaku: część numeru partii nadawanego przez bazę (N7, ADR-023). */
  slug: string;
}

export interface Partia {
  id: string;
  numer: string;
  smakId: string;
}

export interface Lokalizacja {
  id: string;
  nazwa: string;
  adres: string;
}

export interface Ruch {
  id: string;
  batch_id: string;
  from_location: string | null;
  to_location: string | null;
  quantity: number;
  type: string;
  batch_type: string;
  weight_net_total: number | null;
  notes: string | null;
  created_at: string;
}

type TypLokalizacji = "pos" | "truck" | "b2b_virtual";

const PANEL_ROLI: Record<Rola, { panel: string; etykieta: string }> = {
  admin: { panel: "/admin", etykieta: "ADMINISTRATOR" },
  production_manager: { panel: "/production", etykieta: "PRODUKCJA" },
  warehouse: { panel: "/warehouse", etykieta: "MAGAZYN" },
  logistics: { panel: "/logistics", etykieta: "LOGISTYKA" },
  driver: { panel: "/logistics", etykieta: "KIEROWCA" },
  pos_leader: { panel: "/pos", etykieta: "PUNKT SPRZEDAŻY" },
  b2b_client: { panel: "/b2b", etykieta: "KLIENT B2B" },
};

let licznik = 0;

/**
 * Dane jednego testu: tworzy rekordy kluczem service_role, pamięta ich identyfikatory i usuwa je w
 * `sprzataj()` razem z rekordami, które w tym czasie zapisała aplikacja (ruchy partii testu,
 * zlecenia i punkty dostaw dla lokalizacji i kont testu).
 */
export class DaneOperacji {
  readonly db: SupabaseClient = klientSerwisowy();
  /** Unikalny znacznik testu w nazwach (przeglądarka, czas, licznik, losowy fragment). */
  readonly znacznik: string;

  private readonly utworzone = {
    konta: [] as string[],
    smaki: [] as string[],
    lokalizacje: [] as string[],
    zamowieniaB2b: [] as string[],
    zapotrzebowania: [] as string[],
    zlecenia: [] as string[],
    punkty: [] as string[],
  };

  constructor(przegladarka: string) {
    licznik += 1;
    const losowy = Math.random().toString(36).slice(2, 6);
    this.znacznik = `${przegladarka.slice(0, 2)}${Date.now().toString(36)}${licznik}${losowy}`;
  }

  /** Nazwa z unikalnym znacznikiem, np. „E2E Smak ch1a2b3c”. */
  nazwa(opis: string): string {
    return `E2E ${opis} ${this.znacznik}`;
  }

  private sprawdz<T>(wynik: { data: T; error: { message: string } | null }, co: string): NonNullable<T> {
    if (wynik.error) {
      throw new Error(`Fikstura dane-operacje: ${co}: ${wynik.error.message}`);
    }
    if (wynik.data === null || wynik.data === undefined) {
      throw new Error(`Fikstura dane-operacje: ${co}: brak danych`);
    }
    return wynik.data as NonNullable<T>;
  }

  // ----------------------------------------------------------------------------- zapis

  /**
   * Konto z rolą (Auth admin API, hasło testowe seeda), z profilem z triggera handle_new_user.
   * Alert „Nowa rejestracja” tego konta jest od razu zamknięty (jak w seedzie dla kont z rolą).
   */
  async konto(rola: Rola, opis: string): Promise<KontoTestowe> {
    const imie = this.nazwa(opis);
    const email = `e2e-${rola.replace("_", "-")}-${this.znacznik}-${this.utworzone.konta.length + 1}@example.test`;
    // N18 (ADR-043 pkt 3 i 8): zgoda na adres przed założeniem i stan „hasło własne” po nim.
    const zgoda = await this.db.rpc("konto_zgoda_zalozenia", { _email: email });
    if (zgoda.error) throw new Error(`Fikstura dane-operacje: zgoda ${rola}: ${zgoda.error.message}`);
    const { data, error } = await this.db.auth.admin.createUser({
      email,
      password: HASLO_TESTOWE,
      email_confirm: true,
      user_metadata: { name: imie },
    });
    if (error || !data.user) {
      throw new Error(`Fikstura dane-operacje: konto ${rola}: ${error?.message ?? "brak użytkownika"}`);
    }
    const id = data.user.id;
    this.utworzone.konta.push(id);
    const stan = await this.db.rpc("haslo_zakoncz_zmiane", { _user_id: id });
    if (stan.error) throw new Error(`Fikstura dane-operacje: stan hasła ${rola}: ${stan.error.message}`);
    this.sprawdz(
      await this.db.from("user_roles").insert({ user_id: id, role: rola }).select("id"),
      `rola ${rola}`,
    );
    await this.db.from("alerts").update({ is_resolved: true }).like("message", `%${email}%`);
    return { id, rola, email, imie, ...PANEL_ROLI[rola] };
  }

  /** Aktywny smak z unikalną nazwą i slugiem (jasny kolor jak smaki z migracji). */
  async smak(opis = "Smak", opcje: { kategoria?: string } = {}): Promise<Smak> {
    const nazwa = this.nazwa(opis);
    const kategoria = opcje.kategoria ?? "Klasyczne";
    const slug = `e2e-${this.znacznik}-${this.utworzone.smaki.length + 1}`;
    const wiersz = this.sprawdz(
      await this.db
        .from("flavors")
        .insert({
          name: nazwa,
          slug,
          category: kategoria,
          color: "#FEF3C7",
          is_active: true,
          default_net_weight: 4000,
        })
        .select("id")
        .single(),
      "smak",
    );
    this.utworzone.smaki.push(wiersz.id);
    return { id: wiersz.id, nazwa, kategoria, slug };
  }

  /**
   * Partia smaku z ruchem `production` do Mroźni Centralnej (jak useAddBatch). Data produkcji:
   * `produkcja` (ISO) albo `wiekGodzin` godzin temu.
   */
  async partia(
    smak: Smak,
    opcje: { ilosc: number; wiekGodzin?: number; produkcja?: string; typ?: "full" | "leftover"; waga?: number },
  ): Promise<Partia> {
    const produkcja = opcje.produkcja ?? godzinTemu(opcje.wiekGodzin ?? 72);
    const numer = `E2E-${this.znacznik}-${Math.random().toString(36).slice(2, 7)}`;
    const typ = opcje.typ ?? "full";
    const wiersz = this.sprawdz(
      await this.db
        .from("production_batches")
        .insert({
          batch_number: numer,
          flavor_id: smak.id,
          quantity: opcje.ilosc,
          production_date: produkcja,
          created_at: produkcja,
          status: "active",
        })
        .select("id")
        .single(),
      "partia",
    );
    await this.ruch({
      batch_id: wiersz.id,
      from_location: null,
      to_location: MROZNIA_ID,
      quantity: opcje.ilosc,
      type: "production",
      batch_type: typ,
      weight_net_total: opcje.waga ?? (typ === "full" ? opcje.ilosc * 4000 : null),
      created_at: produkcja,
    });
    return { id: wiersz.id, numer, smakId: smak.id };
  }

  /** Dowolny ruch magazynowy (ledger); trigger block_negative_stock pilnuje stanu. */
  async ruch(ruch: {
    batch_id: string;
    from_location: string | null;
    to_location: string | null;
    quantity: number;
    type: string;
    batch_type?: string;
    weight_net_total?: number | null;
    notes?: string;
    created_at?: string;
  }): Promise<void> {
    this.sprawdz(
      await this.db
        .from("inventory_moves")
        .insert({ batch_type: "full", notes: `E2E ${this.znacznik}`, ...ruch })
        .select("id"),
      `ruch ${ruch.type}`,
    );
  }

  /** Przeniesienie `ilosc` szt. partii z Mroźni na auto (ruch `transfer`). */
  async naAuto(partia: Partia, auto: Lokalizacja, ilosc: number): Promise<void> {
    await this.ruch({
      batch_id: partia.id,
      from_location: MROZNIA_ID,
      to_location: auto.id,
      quantity: ilosc,
      type: "transfer",
      created_at: godzinTemu(1),
    });
  }

  /** Lokalizacja (punkt, auto, punkt B2B) z unikalną nazwą i opcjonalnym liderem. */
  async lokalizacja(typ: TypLokalizacji, opis: string, liderId: string | null = null): Promise<Lokalizacja> {
    const nazwa = this.nazwa(opis);
    const adres = `ul. Testowa ${this.utworzone.lokalizacje.length + 10}, 00-001 Testowo`;
    const wiersz = this.sprawdz(
      await this.db
        .from("pos_locations")
        .insert({ name: nazwa, address: adres, type: typ, leader_id: liderId })
        .select("id")
        .single(),
      `lokalizacja ${typ}`,
    );
    this.utworzone.lokalizacje.push(wiersz.id);
    return { id: wiersz.id, nazwa, adres };
  }

  /** Konto z rolą i własnym autem (lokalizacja `truck` z liderem = konto). */
  async kontoZAutem(rola: "driver" | "logistics", opis: string): Promise<{ konto: KontoTestowe; auto: Lokalizacja }> {
    const konto = await this.konto(rola, opis);
    const auto = await this.lokalizacja("truck", `Auto ${opis}`, konto.id);
    return { konto, auto };
  }

  /** Zamówienie B2B klienta z pozycjami (ceny 0) w podanym statusie. */
  async zamowienieB2b(
    klientId: string,
    status: string,
    pozycje: { smak: Smak; ilosc: number }[],
  ): Promise<string> {
    const zamowienie = this.sprawdz(
      await this.db
        .from("b2b_orders")
        .insert({
          client_id: klientId,
          status,
          delivery_date: dzienWarszawaZa(1),
          notes: `E2E ${this.znacznik}`,
        })
        .select("id")
        .single(),
      "zamówienie B2B",
    );
    this.utworzone.zamowieniaB2b.push(zamowienie.id);
    this.sprawdz(
      await this.db
        .from("b2b_order_items")
        .insert(pozycje.map((p) => ({ order_id: zamowienie.id, flavor_id: p.smak.id, quantity: p.ilosc, price: 0 })))
        .select("id"),
      "pozycje zamówienia B2B",
    );
    return zamowienie.id;
  }

  /**
   * Zapotrzebowanie punktu (pos_requests) z brakami według kategorii, klasyka albo produktu suchego
   * (`dry`, klucz = id produktu z dry_products; N9, W-46/K6).
   */
  async zapotrzebowanie(
    punkt: Lokalizacja,
    tworcaId: string,
    status: string,
    braki: { typ: "category" | "classic" | "dry"; klucz: string; ilosc: number }[],
  ): Promise<string> {
    const zap = this.sprawdz(
      await this.db
        .from("pos_requests")
        .insert({ location_id: punkt.id, created_by: tworcaId, status, notes: `E2E ${this.znacznik}` })
        .select("id")
        .single(),
      "zapotrzebowanie",
    );
    this.utworzone.zapotrzebowania.push(zap.id);
    if (braki.length > 0) {
      this.sprawdz(
        await this.db
          .from("pos_request_shortage_items")
          .insert(braki.map((b) => ({ request_id: zap.id, shortage_type: b.typ, reference_key: b.klucz, quantity: b.ilosc })))
          .select("id"),
        "braki zapotrzebowania",
      );
    }
    return zap.id;
  }

  /** Zlecenie transferu powiązane z zamówieniem B2B albo zapotrzebowaniem (transfer_orders.order_id). */
  async zlecenie(typ: "b2b" | "pos", odbiorca: Lokalizacja, zamowienieId: string | null): Promise<string> {
    const zl = this.sprawdz(
      await this.db
        .from("transfer_orders")
        .insert({ recipient_type: typ, recipient_id: odbiorca.id, recipient_name: odbiorca.nazwa, order_id: zamowienieId })
        .select("id")
        .single(),
      "zlecenie transferu",
    );
    this.utworzone.zlecenia.push(zl.id);
    return zl.id;
  }

  /** Punkt trasy (delivery_points) na dziś w Polsce (albo dzień `data`) z pozycjami (delivery_items). */
  async punktDostawy(opcje: {
    kierowcaId: string;
    odbiorca: Lokalizacja;
    zlecenieId?: string | null;
    pozycje: { partia: Partia; ilosc: number }[];
    data?: string;
  }): Promise<string> {
    const punkt = this.sprawdz(
      await this.db
        .from("delivery_points")
        .insert({
          driver_id: opcje.kierowcaId,
          location_id: opcje.odbiorca.id,
          name: opcje.odbiorca.nazwa,
          address: opcje.odbiorca.adres,
          status: "pending",
          delivery_date: opcje.data ?? dzisWarszawa(),
          transfer_order_id: opcje.zlecenieId ?? null,
        })
        .select("id")
        .single(),
      "punkt dostawy",
    );
    this.utworzone.punkty.push(punkt.id);
    if (opcje.pozycje.length > 0) {
      this.sprawdz(
        await this.db
          .from("delivery_items")
          .insert(
            opcje.pozycje.map((p) => ({
              delivery_point_id: punkt.id,
              flavor_id: p.partia.smakId,
              batch_id: p.partia.id,
              quantity: p.ilosc,
            })),
          )
          .select("id"),
        "pozycje punktu dostawy",
      );
    }
    return punkt.id;
  }

  // ----------------------------------------------------------------------------- odczyt

  /** Ruchy partii w kolejności zapisu. */
  async ruchy(partiaId: string): Promise<Ruch[]> {
    return this.sprawdz(
      await this.db
        .from("inventory_moves")
        .select("id, batch_id, from_location, to_location, quantity, type, batch_type, weight_net_total, notes, created_at")
        .eq("batch_id", partiaId)
        .order("created_at", { ascending: true }),
      "ruchy partii",
    ) as Ruch[];
  }

  /** Stan partii w lokalizacji policzony z ledgera (wejścia minus wyjścia). */
  async stan(partiaId: string, lokalizacjaId: string): Promise<number> {
    const ruchy = await this.ruchy(partiaId);
    return ruchy.reduce(
      (suma, r) =>
        suma + (r.to_location === lokalizacjaId ? r.quantity : 0) - (r.from_location === lokalizacjaId ? r.quantity : 0),
      0,
    );
  }

  /** Partie smaku (np. utworzone w UI). */
  async partieSmaku(smakId: string): Promise<{ id: string; quantity: number; batch_number: string }[]> {
    return this.sprawdz(
      await this.db.from("production_batches").select("id, quantity, batch_number").eq("flavor_id", smakId),
      "partie smaku",
    );
  }

  /** Jeden wiersz tabeli po id (wybrane kolumny). */
  async wiersz<T = Record<string, unknown>>(tabela: string, id: string, kolumny: string): Promise<T> {
    return this.sprawdz(
      await this.db.from(tabela).select(kolumny).eq("id", id).single(),
      `${tabela} ${id}`,
    ) as T;
  }

  /** Punkty trasy kierowcy (wszystkie daty). */
  async punktyKierowcy(
    kierowcaId: string,
  ): Promise<{ id: string; delivery_date: string; status: string; location_id: string | null; name: string }[]> {
    return this.sprawdz(
      await this.db
        .from("delivery_points")
        .select("id, delivery_date, status, location_id, name")
        .eq("driver_id", kierowcaId),
      "punkty kierowcy",
    );
  }

  /** Alerty zawierające tekst. */
  async alerty(tekst: string): Promise<{ id: string; type: string; message: string }[]> {
    return this.sprawdz(
      await this.db.from("alerts").select("id, type, message").like("message", `%${tekst}%`),
      "alerty",
    );
  }

  // ----------------------------------------------------------------------------- sprzątanie

  private async idPo(tabela: string, kolumna: string, wartosci: string[]): Promise<string[]> {
    if (wartosci.length === 0) return [];
    const { data } = await this.db.from(tabela).select("id").in(kolumna, wartosci);
    return (data ?? []).map((w: { id: string }) => w.id);
  }

  private async usun(tabela: string, kolumna: string, wartosci: string[], bledy: string[]): Promise<void> {
    const unikalne = [...new Set(wartosci)];
    if (unikalne.length === 0) return;
    const { error } = await this.db.from(tabela).delete().in(kolumna, unikalne);
    if (error) bledy.push(`${tabela}: ${error.message}`);
  }

  /**
   * Usuwa dane testu i rekordy zapisane przez aplikację dla nich (ruchy partii, zlecenia, punkty
   * dostaw). Błędy sprzątania nie oblewają testu: trafiają do ostrzeżenia w logu.
   */
  async sprzataj(): Promise<void> {
    const u = this.utworzone;
    const bledy: string[] = [];
    const partie = await this.idPo("production_batches", "flavor_id", u.smaki);
    const zamowienia = [...u.zamowieniaB2b, ...u.zapotrzebowania];

    const zlecenia = [
      ...u.zlecenia,
      ...(await this.idPo("transfer_orders", "recipient_id", u.lokalizacje)),
      ...(await this.idPo("transfer_orders", "order_id", zamowienia)),
      ...(await this.idPo("transfer_orders", "created_by", u.konta)),
    ];
    const punkty = [
      ...u.punkty,
      ...(await this.idPo("delivery_points", "driver_id", u.konta)),
      ...(await this.idPo("delivery_points", "location_id", u.lokalizacje)),
      ...(await this.idPo("delivery_points", "transfer_order_id", zlecenia)),
    ];

    await this.usun("delivery_items", "delivery_point_id", punkty, bledy);
    await this.usun("delivery_items", "batch_id", partie, bledy);
    await this.usun("delivery_points", "id", punkty, bledy);
    await this.usun("transfer_order_items", "transfer_order_id", zlecenia, bledy);
    await this.usun("transfer_order_items", "batch_id", partie, bledy);
    await this.usun("transfer_orders", "id", zlecenia, bledy);
    await this.usun("inventory_moves", "batch_id", partie, bledy);
    await this.usun("inventory_moves", "from_location", u.lokalizacje, bledy);
    await this.usun("inventory_moves", "to_location", u.lokalizacje, bledy);
    await this.usun("production_batches", "id", partie, bledy);
    await this.usun("b2b_reservations", "order_id", u.zamowieniaB2b, bledy);
    await this.usun("b2b_order_items", "order_id", u.zamowieniaB2b, bledy);
    await this.usun("b2b_orders", "id", u.zamowieniaB2b, bledy);
    await this.usun("b2b_orders", "client_id", u.konta, bledy);
    await this.usun("pos_request_items", "request_id", u.zapotrzebowania, bledy);
    await this.usun("pos_request_shortage_items", "request_id", u.zapotrzebowania, bledy);
    await this.usun("pos_requests", "id", u.zapotrzebowania, bledy);
    await this.usun("pos_locations", "id", u.lokalizacje, bledy);
    await this.usun("flavors", "id", u.smaki, bledy);
    // Alerty rejestracji kont testu (e-mail ze znacznikiem) i alerty z nazwami smaków testu.
    const { error: bladAlertow } = await this.db.from("alerts").delete().like("message", `%${this.znacznik}%`);
    if (bladAlertow) bledy.push(`alerts: ${bladAlertow.message}`);
    for (const id of u.konta) {
      const { error } = await this.db.auth.admin.deleteUser(id);
      if (error) bledy.push(`konto: ${error.message}`);
    }
    if (bledy.length > 0) {
      console.warn(`Sprzątanie danych testu ${this.znacznik} niepełne: ${bledy.join("; ")}`);
    }
  }
}

/**
 * Zewnętrzne usługi map w przeglądarce testu: wyszukiwanie adresów (Nominatim) zwraca pustą listę,
 * a kafelki i ikony OpenStreetMap/cdnjs nie są pobierane. Testy sprawdzają listę punktów trasy, nie
 * mapę (issue #13), i nie zależą od sieci ani limitów publicznej usługi.
 */
export async function atrapaMap(page: Page): Promise<void> {
  await page.route(/nominatim\.openstreetmap\.org/, (trasa) => trasa.fulfill({ json: [] }));
  await page.route(/tile\.openstreetmap\.org|cdnjs\.cloudflare\.com/, (trasa) => trasa.abort());
}

/** Najbliższa karta (element z ramką `border-2`) zawierająca dokładnie ten tekst, np. tytuł zamówienia. */
export function karta(page: Page, tekst: string) {
  return page
    .getByText(tekst, { exact: true })
    .first()
    .locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " border-2 ")][1]');
}

/**
 * Zamraża zegar przeglądarki na `chwila` po zalogowaniu (logowanie na prawdziwym zegarze, sesja z
 * prawdziwym czasem wydania) i przeładowuje panel, żeby listy „dziś” pobrały się z zegarem `chwila`
 * (ADR-026 pkt 3, testy „B-602 po północy w Polsce”).
 */
export async function zamrozZegarPanelu(page: Page, konto: KontoTestowe, chwila: Date): Promise<void> {
  await page.clock.setFixedTime(chwila);
  await page.reload();
  await page.waitForURL((url) => url.pathname === konto.panel);
  // Konto bez roli (`etykieta: null`) nie ma napisu roli w pasku: czekamy na jego ekran, jak `zaloguj`.
  if (konto.etykieta) {
    await page.locator("header").getByText(konto.etykieta, { exact: true }).waitFor();
  } else {
    await page.getByText("Oczekiwanie na nadanie roli").waitFor();
  }
}

/**
 * Wejście do panelu logistyki od `/login` kontem testu i kliknięcie przycisku o nazwie `zakladka`
 * (dziś używane tylko z „Auto”, pozycją menu v2). Mapy są atrapą.
 */
export async function otworzLogistyke(
  page: Page,
  konto: KontoTestowe,
  zakladka: string,
  opcje: { chwila?: Date } = {},
): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  if (opcje.chwila) await zamrozZegarPanelu(page, konto, opcje.chwila);
  // Pierwszy przycisk o tej nazwie to pozycja menu panelu (przed treścią widoku).
  await page.getByRole("button", { name: zakladka, exact: true }).first().click();
}

/** Rysuje podpis myszą na polu podpisu (SignatureCanvas) i czeka na przycisk „Wyczyść”. */
export async function podpisz(page: Page): Promise<void> {
  const pole = page.locator("canvas").first();
  await pole.scrollIntoViewIfNeeded();
  const ramka = await pole.boundingBox();
  if (!ramka) throw new Error("Brak pola podpisu na ekranie");
  const y = ramka.y + ramka.height / 2;
  await page.mouse.move(ramka.x + 20, y);
  await page.mouse.down();
  await page.mouse.move(ramka.x + ramka.width / 3, y - 30, { steps: 5 });
  await page.mouse.move(ramka.x + (ramka.width * 2) / 3, y + 30, { steps: 5 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Wyczyść" }).waitFor();
}

/** `test` z fiksturą `dane` (DaneOperacji testu, sprzątana po teście). */
export const test = base.extend<{ dane: DaneOperacji }>({
  dane: async ({ browserName }, zapewnij) => {
    const dane = new DaneOperacji(browserName);
    try {
      await zapewnij(dane);
    } finally {
      await dane.sprzataj();
    }
  },
});

export { expect } from "@playwright/test";
