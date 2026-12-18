// „Dostawy” punktu sprzedaży (issue #222, T64; W-85/K4, K6, K8; ADR-039 pkt 7). IncomingDeliveries punktu
// z prawdziwymi hookami src/hooks/useIncomingDeliveries.ts na atrapie klienta Supabase
// (tests/jednostkowe/pomocnicze/atrapa-supabase) z tabelami w pamięci (filtry eq, in, is, gte).
// Przejście od logowania przez menu punktu: e2e/dostawy/W-85-dostawy-odbiorcy.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { atrapa, opakowanieZapytan, type Wynik, type Zapytanie } from "../../../tests/jednostkowe/pomocnicze/atrapa-supabase";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { IncomingDeliveries } from "./IncomingDeliveries";

type Wiersz = Record<string, unknown>;

const PUNKT = "punkt-1";
const ZAPOTRZEBOWANIE = "e0000000-0000-4000-8000-00000000ab12";
const DZIEN = 24 * 60 * 60 * 1000;
const dniTemu = (dni: number) => new Date(Date.now() - dni * DZIEN).toISOString();

let tabele: Record<string, Wiersz[]> = {};

function wynik(z: Zapytanie): Wynik {
  let wiersze = [...(tabele[z.tabela] ?? [])];
  for (const { metoda, args } of z.operacje) {
    const [kolumna, wartosc] = args as [string, unknown];
    if (metoda === "eq") wiersze = wiersze.filter((w) => w[kolumna] === wartosc);
    if (metoda === "in") wiersze = wiersze.filter((w) => (wartosc as unknown[]).includes(w[kolumna]));
    if (metoda === "is") wiersze = wiersze.filter((w) => (w[kolumna] ?? null) === wartosc);
    if (metoda === "gte") wiersze = wiersze.filter((w) => w[kolumna] != null && String(w[kolumna]) >= String(wartosc));
  }
  return { data: wiersze, error: null };
}

function przystanek(id: string, pola: Wiersz, smak: string): void {
  tabele.delivery_points.push({
    id,
    name: "Punkt Rynek",
    address: "ul. Rynek 2",
    location_id: PUNKT,
    status: "pending",
    recipient_confirmed: false,
    recipient_confirmed_at: null,
    archived_at: null,
    delivery_date: "2026-12-18",
    delivered_at: null,
    driver_id: "kierowca-1",
    truck_id: null,
    transfer_order_id: null,
    ...pola,
  });
  tabele.delivery_items.push({ delivery_point_id: id, quantity: 3, flavors: { name: smak }, production_batches: null });
}

function ustawBaze(): void {
  tabele = {
    delivery_points: [],
    delivery_items: [],
    // Stary przystanek bez truck_id: nadawca to auto kierowcy (#179 pkt 4).
    pos_locations: [{ id: "auto-1", name: "Auto Kierowcy", type: "truck", leader_id: "kierowca-1" }],
    transfer_orders: [{ id: "zl-pos", recipient_type: "pos", order_id: ZAPOTRZEBOWANIE }],
    b2b_orders: [],
  };
  przystanek("p-w-drodze", { transfer_order_id: "zl-pos" }, "Śmietanka");
  przystanek("p-5-dni", { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: dniTemu(5) }, "Czekolada sprzed 5 dni");
  przystanek("p-31-dni", { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: dniTemu(31) }, "Truskawka sprzed 31 dni");
}

function potwierdzenieJakWBazie(nazwa: string, args: unknown): Wynik {
  const { _point_id } = args as { _point_id: string };
  const punkt = tabele.delivery_points.find((p) => p.id === _point_id);
  if (nazwa !== "potwierdz_dostawe_odbiorcy" || !punkt) return { data: null, error: { code: "42501", message: "Dostawę potwierdza odbiorca." } };
  if (punkt.recipient_confirmed) return { data: null, error: { code: "P0001", message: "Ta dostawa jest już potwierdzona." } };
  Object.assign(punkt, { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: new Date().toISOString() });
  return { data: { id: _point_id, status: "delivered" }, error: null };
}

async function otworzDostawy(onBack = () => {}) {
  render(<IncomingDeliveries locationId={PUNKT} onBack={onBack} />, { wrapper: opakowanieZapytan() });
  const wDrodze = await screen.findByRole("region", { name: "W drodze" });
  return { wDrodze, historia: screen.getByRole("region", { name: "Historia" }) };
}

async function potwierdz(wDrodze: HTMLElement) {
  fireEvent.click(await within(wDrodze).findByRole("button", { name: "Potwierdzam dostawę" }));
  const okno = await screen.findByRole("alertdialog", { name: "Potwierdzenie dostawy" });
  fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));
  return okno;
}

beforeEach(() => {
  atrapa.wyczysc();
  ustawBaze();
  atrapa.ustawOdpowiedzi(wynik);
  atrapa.ustawOdpowiedziRpc(potwierdzenieJakWBazie);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("W-85/K4: dostawa do punktu sprzedaży", () => {
  test("dostawa w trasie jest w „W drodze” z autem kierowcy i skrótem zapotrzebowania w oknie (bez numeru)", async () => {
    const { wDrodze } = await otworzDostawy();

    const karta = (await within(wDrodze).findByText("Śmietanka")).closest("[data-dostawa]") as HTMLElement;
    expect(within(karta).getByText("Dostawa od: Auto Kierowcy")).toBeInTheDocument();
    expect(within(karta).getByText("3 szt.")).toBeInTheDocument();
    fireEvent.click(within(karta).getByRole("button", { name: "Potwierdzam dostawę" }));
    const okno = await screen.findByRole("alertdialog", { name: "Potwierdzenie dostawy" });
    expect(within(okno).getByText("Potwierdzić dostawę zamówienia #AB12? Tej operacji nie można cofnąć.")).toBeInTheDocument();
  });

  test("kierownik punktu potwierdza: potwierdz_dostawe_odbiorcy, „Dostawa potwierdzona.”, dostawa w „Historii”", async () => {
    const { wDrodze, historia } = await otworzDostawy();
    await potwierdz(wDrodze);

    expect(await screen.findByText("Dostawa potwierdzona.")).toBeInTheDocument();
    const wywolania = atrapa.historia.filter((z) => z.tabela.startsWith("rpc:"));
    expect(wywolania.map((z) => [z.tabela, z.operacje[0].args[0]])).toEqual([
      ["rpc:potwierdz_dostawe_odbiorcy", { _point_id: "p-w-drodze" }],
    ]);
    await within(wDrodze).findByText("Brak dostaw w drodze.");
    expect(await within(historia).findByText("Śmietanka")).toBeInTheDocument();
  });

  test("„Wróć” prowadzi na Start punktu", async () => {
    const wroc = vi.fn();
    await otworzDostawy(wroc);

    fireEvent.click(screen.getByRole("button", { name: "Wróć" }));
    expect(wroc).toHaveBeenCalledTimes(1);
  });
});

describe("W-85/K6: dostawa już potwierdzona w punkcie", () => {
  test("drugie potwierdzenie: „Ta dostawa jest już potwierdzona.”, lista odświeżona, jedno zapisane potwierdzenie", async () => {
    const { wDrodze } = await otworzDostawy();
    fireEvent.click(await within(wDrodze).findByRole("button", { name: "Potwierdzam dostawę" }));
    const okno = await screen.findByRole("alertdialog", { name: "Potwierdzenie dostawy" });
    potwierdzenieJakWBazie("potwierdz_dostawe_odbiorcy", { _point_id: "p-w-drodze" });
    const potwierdzonoO = tabele.delivery_points.find((p) => p.id === "p-w-drodze")?.recipient_confirmed_at;

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    expect(await screen.findByText("Ta dostawa jest już potwierdzona.")).toBeInTheDocument();
    await within(wDrodze).findByText("Brak dostaw w drodze.");
    expect(tabele.delivery_points.find((p) => p.id === "p-w-drodze")?.recipient_confirmed_at).toBe(potwierdzonoO);
  });
});

describe("W-85/K8: „Historia” punktu z ostatnich 30 dni", () => {
  test("dostawy potwierdzone 31 i 5 dni temu: w „Historii” tylko ta sprzed 5 dni", async () => {
    const { historia } = await otworzDostawy();

    expect(await within(historia).findByText("Czekolada sprzed 5 dni")).toBeInTheDocument();
    expect(screen.queryByText("Truskawka sprzed 31 dni")).toBeNull();
  });

  test("bez dostaw: oba komunikaty pustego stanu i „Wróć”", async () => {
    tabele.delivery_points = [];
    const { wDrodze, historia } = await otworzDostawy();

    expect(within(wDrodze).getByText("Brak dostaw w drodze.")).toBeInTheDocument();
    expect(within(historia).getByText("Brak potwierdzonych dostaw z ostatnich 30 dni.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Wróć" })).toBeEnabled());
  });
});
