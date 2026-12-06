// Data dostawy zamówienia B2B w strefach innych niż polska (issue #79, T20, N8; W-44/K2; ADR-025 pkt 4,
// ADR-026 pkt 5). Kalendarz zwraca północ lokalną klikniętego dnia w strefie przeglądarki; RPC dostaje
// ten sam dzień w każdej strefie (bez przeliczania na UTC ani na Europe/Warsaw). Osobny plik, bo strefa
// procesu zmienia się tu w trakcie testów (plik działa w osobnym procesie, pool forks).
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const POPRZEDNIA_STREFA = process.env.TZ;
function przywrocStrefe() {
  if (POPRZEDNIA_STREFA === undefined) delete process.env.TZ;
  else process.env.TZ = POPRZEDNIA_STREFA;
}
afterEach(przywrocStrefe);
afterAll(przywrocStrefe);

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

function dataDostawyWyslana(): unknown {
  const [wywolanie] = zapytaniaDo("rpc:submit_b2b_order");
  const [[args]] = argumentyOperacji(wywolanie, "rpc");
  return (args as Record<string, unknown>)._delivery_date;
}

async function zlozZamowienie(dataDostawy: Date) {
  const koszyk = [{ flavorId: "smak-1", quantity: 2 }] as unknown as CartItem[];
  const { result } = renderHook(() => useSubmitB2BOrder(), { wrapper: opakowanieZapytan() });
  // Atrapa rpc zwraca data: null, więc hook rzuca po wywołaniu RPC; liczy się tylko to, co wysłał.
  await act(() => result.current.mutateAsync({ cart: koszyk, deliveryDate: dataDostawy, notes: "" }).catch(() => undefined));
}

describe("data dostawy zamówienia B2B w innych strefach (useSubmitB2BOrder, W-44/K2)", () => {
  beforeEach(() => atrapa.wyczysc());

  const STREFY: [string, number][] = [
    ["UTC", 0],
    ["America/New_York", 240],
  ];

  for (const [strefa, przesuniecie] of STREFY) {
    test(`B-603: w strefie ${strefa} RPC dostaje dzień wybrany w kalendarzu (2026-07-03)`, async () => {
      process.env.TZ = strefa;
      const trzeciLipca = new Date(2026, 6, 3);
      // Sprawdzenie, że zmiana strefy procesu zadziałała (inaczej test nic by nie dowodził).
      expect(trzeciLipca.getTimezoneOffset()).toBe(przesuniecie);
      await zlozZamowienie(trzeciLipca);
      expect(dataDostawyWyslana()).toBe("2026-07-03");
    });
  }
});
