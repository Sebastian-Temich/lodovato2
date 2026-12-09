import { describe, expect, it } from 'vitest';
import { dodajRuchyPoInwentaryzacji, wszystkieStrony, type RuchStanu, type WierszStanu } from './stanEfektywny';

// Review iteracji 1 (#151): PostgREST zwraca najwyżej 1000 wierszy na zapytanie, więc ruchy i
// inwentaryzacje czytamy stronami do pierwszej niepełnej strony.
describe('wszystkieStrony', () => {
  const zrodlo = Array.from({ length: 2501 }, (_, i) => i);
  const strona = (rozmiar: number) => {
    const zakresy: Array<[number, number]> = [];
    const pobierz = async (od: number, doIndeksu: number) => {
      zakresy.push([od, doIndeksu]);
      return { data: zrodlo.slice(od, doIndeksu + 1), error: null };
    };
    return { zakresy, pobierz, rozmiar };
  };

  it('ponad 1000 wierszy: czyta kolejne strony do niepełnej, bez ucięcia', async () => {
    const s = strona(1000);
    const { wiersze, blad } = await wszystkieStrony(s.pobierz, s.rozmiar);
    expect(blad).toBeNull();
    expect(wiersze).toHaveLength(2501);
    expect(s.zakresy).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('liczba wierszy równa wielokrotności strony: dodatkowa pusta strona kończy odczyt', async () => {
    const zakresy: number[] = [];
    const { wiersze } = await wszystkieStrony(async (od, d) => {
      zakresy.push(od);
      return { data: zrodlo.slice(0, 2000).slice(od, d + 1), error: null };
    }, 1000);
    expect(wiersze).toHaveLength(2000);
    expect(zakresy).toEqual([0, 1000, 2000]);
  });

  it('błąd na kolejnej stronie zwraca błąd (stan bez doliczenia ruchów, a nie ucięta suma)', async () => {
    const blad = new Error('timeout');
    const { blad: wynik } = await wszystkieStrony(
      async (od, d) => (od === 0 ? { data: zrodlo.slice(od, d + 1), error: null } : { data: null, error: blad }),
      1000,
    );
    expect(wynik).toBe(blad);
  });
});

// W-76/K6 (issue #151): „Stan globalny” i „Całkowity stan” prezesa liczą punkt sprzedaży z ostatniej
// inwentaryzacji (widok location_effective_stock) i ruchów po niej, tak jak „Stan punktu” (usePOSStock)
// i „Stan POS” (pos_location_summary). Przed poprawką dostawa po inwentaryzacji nie zmieniała stanu punktu.

const PUNKT = 'punkt';
const MROZNIA = 'mroznia';
const INWENTARYZACJA = '2026-12-09T10:00:00.000+00:00';

function ruch(r: Partial<RuchStanu> & Pick<RuchStanu, 'quantity' | 'created_at'>): RuchStanu {
  return { from_location: null, to_location: null, flavor_id: 'smak', ...r };
}

describe('dodajRuchyPoInwentaryzacji', () => {
  const stan: WierszStanu[] = [
    { location_id: PUNKT, flavor_id: 'smak', current_qty: 1 },
    { location_id: MROZNIA, flavor_id: 'smak', current_qty: 4 },
  ];
  const ostatnie = new Map([[PUNKT, INWENTARYZACJA]]);

  it('dostawa po inwentaryzacji zwiększa stan punktu (#151, W-76/K6)', () => {
    const wynik = dodajRuchyPoInwentaryzacji(stan, ostatnie, [
      ruch({ from_location: 'auto', to_location: PUNKT, quantity: 2, created_at: '2026-12-09T10:05:00.000+00:00' }),
    ]);
    expect(wynik).toContainEqual({ location_id: PUNKT, flavor_id: 'smak', current_qty: 3 });
    expect(wynik).toContainEqual({ location_id: MROZNIA, flavor_id: 'smak', current_qty: 4 });
  });

  it('ruch z chwili inwentaryzacji (korekta zapisana razem z nią) i wcześniejszy nie zmieniają stanu', () => {
    const wynik = dodajRuchyPoInwentaryzacji(stan, ostatnie, [
      ruch({ to_location: PUNKT, quantity: 1, created_at: INWENTARYZACJA }),
      ruch({ to_location: PUNKT, quantity: 5, created_at: '2026-12-09T09:00:00.000+00:00' }),
    ]);
    expect(wynik).toContainEqual({ location_id: PUNKT, flavor_id: 'smak', current_qty: 1 });
  });

  it('sprzedaż po inwentaryzacji zmniejsza stan, najniżej do zera', () => {
    const wynik = dodajRuchyPoInwentaryzacji(stan, ostatnie, [
      ruch({ from_location: PUNKT, quantity: 3, created_at: '2026-12-09T11:00:00.000+00:00' }),
    ]);
    expect(wynik).toContainEqual({ location_id: PUNKT, flavor_id: 'smak', current_qty: 0 });
  });

  it('smak dostarczony po inwentaryzacji, którego w niej nie było, dostaje nowy wiersz', () => {
    const wynik = dodajRuchyPoInwentaryzacji(stan, ostatnie, [
      ruch({ to_location: PUNKT, flavor_id: 'nowy', quantity: 2, created_at: '2026-12-09T12:00:00.000+00:00' }),
    ]);
    expect(wynik).toContainEqual({ location_id: PUNKT, flavor_id: 'nowy', current_qty: 2 });
  });

  it('lokalizacja bez inwentaryzacji (mroźnia, auto, punkt liczony z ledgera) bez zmian', () => {
    const wynik = dodajRuchyPoInwentaryzacji(stan, ostatnie, [
      ruch({ from_location: MROZNIA, to_location: 'auto', quantity: 2, created_at: '2026-12-09T12:00:00.000+00:00' }),
    ]);
    expect(wynik).toEqual(stan);
  });
});
