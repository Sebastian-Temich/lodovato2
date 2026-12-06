// Ilość braków przesyłana przez ekran inwentaryzacji (issue #85, T21, N9; W-46/K4, W-48/K7;
// ADR-027 pkt 3). Błąd: B-121 (pozycje zapotrzebowania z ilością 0).
//
// Nowy ekran na starej bazie (chmura, bez N9): funkcja submit_pos_inventory_v2 czyta ilość pozycji z
// pola quantity, więc useSubmitInventory dodaje do każdej pozycji _shortages pole quantity równe
// shortage_qty. Pozostałe pola, argumenty rpc i obsługa błędów zostają jak przed N9.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { atrapa, opakowanieZapytan } from "./pomocnicze/atrapa-supabase";
import { useSubmitInventory, type ShortageItem } from "@/hooks/usePOSInventory";

const PUNKT_ID = "b0000000-0000-4000-8000-000000000002";
const SMAK_ID = "d0000000-0000-4000-8000-000000000001";
const PRODUKT_SUCHY_ID = "c0000000-0000-4000-8000-000000000001";
const ZADANIE_ID = "7e570000-0000-4000-8000-000000000085";

const BRAKI: ShortageItem[] = [
  { shortage_type: "classic", reference_key: "chocolate", optimal_qty: 4, current_qty: 2, shortage_qty: 2 },
  { shortage_type: "category", reference_key: "Owocowe", optimal_qty: 6, current_qty: 2, shortage_qty: 4 },
  { shortage_type: "dry", reference_key: PRODUKT_SUCHY_ID, optimal_qty: 3, current_qty: 2, shortage_qty: 1 },
];

function wywolaniaRpc() {
  return atrapa.historia
    .filter((z) => z.tabela === "rpc:submit_pos_inventory_v2")
    .map((z) => z.operacje[0].args[0] as Record<string, unknown>);
}

async function zapiszInwentaryzacje(braki: ShortageItem[]) {
  const { result } = renderHook(() => useSubmitInventory(), { wrapper: opakowanieZapytan() });
  let wynik: unknown;
  await act(async () => {
    wynik = await result.current.mutateAsync({
      locationId: PUNKT_ID,
      iceItems: [{ flavorId: SMAK_ID, displayTopGrams: 1200, displayBottomGrams: 800, freezerUnits: 3 }],
      dryItems: [{ dryProductId: PRODUKT_SUCHY_ID, quantity: 2 }],
      shortages: braki,
      clientRequestId: ZADANIE_ID,
      emptyContainers: 1,
    });
  });
  return wynik;
}

describe("useSubmitInventory: ilość braków w _shortages (B-121, W-46/K4)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedziRpc(() => ({
      data: { inventory_id: "inw-1", has_shortages: true, idempotent: false },
      error: null,
    }));
  });

  test("B-121: każda pozycja _shortages ma quantity równe shortage_qty", async () => {
    await zapiszInwentaryzacje(BRAKI);

    const [args] = wywolaniaRpc();
    const braki = args._shortages as Array<Record<string, unknown>>;
    expect(braki).toHaveLength(3);
    for (const b of braki) {
      expect(b.quantity).toBe(b.shortage_qty);
    }
  });

  test("B-121: argumenty rpc submit_pos_inventory_v2 jak przed N9, z dodanym tylko quantity w _shortages", async () => {
    const wynik = await zapiszInwentaryzacje(BRAKI);

    expect(wywolaniaRpc()).toEqual([
      {
        _location_id: PUNKT_ID,
        _items: [{ flavor_id: SMAK_ID, display_top_grams: 1200, display_bottom_grams: 800, freezer_units: 3 }],
        _dry_items: [{ dry_product_id: PRODUKT_SUCHY_ID, quantity: 2 }],
        _shortages: [
          { shortage_type: "classic", reference_key: "chocolate", optimal_qty: 4, current_qty: 2, shortage_qty: 2, quantity: 2 },
          { shortage_type: "category", reference_key: "Owocowe", optimal_qty: 6, current_qty: 2, shortage_qty: 4, quantity: 4 },
          { shortage_type: "dry", reference_key: PRODUKT_SUCHY_ID, optimal_qty: 3, current_qty: 2, shortage_qty: 1, quantity: 1 },
        ],
        _client_request_id: ZADANIE_ID,
        _empty_containers: 1,
      },
    ]);
    expect(wynik).toEqual({ inventoryId: "inw-1", hasShortages: true, idempotent: false });
  });

  test("B-121: bez braków _shortages jest pustą listą", async () => {
    await zapiszInwentaryzacje([]);

    const [args] = wywolaniaRpc();
    expect(args._shortages).toEqual([]);
  });

  test("B-121: obsługa błędu DUPLICATE_FLAVOR bez zmian", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({
      data: null,
      error: { code: "P0001", message: "DUPLICATE_FLAVOR:Czekolada", details: null, hint: null },
    }));

    await expect(zapiszInwentaryzacje(BRAKI)).rejects.toThrow('Smak "Czekolada" dodany dwa razy — usuń duplikat.');
  });
});
