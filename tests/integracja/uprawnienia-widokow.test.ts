import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
import { HASLO_SEED, SEED, klientSerwisowy, zaloguj, type Sesja } from "./fikstury/srodowisko";

// Matryca uprawnień do widoków przez API (issue #118, T34, N12; ADR-031 pkt 3, 7, 9; karta W-69, scenariusz O-6).
// Punkty wejścia: POST /rest/v1/rpc/wersja_uprawnien_widokow i rpc/zapisz_uprawnienia_widokow (ekran
// „Uprawnienia” administratora), GET /rest/v1/uprawnienia_widokow (nawigacja roli).
//
// - W-69/K7: dwóch administratorów zaczyna edycję na tej samej wersji; pierwszy zapisuje, drugi dostaje
//   KONFLIKT_WERSJI i nic z jego zapisu nie trafia do matrycy ani historii;
// - W-69/K10 (dokumentacja ryzyka przyjętego przez właściciela, ADR-031 pkt 7): po wyłączeniu magazyn.straty
//   konto Magazynu czyta przez API stan mroźni i ruchy strat tak samo jak przed wyłączeniem (RLS danych
//   bez zmian; matryca ukrywa widok tylko w aplikacji).
//
// Przygotowanie (klucz service_role, tylko lokalny Supabase): dwa konta administratora @example.test
// tworzone w teście; konto Magazynu z seeda. Po teście matryca wraca do stanu sprzed testu (zapis
// administratora przez tę samą funkcję), konta administratorów są usuwane (kto w historii → null).

const serwis = klientSerwisowy();
const adresy = [nowyAdres("n12-uprawnienia-admin-a"), nowyAdres("n12-uprawnienia-admin-b")];
let adminA: Sesja;
let adminB: Sesja;
let magazyn: Sesja;
let stanPoczatkowy: Map<string, boolean>;

interface Zmiana {
  widok: string;
  rola: string;
  dozwolony: boolean;
}

const klucz = (widok: string, rola: string) => `${widok}|${rola}`;

async function matryca(): Promise<Map<string, boolean>> {
  const { data, error } = await serwis.from("uprawnienia_widokow").select("widok, rola, dozwolony");
  if (error) throw new Error(`Odczyt matrycy nie powiódł się (${error.code})`);
  return new Map((data ?? []).map((w) => [klucz(w.widok as string, w.rola as string), Boolean(w.dozwolony)]));
}

async function liczbaWpisowHistorii(): Promise<number> {
  const { count, error } = await serwis.from("uprawnienia_widokow_historia").select("id", { count: "exact", head: true });
  if (error) throw new Error(`Odczyt historii nie powiódł się (${error.code})`);
  return count ?? 0;
}

async function wersja(s: Sesja): Promise<number> {
  const { data, error } = await s.klient.rpc("wersja_uprawnien_widokow");
  if (error) throw new Error(`wersja_uprawnien_widokow nie powiodła się (${error.code})`);
  return Number(data);
}

function zapisz(s: Sesja, zmiany: Zmiana[], wersjaEdycji: number) {
  return s.klient.rpc("zapisz_uprawnienia_widokow", { _zmiany: zmiany, _wersja: wersjaEdycji });
}

/** Zapisuje administratorem A pola różne od stanu sprzed testu i zwraca stan po zapisie. */
async function przywrocMatryce(): Promise<Map<string, boolean>> {
  const teraz = await matryca();
  const zmiany: Zmiana[] = [...stanPoczatkowy]
    .filter(([k, dozwolony]) => teraz.get(k) !== dozwolony)
    .map(([k, dozwolony]) => {
      const [widok, rola] = k.split("|");
      return { widok, rola, dozwolony };
    });
  if (zmiany.length) {
    const { error } = await zapisz(adminA, zmiany, await wersja(adminA));
    if (error) throw new Error(`Przywrócenie matrycy nie powiodło się (${error.code})`);
  }
  return matryca();
}

/** Dane widoku Straty czytane kluczem roli: stan mroźni (formularz straty) i ruchy strat. */
async function daneStrat(s: Sesja) {
  const stan = await s.klient
    .from("current_stock")
    .select("batch_id, current_qty")
    .eq("location_id", SEED.mroznia)
    .eq("batch_status", "active")
    .order("batch_id");
  const straty = await s.klient.from("inventory_moves").select("id, batch_id, quantity").eq("type", "loss").order("id");
  return { stan, straty };
}

beforeAll(async () => {
  const haslo = hasloStartowe();
  await zalozKonta(adresy, haslo, "admin");
  adminA = await zaloguj(adresy[0], haslo, "administrator A N12");
  adminB = await zaloguj(adresy[1], haslo, "administrator B N12");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
  stanPoczatkowy = await matryca();
});

afterAll(async () => {
  if (adminA && stanPoczatkowy) await przywrocMatryce();
  await usunKonta(adresy);
});

describe("W-69: matryca uprawnień do widoków przez API", () => {
  it("W-69/K7: drugi administrator zapisujący z nieaktualną wersją dostaje KONFLIKT_WERSJI i nic się nie zapisuje", async () => {
    const wersjaA = await wersja(adminA);
    const wersjaB = await wersja(adminB);
    expect(wersjaB).toBe(wersjaA);
    const wpisyPrzed = await liczbaWpisowHistorii();

    const pierwszy = await zapisz(adminA, [{ widok: "magazyn.zwroty", rola: "warehouse", dozwolony: false }], wersjaA);
    expect(pierwszy.error).toBeNull();
    expect(pierwszy.data).toEqual({ wersja: expect.any(Number), zmienione: 1 });

    const drugi = await zapisz(adminB, [{ widok: "magazyn.wydanie", rola: "warehouse", dozwolony: false }], wersjaB);
    expect(drugi.data).toBeNull();
    expect(drugi.error?.message).toBe("KONFLIKT_WERSJI");

    const stan = await matryca();
    expect(stan.get(klucz("magazyn.zwroty", "warehouse"))).toBe(false);
    expect(stan.get(klucz("magazyn.wydanie", "warehouse"))).toBe(true);
    expect(await liczbaWpisowHistorii()).toBe(wpisyPrzed + 1);
    expect(await wersja(adminB)).toBe((pierwszy.data as { wersja: number }).wersja);
  });

  it("W-69/K10: po wyłączeniu magazyn.straty konto Magazynu czyta dane strat przez API tak samo jak przed wyłączeniem", async () => {
    const przed = await daneStrat(magazyn);
    expect(przed.stan.error).toBeNull();
    expect(przed.straty.error).toBeNull();
    expect(przed.stan.data?.length).toBeGreaterThan(0);
    expect(przed.straty.data?.length).toBeGreaterThan(0);

    const { error } = await zapisz(
      adminA,
      [{ widok: "magazyn.straty", rola: "warehouse", dozwolony: false }],
      await wersja(adminA),
    );
    expect(error).toBeNull();

    const { data: wiersze, error: bladOdczytu } = await magazyn.klient
      .from("uprawnienia_widokow")
      .select("widok, dozwolony")
      .eq("widok", "magazyn.straty");
    expect(bladOdczytu).toBeNull();
    expect(wiersze).toEqual([{ widok: "magazyn.straty", dozwolony: false }]);

    const po = await daneStrat(magazyn);
    expect(po.stan.error).toBeNull();
    expect(po.straty.error).toBeNull();
    expect(po.stan.data).toEqual(przed.stan.data);
    expect(po.straty.data).toEqual(przed.straty.data);
  });

  it("stan matrycy po teście jest przywrócony do stanu sprzed testu", async () => {
    const po = await przywrocMatryce();
    expect(po).toEqual(stanPoczatkowy);
  });
});
