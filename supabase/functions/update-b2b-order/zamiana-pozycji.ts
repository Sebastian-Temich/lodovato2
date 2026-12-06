// Zamiana pozycji i rezerwacji zamówienia hurtowego (issue #70, T19, N7; karta W-40, B-615; ADR-022
// pkt 3–4, ADR-024 pkt 2, 5). Bez importów z adresów URL: klienci Supabase przychodzą jako parametry,
// więc moduł działa w funkcji serwerowej (Deno) i w teście jednostkowym Vitest z atrapą klienta.
//
// Nowa baza: jedna operacja public.zamien_pozycje_zamowienia_b2b wołana klientem z tokenem użytkownika
// (auth.uid() to administrator, kontrola is_admin_or_ceo w funkcji bazy). Stara baza bez N7 (PostgREST
// PGRST202): zapis jak dziś kluczem service_role, z kontrolą błędu każdego kroku (W-40 R4). Każdy inny
// błąd funkcji bazy kończy edycję błędem bez zapisu zapasowego (funkcja mogła odrzucić zapis celowo).
// Dane żądania trafiają do bazy wyłącznie jako parametry (W-40 R3).

export interface PozycjaZamowienia {
  flavorId: string;
  quantity: number;
  price: number;
}

export interface BladBazy {
  code?: string;
  message?: string;
}

export interface WynikZapisu {
  error: BladBazy | null;
}

/** Klient z tokenem użytkownika: potrzebne tylko wywołanie funkcji bazy. */
export interface KlientZTokenem {
  rpc(nazwa: string, argumenty: Record<string, unknown>): PromiseLike<WynikZapisu>;
}

/** Klient service_role zapisu zapasowego: tylko usuwanie po zamówieniu i wstawianie wierszy. */
export interface KlientTabel {
  from(tabela: string): {
    delete(): { eq(kolumna: string, wartosc: string): PromiseLike<WynikZapisu> };
    insert(wiersze: Record<string, unknown>[]): PromiseLike<WynikZapisu>;
  };
}

/** Błąd edycji z kodem i komunikatem bazy (bez danych żądania). */
export class BladZamianyPozycji extends Error {
  readonly kod: string | undefined;

  constructor(blad: BladBazy) {
    super(blad.message ?? "Błąd zapisu zamówienia");
    this.name = "BladZamianyPozycji";
    this.kod = blad.code;
  }
}

/** Funkcji bazy nie ma (stara baza bez N7): wyłącznie kod PostgREST PGRST202 (ADR-024 pkt 2). */
export function czyBrakFunkcjiBazy(blad: BladBazy | null | undefined): boolean {
  return blad?.code === "PGRST202";
}

function sprawdz(wynik: WynikZapisu): void {
  if (wynik.error) throw new BladZamianyPozycji(wynik.error);
}

/** Zapis zapasowy na starej bazie: kroki jak przed N7, każdy z kontrolą błędu; błąd przerywa dalsze kroki. */
async function zapiszKrokPoKroku(serwis: KlientTabel, orderId: string, pozycje: PozycjaZamowienia[]): Promise<void> {
  sprawdz(await serwis.from("b2b_order_items").delete().eq("order_id", orderId));
  sprawdz(await serwis.from("b2b_reservations").delete().eq("order_id", orderId));
  if (pozycje.length === 0) return;
  sprawdz(
    await serwis.from("b2b_order_items").insert(
      pozycje.map((p) => ({ order_id: orderId, flavor_id: p.flavorId, quantity: p.quantity, price: p.price })),
    ),
  );
  sprawdz(
    await serwis.from("b2b_reservations").insert(
      pozycje.map((p) => ({ order_id: orderId, flavor_id: p.flavorId, quantity: p.quantity, is_active: true })),
    ),
  );
}

/** Zastępuje pozycje i rezerwacje zamówienia; rzuca BladZamianyPozycji przy każdym błędzie. */
export async function zamienPozycjeZamowienia(
  uzytkownik: KlientZTokenem,
  serwis: KlientTabel,
  orderId: string,
  pozycje: PozycjaZamowienia[],
): Promise<void> {
  const { error } = await uzytkownik.rpc("zamien_pozycje_zamowienia_b2b", { _order_id: orderId, _items: pozycje });
  if (!error) return;
  if (!czyBrakFunkcjiBazy(error)) throw new BladZamianyPozycji(error);
  await zapiszKrokPoKroku(serwis, orderId, pozycje);
}
