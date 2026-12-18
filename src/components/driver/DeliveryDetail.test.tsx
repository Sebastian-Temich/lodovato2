// Numer zamówienia B2B w szczegółach dostawy kierowcy (issue #117, T31; W-61/K11, Z9; ADR-030 pkt 10) i
// przystanek bez potwierdzenia dostawy i podpisu w „Trasach” i „Auto” (issue #222, T64; W-85/K7).
// Ścieżka jak w /logistics › Trasy (LogisticsDriverRoute): useDriverDeliveries → DeliveryDetail, a w
// /logistics › Auto: LogisticsVehicle → przystanek. Atrapa klienta Supabase w pamięci
// (tests/jednostkowe/pomocnicze), bez sieci; mapa trasy „Auto” (Leaflet) zastąpiona pustą atrapą.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { atrapa, opakowanieZapytan, type Wynik } from "../../../tests/jednostkowe/pomocnicze/atrapa-supabase";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/components/driver/DeliveryMap", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/driver/DeliveryMap")>()),
  DeliveryMap: () => null,
}));

import { DeliveryDetail } from "./DeliveryDetail";
import { LogisticsVehicle } from "@/components/logistics/LogisticsVehicle";
import { useDriverDeliveries } from "@/hooks/useDeliveries";

const KLIENT = "Kawiarnia Tychy";
const NUMER_1 = "20261209_kawiarniatychy";
const NUMER_2 = "20261209_kawiarniatychy_2";

const ZAMOWIENIE_1 = "e0000000-0000-4000-8000-0000000000e1";
const ZAMOWIENIE_2 = "e0000000-0000-4000-8000-0000000000e2";
const ZAPOTRZEBOWANIE = "e0000000-0000-4000-8000-0000000000e3";

/** Punkty trasy kierowcy: dwie dostawy B2B tego samego klienta, punkt sprzedaży i dostawa bez zlecenia. */
const PUNKTY = [
  { id: "p-b2b-1", name: KLIENT, address: "ul. Rynek 1, Tychy", transfer_order_id: "z-b2b-1" },
  { id: "p-b2b-2", name: KLIENT, address: "ul. Rynek 1, Tychy", transfer_order_id: "z-b2b-2" },
  { id: "p-pos", name: "Punkt Rynek", address: "ul. Rynek 2, Tychy", transfer_order_id: "z-pos" },
  { id: "p-bez", name: "Punkt bez zlecenia", address: "ul. Rynek 3, Tychy", transfer_order_id: null },
].map((p) => ({ ...p, status: "pending", delivered_at: null, delivery_date: "2026-12-09", location_id: null }));

const ZLECENIA = [
  { id: "z-b2b-1", recipient_type: "b2b", order_id: ZAMOWIENIE_1 },
  { id: "z-b2b-2", recipient_type: "b2b", order_id: ZAMOWIENIE_2 },
  { id: "z-pos", recipient_type: "pos", order_id: ZAPOTRZEBOWANIE },
];

const ZAMOWIENIA = [
  { id: ZAMOWIENIE_1, order_number: NUMER_1 },
  { id: ZAMOWIENIE_2, order_number: NUMER_2 },
];

function odpowiedzi(z: { tabela: string }): Wynik {
  if (z.tabela === "delivery_points") return { data: PUNKTY, error: null };
  if (z.tabela === "transfer_orders") return { data: ZLECENIA, error: null };
  if (z.tabela === "b2b_orders") return { data: ZAMOWIENIA, error: null };
  return { data: [], error: null };
}

/** Szczegół jednej dostawy z trasy kierowcy (jak po „ROZPOCZNIJ” w LogisticsDriverRoute). */
function SzczegolDostawy({ punktId }: { punktId: string }) {
  const { data: punkty = [], isError } = useDriverDeliveries();
  if (isError) return <p>Błąd trasy</p>;
  const punkt = punkty.find((p) => p.id === punktId);
  if (!punkt) return <p>Wczytywanie trasy</p>;
  return <DeliveryDetail point={punkt} onBack={() => {}} />;
}

async function otworz(punktId: string) {
  render(<SzczegolDostawy punktId={punktId} />, { wrapper: opakowanieZapytan() });
  const nazwa = PUNKTY.find((p) => p.id === punktId)!.name;
  return screen.findByRole("heading", { name: nazwa });
}

const numerPodNazwa = (naglowek: HTMLElement) => naglowek.nextElementSibling?.textContent;

describe("DeliveryDetail: numer zamówienia dostawy B2B (W-61/K11)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedzi(odpowiedzi);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("dostawa B2B pokazuje numer swojego zamówienia pod nazwą klienta", async () => {
    const naglowek = await otworz("p-b2b-1");

    expect(screen.getByText(NUMER_1, { exact: true })).toBeVisible();
    expect(numerPodNazwa(naglowek)).toBe(NUMER_1);
  });

  test("dwie dostawy tego samego klienta z dwóch zamówień: każda pokazuje swój numer", async () => {
    const pierwsza = await otworz("p-b2b-1");
    expect(numerPodNazwa(pierwsza)).toBe(NUMER_1);
    expect(screen.queryByText(NUMER_2, { exact: true })).toBeNull();
    cleanup();

    const druga = await otworz("p-b2b-2");
    expect(numerPodNazwa(druga)).toBe(NUMER_2);
    expect(screen.queryByText(NUMER_1, { exact: true })).toBeNull();
  });

  test.each([
    ["dostawa do punktu sprzedaży (zlecenie pos)", "p-pos", "ul. Rynek 2, Tychy"],
    ["dostawa bez zlecenia wydania", "p-bez", "ul. Rynek 3, Tychy"],
  ])("%s: bez numeru i bez błędu, pod nazwą adres jak dziś", async (_opis, punktId, adres) => {
    const naglowek = await otworz(punktId);

    expect(numerPodNazwa(naglowek)).toBe(adres);
    expect(screen.queryByText(/^\d{8}_/)).toBeNull();
    expect(screen.queryByText("Błąd trasy")).toBeNull();
  });
});

/** Przycisk potwierdzenia dostawy w dowolnej dawnej postaci (Trasy N7, Auto N6). */
const PRZYCISK_POTWIERDZENIA = /potwierd|dostarczono|częściowa dostawa|nie dostarczono/i;

describe("W-85/K7: przystanek bez potwierdzenia dostawy i bez podpisu", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedzi(odpowiedzi);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("„Trasy”: przystanek kierowcy ma pozycje i „Nawiguj”, bez przycisku potwierdzenia, zmiany ilości i pola podpisu", async () => {
    atrapa.ustawOdpowiedzi((z) => {
      if (z.tabela === "delivery_items") {
        return {
          data: [{ id: "poz-1", delivery_point_id: "p-pos", flavor_id: "smak-1", quantity: 4, batch_id: "partia-1", flavors: { name: "Śmietanka", color: "#fff" } }],
          error: null,
        };
      }
      return odpowiedzi(z);
    });
    await otworz("p-pos");

    expect(await screen.findByText("Śmietanka")).toBeVisible();
    expect(screen.getByText("4 szt.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Nawiguj do: Punkt Rynek (otwiera Google Maps)" })).toBeVisible();
    // Jedyny przycisk to powrót do listy: bez potwierdzenia, bez „+/−” ilości.
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: PRZYCISK_POTWIERDZENIA })).toBeNull();
    expect(screen.queryByText(/podpis/i)).toBeNull();
    expect(document.querySelector("canvas")).toBeNull();
    // Nic nie woła starych funkcji potwierdzenia.
    expect(atrapa.historia.some((z) => z.tabela.startsWith("rpc:potwierdz"))).toBe(false);
  });

  test("„Auto”: przystanek auta logistyka ma pozycje i „Nawiguj”, bez „Dostarczono w całości”, „Częściowa dostawa”, „Nie dostarczono” i pola podpisu", async () => {
    atrapa.ustawOdpowiedzi((z) => {
      const pojedynczy = z.operacje.some((o) => o.metoda === "maybeSingle");
      if (z.tabela === "pos_locations") return { data: pojedynczy ? { id: "auto-1" } : [], error: null };
      if (z.tabela === "delivery_points") {
        return {
          data: [{ id: "p-auto", name: "Punkt Auta", address: "ul. Auta 1", status: "pending", delivery_date: "2026-12-18", location_id: null, delivered_at: null, lat: null, lng: null }],
          error: null,
        };
      }
      if (z.tabela === "delivery_items") {
        return { data: [{ id: "poz-a", delivery_point_id: "p-auto", flavor_id: "smak-1", quantity: 3, batch_id: "partia-1", flavors: { name: "Czekolada" } }], error: null };
      }
      return { data: [], error: null };
    });
    render(<LogisticsVehicle />, { wrapper: opakowanieZapytan() });

    fireEvent.click(await screen.findByRole("button", { name: /Punkt Auta/ }));

    expect(await screen.findByRole("button", { name: "← Powrót" })).toBeVisible();
    expect(screen.getByText("Czekolada")).toBeVisible();
    expect(screen.getByText("3 szt.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Nawiguj do: Punkt Auta (otwiera Google Maps)" })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: PRZYCISK_POTWIERDZENIA })).toBeNull();
    expect(screen.queryByText(/podpis/i)).toBeNull();
    expect(document.querySelector("canvas")).toBeNull();
  });
});
