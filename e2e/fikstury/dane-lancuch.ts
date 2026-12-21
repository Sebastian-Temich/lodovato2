import { test as base } from "@playwright/test";
import { DaneOperacji, MROZNIA_ID, godzinTemu, type KontoTestowe, type Lokalizacja, type Partia, type Smak } from "./dane-operacje";

// Dane testu całego łańcucha (W-76, issue #151, T49). Wszystko spoza seeda (R4): siedem kont z rolami
// łańcucha, punkt sprzedaży z kierownikiem i optimum kategorii, punkt klienta hurtowego, dwa auta, dwa
// smaki z unikalną nazwą i partia dojrzała (R5). Zapis i sprzątanie jak w DaneOperacji (klucz
// service_role lokalnego Supabase, job CI e2e); dodatkowo sprzątanie tego, co w trakcie testu zapisuje
// aplikacja: zamówienie klienta z rezerwacjami, inwentaryzacja i zapotrzebowanie punktu.

/** Uczestnicy łańcucha: po jednym koncie na panel (W-76 R2). */
export interface UczestnicyLancucha {
  produkcja: KontoTestowe;
  magazyn: KontoTestowe;
  logistyk: KontoTestowe;
  autoLogistyka: Lokalizacja;
  kierowca: KontoTestowe;
  autoKierowcy: Lokalizacja;
  kierownik: KontoTestowe;
  punkt: Lokalizacja;
  klient: KontoTestowe;
  hurtownia: Lokalizacja;
  /** Konto obserwujące liczby firmy w panelu /admin (do N17 rola prezesa, od W-89 administrator). */
  administrator: KontoTestowe;
}

export interface ScenaLancucha extends UczestnicyLancucha {
  /** Smak zamówienia hurtowego: bez partii na starcie, partię rejestruje produkcja w teście (K1). */
  smakHurt: Smak;
  /** Smak zapotrzebowania punktu (kategoria `kategoria`), z partią dojrzałą w mroźni. */
  smakPunkt: Smak;
  kategoria: string;
  partiaDojrzala: Partia;
  /** Nazwa Mroźni Centralnej (nagłówek kolumny „Stanu globalnego”). */
  nazwaMrozni: string;
}

/** Ilości łańcucha: jedno źródło dla przygotowania danych i oczekiwań testu. */
export const ILOSCI = {
  /** Partia dojrzała smaku punktu w mroźni (R5: produkcja sprzed ponad 18 h). */
  dojrzala: 6,
  /** Partia smaku hurtowego rejestrowana przez produkcję (K1). */
  nowaPartia: 4,
  /** Zamówienie klienta hurtowego (K2). */
  zamowienie: 2,
  /** Optimum kategorii punktu i stan szafy w inwentaryzacji: brak = optimum − szafa (K3). */
  optimumKategorii: 3,
  szafaPunktu: 1,
  /** „B2B Widoczne” smaku hurtowego (dostępność katalogu = min(widoczne, PEŁNE) − rezerwacje). */
  widoczneB2B: 10,
} as const;

/** Brak w kategorii po inwentaryzacji = kuwety kompletowane i dostarczane do punktu. */
export const BRAK_PUNKTU = ILOSCI.optimumKategorii - ILOSCI.szafaPunktu;

export class DaneLancucha extends DaneOperacji {
  private readonly klienci: string[] = [];

  private blad(co: string, error: { message: string } | null): void {
    if (error) throw new Error(`Fikstura dane-lancuch: ${co}: ${error.message}`);
  }

  /** Smak z flagą B2B i liczbą „B2B Widoczne” (katalog klienta i „Mroźnia” administratora). */
  async smakB2b(opis: string, widoczne: number): Promise<Smak> {
    const smak = await this.smak(opis);
    const { error } = await this.db
      .from("flavors")
      .update({ is_b2b_available: true, b2b_visible_qty: widoczne })
      .eq("id", smak.id);
    this.blad("flaga B2B smaku", error);
    return smak;
  }

  /** Optimum kategorii punktu (pos_ice_optimal_levels): brak liczy inwentaryzacja punktu. */
  async optimumKategorii(punkt: Lokalizacja, kategoria: string, ilosc: number): Promise<void> {
    const { error } = await this.db
      .from("pos_ice_optimal_levels")
      .insert({ pos_id: punkt.id, category: kategoria, optimal_qty: ilosc });
    this.blad("optimum kategorii", error);
  }

  /** Pojemność witryny i szafy punktu (zajętość w „Stanie POS” administratora). */
  async pojemnosc(punkt: Lokalizacja, witryna: number, szafa: number): Promise<void> {
    const { error } = await this.db
      .from("pos_locations")
      .update({ display_capacity: witryna, freezer_capacity: szafa, has_display_case: true, has_pos_freezer: true })
      .eq("id", punkt.id);
    this.blad("pojemność punktu", error);
  }

  /** Siedem kont łańcucha z lokalizacjami (W-76 R2, R4). */
  async uczestnicy(): Promise<UczestnicyLancucha> {
    const produkcja = await this.konto("production_manager", "Produkcja");
    const magazyn = await this.konto("warehouse", "Magazyn");
    const { konto: logistyk, auto: autoLogistyka } = await this.kontoZAutem("logistics", "Logistyk");
    const { konto: kierowca, auto: autoKierowcy } = await this.kontoZAutem("driver", "Kierowca");
    const kierownik = await this.konto("pos_leader", "Kierownik");
    const punkt = await this.lokalizacja("pos", "Kiosk", kierownik.id);
    const klient = await this.konto("b2b_client", "Klient");
    this.klienci.push(klient.id);
    const hurtownia = await this.lokalizacja("b2b_virtual", "Hurtownia", klient.id);
    // N17 (issue #242, W-89): rola ceo nie istnieje (wyzwalacz straz_roli_bez_prezesa), obserwator ma rolę admin.
    const administrator = await this.konto("admin", "Administrator");
    return { produkcja, magazyn, logistyk, autoLogistyka, kierowca, autoKierowcy, kierownik, punkt, klient, hurtownia, administrator };
  }

  /** Cała scena łańcucha przed otwarciem paneli. */
  async scena(): Promise<ScenaLancucha> {
    const uczestnicy = await this.uczestnicy();
    const kategoria = this.nazwa("Kategoria");
    const smakHurt = await this.smakB2b("Lody hurt", ILOSCI.widoczneB2B);
    const smakPunkt = await this.smak("Lody punkt", { kategoria });
    const partiaDojrzala = await this.partia(smakPunkt, { ilosc: ILOSCI.dojrzala, produkcja: godzinTemu(30) });
    await this.optimumKategorii(uczestnicy.punkt, kategoria, ILOSCI.optimumKategorii);
    await this.pojemnosc(uczestnicy.punkt, 10, 10);
    const { name: nazwaMrozni } = await this.wiersz<{ name: string }>("pos_locations", MROZNIA_ID, "name");
    return { ...uczestnicy, smakHurt, smakPunkt, kategoria, partiaDojrzala, nazwaMrozni };
  }

  /** Zamówienia klienta (najnowsze pierwsze). */
  async zamowieniaKlienta(klientId: string): Promise<{ id: string; status: string; order_number: string; delivery_date: string }[]> {
    const { data, error } = await this.db
      .from("b2b_orders")
      .select("id, status, order_number, delivery_date")
      .eq("client_id", klientId)
      .order("created_at", { ascending: false });
    this.blad("zamówienia klienta", error);
    return data ?? [];
  }

  /** Zapotrzebowania punktu (najnowsze pierwsze). */
  async zapotrzebowaniaPunktu(punktId: string): Promise<{ id: string; status: string }[]> {
    const { data, error } = await this.db
      .from("pos_requests")
      .select("id, status")
      .eq("location_id", punktId)
      .order("created_at", { ascending: false });
    this.blad("zapotrzebowania punktu", error);
    return data ?? [];
  }

  /** Stan smaku w lokalizacji z ledgera (wszystkie partie smaku). */
  async stanSmaku(smak: Smak, lokalizacjaId: string): Promise<number> {
    let suma = 0;
    for (const partia of await this.partieSmaku(smak.id)) suma += await this.stan(partia.id, lokalizacjaId);
    return suma;
  }

  /**
   * Najpierw to, co zapisała aplikacja dla klienta testu (rezerwacje i pozycje jego zamówień), potem
   * sprzątanie DaneOperacji. Inwentaryzacje, zapotrzebowania, optima i dostawy punktu usuwa kaskada i
   * sprzątanie lokalizacji testu.
   */
  override async sprzataj(): Promise<void> {
    const bledy: string[] = [];
    if (this.klienci.length > 0) {
      const { data } = await this.db.from("b2b_orders").select("id").in("client_id", this.klienci);
      const zamowienia = (data ?? []).map((z: { id: string }) => z.id);
      if (zamowienia.length > 0) {
        for (const tabela of ["b2b_reservations", "b2b_order_items"]) {
          const { error } = await this.db.from(tabela).delete().in("order_id", zamowienia);
          if (error) bledy.push(`${tabela}: ${error.message}`);
        }
      }
    }
    if (bledy.length > 0) console.warn(`Sprzątanie łańcucha ${this.znacznik} niepełne: ${bledy.join("; ")}`);
    await super.sprzataj();
  }
}

/** `test` z fiksturą `dane` (DaneLancucha, sprzątana po teście). */
export const test = base.extend<{ dane: DaneLancucha }>({
  dane: async ({ browserName }, zapewnij) => {
    const dane = new DaneLancucha(browserName);
    try {
      await zapewnij(dane);
    } finally {
      await dane.sprzataj();
    }
  },
});

export { expect } from "@playwright/test";
export { MROZNIA_ID };
