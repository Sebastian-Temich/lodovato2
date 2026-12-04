// Test charakteryzujący daty dostawy zamówienia B2B (#9, Z-07; ADR-003 pkt 1).
// Kalendarz w koszyku (src/components/b2b/CartDrawer.tsx:155-157, react-day-picker) zwraca datę o
// północy czasu lokalnego, a useSubmitB2BOrder wysyła deliveryDate.toISOString().split('T')[0]
// (src/hooks/useB2B.ts:279), czyli datę w UTC. W Polsce północ lokalna to 22:00 lub 23:00 UTC dnia
// poprzedniego. Oczekiwane zachowanie: RPC dostaje datę wybraną w kalendarzu.
// Znany błąd: B-603 (docs/wydanie/techniczna/weryfikacja-kodu-M1.md). Kod src/ bez zmian (zasada M1).
import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { format } from "date-fns";

// Strefa przeglądarki użytkownika w Polsce. Bez niej (np. CI w UTC) poprawna naprawa, która formatuje
// datę w czasie lokalnym, też dałaby 2026-07-02 i test.fails zostałby zielony po naprawie (review #20).
// Node stosuje zmianę process.env.TZ od razu; plik działa w osobnym procesie (pool forks, isolate).
const POPRZEDNIA_STREFA = process.env.TZ;
process.env.TZ = "Europe/Warsaw";
afterAll(() => {
  if (POPRZEDNIA_STREFA === undefined) delete process.env.TZ;
  else process.env.TZ = POPRZEDNIA_STREFA;
});

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/contexts/AuthContext", async () => {
  const { UZYTKOWNIK_TESTOWY } = await import("./pomocnicze/atrapa-supabase");
  return { useAuth: () => ({ user: { id: UZYTKOWNIK_TESTOWY } }) };
});

import { atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo } from "./pomocnicze/atrapa-supabase";
import { useSubmitB2BOrder } from "@/hooks/useB2B";
import type { CartItem } from "@/types/admin";

// Data wybrana w kalendarzu w przeglądarce w Polsce: 3 lipca 2026, 00:00 czasu lokalnego (CEST, UTC+2),
// tak jak zwraca ją react-day-picker (północ w strefie przeglądarki).
const TRZECI_LIPCA_PL = new Date(2026, 6, 3);

function argumentyZamowienia(): Record<string, unknown> {
  const [wywolanie] = zapytaniaDo("rpc:submit_b2b_order");
  const [[args]] = argumentyOperacji(wywolanie, "rpc");
  return args as Record<string, unknown>;
}

async function zlozZamowienie(dataDostawy: Date) {
  const koszyk = [{ flavorId: "smak-1", quantity: 2 }] as unknown as CartItem[];
  const { result } = renderHook(() => useSubmitB2BOrder(), { wrapper: opakowanieZapytan() });
  // Atrapa rpc zwraca data: null, więc hook rzuca po wywołaniu RPC; liczy się tylko to, co wysłał.
  await act(() => result.current.mutateAsync({ cart: koszyk, deliveryDate: dataDostawy, notes: "" }).catch(() => undefined));
}

describe("data dostawy zamówienia B2B (useSubmitB2BOrder, src/hooks/useB2B.ts:276-281)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
  });

  test("środowisko: test działa w strefie Europe/Warsaw, a data lokalna to 2026-07-03 (proponowana naprawa ją zachowuje)", () => {
    expect(TRZECI_LIPCA_PL.toISOString()).toBe("2026-07-02T22:00:00.000Z");
    expect(TRZECI_LIPCA_PL.getTimezoneOffset()).toBe(-120);
    expect(format(TRZECI_LIPCA_PL, "yyyy-MM-dd")).toBe("2026-07-03");
  });

  test("RPC submit_b2b_order dostaje pozycje koszyka jako flavor_id i quantity", async () => {
    await zlozZamowienie(TRZECI_LIPCA_PL);
    expect(argumentyZamowienia()._items).toEqual([{ flavor_id: "smak-1", quantity: 2 }]);
  });

  test.fails("B-603: RPC dostaje datę dostawy wybraną w kalendarzu w Polsce (2026-07-03), a nie dzień wcześniej", async () => {
    await zlozZamowienie(TRZECI_LIPCA_PL);
    expect(argumentyZamowienia()._delivery_date).toBe("2026-07-03");
  });
});
