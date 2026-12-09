// Numer zamówienia B2B w szczegółach dostawy kierowcy (issue #117, T31; W-61/K11, Z9; ADR-030 pkt 10).
// Ścieżka jak w /logistics › Trasy (LogisticsDriverRoute): useDriverDeliveries → DeliveryDetail. Atrapa
// klienta Supabase w pamięci (tests/jednostkowe/pomocnicze), bez sieci.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { atrapa, opakowanieZapytan, type Wynik } from "../../../tests/jednostkowe/pomocnicze/atrapa-supabase";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { DeliveryDetail } from "./DeliveryDetail";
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
  return <DeliveryDetail point={punkt} onBack={() => {}} onConfirm={() => {}} />;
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
    // jsdom nie ma canvas: pole podpisu (SignatureCanvas) dostaje brak kontekstu, jak przeglądarka bez 2D.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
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
    expect(screen.getByRole("button", { name: "POTWIERDŹ DOSTAWĘ" })).toBeVisible();
  });
});
