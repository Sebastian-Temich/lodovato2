// Braki magazynu suchego z najnowszego raportu każdego punktu (issue #93, T23; W-53/K4, ADR-028 pkt 7).
// Błąd: B-321 (zakładka „Braki” brała pozycje 50 ostatnich raportów wszystkich punktów, a kafelek
// „Braki Suche” całą historię).
//
// pobierzBrakiSuche czyta widok braki_suche_najnowsze; na starej bazie (PGRST205, 42P01) liczy to samo
// na ekranie. Atrapa klienta Supabase w pamięci (własna, bez sieci): tabele punktów, raportów, pozycji
// i produktów; filtry eq/in/gt, sortowanie i limit jak w PostgREST. Wiersze widoku liczy tu niezależna
// definicja wzorem SQL z migracji (distinct on location_id, created_at desc, id desc).
import { beforeEach, describe, expect, test, vi } from "vitest";

type Wiersz = Record<string, unknown>;
type Blad = { code: string; message: string };

const PUNKT_A = "b0000000-0000-4000-8000-0000000003a1";
const PUNKT_B = "b0000000-0000-4000-8000-0000000003b1";
const PUNKT_C = "b0000000-0000-4000-8000-0000000003c1";
const PUNKT_D = "b0000000-0000-4000-8000-0000000003d1";
const PROD_1 = "d0000000-0000-4000-8000-000000000301";
const PROD_2 = "d0000000-0000-4000-8000-000000000302";
const PROD_3 = "d0000000-0000-4000-8000-000000000303";

function dane(): Record<string, Wiersz[]> {
  return {
    pos_locations: [
      { id: PUNKT_A, name: "Punkt A", type: "pos" },
      { id: PUNKT_B, name: "Punkt B", type: "pos" },
      { id: PUNKT_C, name: "Punkt C bez raportów", type: "pos" },
      { id: PUNKT_D, name: "Magazyn D", type: "warehouse" },
    ],
    dry_products: [
      { id: PROD_1, name: "Kubki" },
      { id: PROD_2, name: "Serwetki" },
      { id: PROD_3, name: "Wafle" },
    ],
    dry_stock_reports: [
      // A: starszy raport z brakiem, najnowszy z dwoma brakami.
      { id: "r0000000-a-1", location_id: PUNKT_A, created_at: "2026-12-01T08:00:00Z" },
      { id: "r0000000-a-2", location_id: PUNKT_A, created_at: "2026-12-05T08:00:00Z" },
      // B: starszy raport z brakiem 9, najnowszy bez braku (B-321).
      { id: "r0000000-b-1", location_id: PUNKT_B, created_at: "2026-12-02T08:00:00Z" },
      { id: "r0000000-b-2", location_id: PUNKT_B, created_at: "2026-12-06T08:00:00Z" },
      // D: dwa raporty z tą samą chwilą zapisu: wygrywa większe id.
      { id: "r0000000-d-1", location_id: PUNKT_D, created_at: "2026-12-04T08:00:00Z" },
      { id: "r0000000-d-2", location_id: PUNKT_D, created_at: "2026-12-04T08:00:00Z" },
    ],
    dry_stock_report_items: [
      { report_id: "r0000000-a-1", product_id: PROD_1, current_qty: 0, optimal_qty: 10, shortage_qty: 10 },
      { report_id: "r0000000-a-2", product_id: PROD_1, current_qty: 4, optimal_qty: 10, shortage_qty: 6 },
      { report_id: "r0000000-a-2", product_id: PROD_2, current_qty: 1, optimal_qty: 5, shortage_qty: 4 },
      { report_id: "r0000000-a-2", product_id: PROD_3, current_qty: 8, optimal_qty: 8, shortage_qty: 0 },
      { report_id: "r0000000-b-1", product_id: PROD_1, current_qty: 1, optimal_qty: 10, shortage_qty: 9 },
      { report_id: "r0000000-b-2", product_id: PROD_1, current_qty: 10, optimal_qty: 10, shortage_qty: 0 },
      { report_id: "r0000000-d-1", product_id: PROD_3, current_qty: 0, optimal_qty: 3, shortage_qty: 3 },
      { report_id: "r0000000-d-2", product_id: PROD_2, current_qty: 2, optimal_qty: 5, shortage_qty: 3 },
    ],
  };
}

/** Wiersze widoku braki_suche_najnowsze dla danych `t` (definicja z ADR-028 pkt 5). */
function wierszeWidoku(t: Record<string, Wiersz[]>): Wiersz[] {
  const najnowszy = new Map<unknown, Wiersz>();
  for (const r of t.dry_stock_reports) {
    const obecny = najnowszy.get(r.location_id);
    if (
      !obecny ||
      String(r.created_at) > String(obecny.created_at) ||
      (r.created_at === obecny.created_at && String(r.id) > String(obecny.id))
    ) {
      najnowszy.set(r.location_id, r);
    }
  }
  const wynik: Wiersz[] = [];
  for (const n of najnowszy.values()) {
    for (const i of t.dry_stock_report_items) {
      if (i.report_id !== n.id || Number(i.shortage_qty) <= 0) continue;
      wynik.push({
        location_id: n.location_id,
        location_name: t.pos_locations.find((l) => l.id === n.location_id)?.name ?? null,
        report_id: n.id,
        report_created_at: n.created_at,
        product_id: i.product_id,
        product_name: t.dry_products.find((p) => p.id === i.product_id)?.name ?? null,
        current_qty: i.current_qty,
        optimal_qty: i.optimal_qty,
        shortage_qty: i.shortage_qty,
      });
    }
  }
  return wynik;
}

const stan: { tabele: Record<string, Wiersz[]>; bladWidoku: Blad | null; bladTabeli: Record<string, Blad> } = {
  tabele: dane(),
  bladWidoku: null,
  bladTabeli: {},
};
const wywolania: string[] = [];

type Operacja =
  | { op: "eq"; kol: string; w: unknown }
  | { op: "in"; kol: string; w: unknown[] }
  | { op: "gt"; kol: string; w: number }
  | { op: "order"; kol: string; rosnaco: boolean }
  | { op: "limit"; n: number };

function wykonaj(tabela: string, ops: Operacja[]): { data: Wiersz[] | null; error: Blad | null } {
  wywolania.push(tabela);
  if (tabela === "braki_suche_najnowsze") {
    return stan.bladWidoku ? { data: null, error: stan.bladWidoku } : { data: wierszeWidoku(stan.tabele), error: null };
  }
  if (stan.bladTabeli[tabela]) return { data: null, error: stan.bladTabeli[tabela] };
  let wiersze = [...(stan.tabele[tabela] ?? [])];
  const sortowanie: { kol: string; rosnaco: boolean }[] = [];
  let limit: number | null = null;
  for (const o of ops) {
    if (o.op === "eq") wiersze = wiersze.filter((w) => w[o.kol] === o.w);
    if (o.op === "in") wiersze = wiersze.filter((w) => o.w.includes(w[o.kol]));
    if (o.op === "gt") wiersze = wiersze.filter((w) => Number(w[o.kol]) > o.w);
    if (o.op === "order") sortowanie.push({ kol: o.kol, rosnaco: o.rosnaco });
    if (o.op === "limit") limit = o.n;
  }
  wiersze.sort((a, b) => {
    for (const s of sortowanie) {
      const x = String(a[s.kol]);
      const y = String(b[s.kol]);
      if (x !== y) return (x < y ? -1 : 1) * (s.rosnaco ? 1 : -1);
    }
    return 0;
  });
  return { data: limit === null ? wiersze : wiersze.slice(0, limit), error: null };
}

function zapytanie(tabela: string) {
  const ops: Operacja[] = [];
  const q = {
    select: () => q,
    eq: (kol: string, w: unknown) => (ops.push({ op: "eq", kol, w }), q),
    in: (kol: string, w: unknown[]) => (ops.push({ op: "in", kol, w }), q),
    gt: (kol: string, w: number) => (ops.push({ op: "gt", kol, w }), q),
    order: (kol: string, o?: { ascending?: boolean }) => (ops.push({ op: "order", kol, rosnaco: o?.ascending ?? true }), q),
    limit: (n: number) => (ops.push({ op: "limit", n }), q),
    then: <T>(ok: (w: ReturnType<typeof wykonaj>) => T, nie?: (e: unknown) => T) =>
      Promise.resolve(wykonaj(tabela, ops)).then(ok, nie),
  };
  return q;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (tabela: string) => zapytanie(tabela) },
}));

import { pobierzBrakiSuche } from "@/hooks/useAdmin";

describe("pobierzBrakiSuche: widok i zapas na starej bazie (B-321, W-53/K4)", () => {
  beforeEach(() => {
    stan.tabele = dane();
    stan.bladWidoku = null;
    stan.bladTabeli = {};
    wywolania.length = 0;
  });

  test("B-321: widok daje braki najnowszego raportu każdego punktu, bez starszych raportów", async () => {
    const braki = await pobierzBrakiSuche();

    expect(wywolania).toEqual(["braki_suche_najnowsze"]);
    expect(braki.map((b) => [b.locationName, b.productName, b.currentQty, b.optimalQty, b.shortageQty])).toEqual([
      ["Magazyn D", "Serwetki", 2, 5, 3],
      ["Punkt A", "Kubki", 4, 10, 6],
      ["Punkt A", "Serwetki", 1, 5, 4],
    ]);
    expect(braki.some((b) => b.locationName === "Punkt B")).toBe(false);
  });

  test.each([
    ["PGRST205", "Could not find the table 'public.braki_suche_najnowsze' in the schema cache"],
    ["42P01", 'relation "public.braki_suche_najnowsze" does not exist'],
  ])("B-321: przy błędzie %s wynik zapasu równy wynikowi widoku dla tych samych danych", async (code, message) => {
    const zWidoku = await pobierzBrakiSuche();

    stan.bladWidoku = { code, message };
    wywolania.length = 0;
    const zZapasu = await pobierzBrakiSuche();

    expect(zZapasu).toEqual(zWidoku);
    expect(zZapasu).toHaveLength(3);
    // Zapas: widok, punkty, najnowszy raport każdego punktu (4), pozycje i produkty.
    expect(wywolania[0]).toBe("braki_suche_najnowsze");
    expect(wywolania.filter((t) => t === "dry_stock_reports")).toHaveLength(4);
  });

  test("B-321: zapas: punkt, którego najnowszy raport nie ma braków, znika (brak 9 ze starszego raportu nie wraca)", async () => {
    stan.bladWidoku = { code: "PGRST205", message: "brak widoku" };

    const braki = await pobierzBrakiSuche();

    expect(braki.filter((b) => b.locationName === "Punkt B")).toEqual([]);
    expect(braki.some((b) => b.shortageQty === 9)).toBe(false);
  });

  test("B-321: zapas bez raportów daje pustą listę", async () => {
    stan.bladWidoku = { code: "42P01", message: "brak widoku" };
    stan.tabele.dry_stock_reports = [];

    await expect(pobierzBrakiSuche()).resolves.toEqual([]);
  });

  test("B-321: zapas: produkt usunięty daje nazwę „?” tak jak widok", async () => {
    stan.tabele.dry_products = stan.tabele.dry_products.filter((p) => p.id !== PROD_2);
    const zWidoku = await pobierzBrakiSuche();
    stan.bladWidoku = { code: "PGRST205", message: "brak widoku" };

    const zZapasu = await pobierzBrakiSuche();

    expect(zZapasu).toEqual(zWidoku);
    expect(zZapasu.filter((b) => b.productName === "?")).toHaveLength(2);
  });

  test("B-321: inny błąd widoku (42501) daje błąd, bez zapasu", async () => {
    stan.bladWidoku = { code: "42501", message: "permission denied for view braki_suche_najnowsze" };

    await expect(pobierzBrakiSuche()).rejects.toMatchObject({ code: "42501" });
    expect(wywolania).toEqual(["braki_suche_najnowsze"]);
  });

  test("B-321: błąd zapytania w zapasie daje błąd", async () => {
    stan.bladWidoku = { code: "PGRST205", message: "brak widoku" };
    stan.bladTabeli.dry_stock_reports = { code: "PGRST000", message: "błąd" };

    await expect(pobierzBrakiSuche()).rejects.toMatchObject({ code: "PGRST000" });
  });
});
