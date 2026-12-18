// „Dostawy” klienta B2B (issue #222, T64; W-85/K2, K6, K8, stany ekranu karty W-85; ADR-039 pkt 7).
// B2BIncomingDeliveries z prawdziwymi hookami src/hooks/useIncomingDeliveries.ts na atrapie klienta
// Supabase (tests/jednostkowe/pomocnicze/atrapa-supabase) z tabelami w pamięci: filtry eq, in, is i gte
// zapytań działają na wierszach, więc „W drodze” i „Historia” wynikają z tych samych warunków co w bazie.
// Przejście od logowania przez menu klienta: e2e/dostawy/W-85-dostawy-odbiorcy.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { atrapa, opakowanieZapytan, type Wynik, type Zapytanie } from "../../../tests/jednostkowe/pomocnicze/atrapa-supabase";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { B2BIncomingDeliveries } from "./IncomingDeliveries";
import { KLUCZE_NA_ZYWO } from "@/lib/naZywo";

type Wiersz = Record<string, unknown>;

const LOKALIZACJA = "lok-klienta";
const DZIEN = 24 * 60 * 60 * 1000;
const dniTemu = (dni: number) => new Date(Date.now() - dni * DZIEN).toISOString();

let tabele: Record<string, Wiersz[]> = {};

/** Wiersze tabeli po filtrach zapytania (eq, in, is, gte); pozostałe operacje bez wpływu. */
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

/** Przystanek do lokalizacji klienta z jedną pozycją smaku `smak`. */
function przystanek(id: string, pola: Wiersz, smak: string): void {
  tabele.delivery_points.push({
    id,
    name: "Kawiarnia Testowa",
    address: "ul. Testowa 1",
    location_id: LOKALIZACJA,
    status: "pending",
    recipient_confirmed: false,
    recipient_confirmed_at: null,
    archived_at: null,
    delivery_date: "2026-12-18",
    delivered_at: null,
    driver_id: "kierowca-1",
    truck_id: "auto-1",
    transfer_order_id: null,
    ...pola,
  });
  tabele.delivery_items.push({ delivery_point_id: id, quantity: 2, flavors: { name: smak }, production_batches: { batch_number: `P-${id}` } });
}

function ustawBaze(): void {
  tabele = {
    delivery_points: [],
    delivery_items: [],
    pos_locations: [{ id: "auto-1", name: "Auto Testowe 1", type: "truck", leader_id: "kierowca-1" }],
    transfer_orders: [{ id: "zl-1", recipient_type: "b2b", order_id: "zam-1" }],
    b2b_orders: [{ id: "zam-1", order_number: "20261218_kawiarnia" }],
  };
  // W drodze od wczoraj (data dostawy inna niż dziś też widoczna, karta „Przypadki brzegowe”).
  przystanek("p-w-drodze", { transfer_order_id: "zl-1", delivery_date: "2026-12-17" }, "Smak w drodze");
  przystanek("p-5-dni", { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: dniTemu(5) }, "Smak sprzed 5 dni");
  przystanek("p-31-dni", { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: dniTemu(31) }, "Smak sprzed 31 dni");
  przystanek("p-inny-odbiorca", { location_id: "lok-innego-klienta" }, "Smak innego klienta");
}

/** potwierdz_dostawe_odbiorcy jak w bazie (ADR-039 pkt 3): drugie potwierdzenie → P0001. */
function potwierdzenieJakWBazie(nazwa: string, args: unknown): Wynik {
  const { _point_id } = args as { _point_id: string };
  const punkt = tabele.delivery_points.find((p) => p.id === _point_id);
  if (nazwa !== "potwierdz_dostawe_odbiorcy" || !punkt) return { data: null, error: { code: "42501", message: "Dostawę potwierdza odbiorca." } };
  if (punkt.recipient_confirmed) return { data: null, error: { code: "P0001", message: "Ta dostawa jest już potwierdzona." } };
  Object.assign(punkt, { status: "delivered", recipient_confirmed: true, recipient_confirmed_at: new Date().toISOString() });
  return { data: { id: _point_id, status: "delivered" }, error: null };
}

function zapytaniaPrzystankow(): number {
  return atrapa.historia.filter((z) => z.tabela === "delivery_points").length;
}

async function otworzDostawy() {
  render(<B2BIncomingDeliveries locationId={LOKALIZACJA} />, { wrapper: opakowanieZapytan() });
  const wDrodze = await screen.findByRole("region", { name: "W drodze" });
  const historia = screen.getByRole("region", { name: "Historia" });
  return { wDrodze, historia };
}

async function otworzOknoPotwierdzenia(wDrodze: HTMLElement) {
  fireEvent.click(await within(wDrodze).findByRole("button", { name: "Potwierdzam dostawę" }));
  return screen.findByRole("alertdialog", { name: "Potwierdzenie dostawy" });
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

describe("W-85/K2: dostawa „W drodze” u klienta B2B", () => {
  test("zamówienie w trasie jest w „W drodze” z nadawcą, numerem, pozycjami i „Potwierdzam dostawę”; dostawa innego odbiorcy nie", async () => {
    const { wDrodze } = await otworzDostawy();

    const karta = (await within(wDrodze).findByText("Smak w drodze")).closest("[data-dostawa]") as HTMLElement;
    expect(karta).toHaveAttribute("data-dostawa", "p-w-drodze");
    expect(within(karta).getByText("Dostawa od: Auto Testowe 1")).toBeInTheDocument();
    expect(within(karta).getByText("20261218_kawiarnia")).toBeInTheDocument();
    expect(within(karta).getByText("2 szt.")).toBeInTheDocument();
    expect(within(karta).getByRole("button", { name: "Potwierdzam dostawę" })).toBeEnabled();
    expect(within(wDrodze).getAllByRole("button", { name: "Potwierdzam dostawę" })).toHaveLength(1);
    expect(screen.queryByText("Smak innego klienta")).toBeNull();
  });

  test("okno potwierdzenia z tekstem Z1, fokus na „Anuluj”; „Anuluj” nie zapisuje", async () => {
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    expect(within(okno).getByText("Potwierdzić dostawę zamówienia 20261218_kawiarnia? Tej operacji nie można cofnąć.")).toBeInTheDocument();
    const anuluj = within(okno).getByRole("button", { name: "Anuluj" });
    await waitFor(() => expect(anuluj).toHaveFocus());
    expect(within(okno).getByRole("button", { name: "Tak, potwierdzam" })).toBeEnabled();

    fireEvent.click(anuluj);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(atrapa.historia.some((z) => z.tabela.startsWith("rpc:"))).toBe(false);
  });

  test("„Tak, potwierdzam”: potwierdz_dostawe_odbiorcy, komunikat „Dostawa potwierdzona.”, dostawa w „Historii” z datą i godziną", async () => {
    const { wDrodze, historia } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    expect(await screen.findByText("Dostawa potwierdzona.")).toHaveAttribute("aria-live", "polite");
    const wywolania = atrapa.historia.filter((z) => z.tabela.startsWith("rpc:"));
    expect(wywolania.map((z) => [z.tabela, z.operacje[0].args[0]])).toEqual([
      ["rpc:potwierdz_dostawe_odbiorcy", { _point_id: "p-w-drodze" }],
    ]);
    await within(wDrodze).findByText("Brak dostaw w drodze.");
    const wpis = (await within(historia).findByText("Smak w drodze")).closest("[data-dostawa-historia]") as HTMLElement;
    expect(within(wpis).getByText(/^Potwierdzona/)).toBeInTheDocument();
    expect(wpis.querySelector("time")?.textContent).toMatch(/\d{4}, \d{2}:\d{2}$/);
  });

  test("w trakcie zapisu przycisk okna zablokowany z „Potwierdzam…”; drugie kliknięcie nie wysyła drugi raz", async () => {
    let zakoncz: (w: Wynik) => void = () => {};
    atrapa.ustawOdpowiedziRpc(() => new Promise<Wynik>((gotowe) => (zakoncz = gotowe)) as unknown as Wynik);
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));
    const wTrakcie = await within(okno).findByRole("button", { name: "Potwierdzam…" });
    expect(wTrakcie).toBeDisabled();
    expect(within(okno).getByRole("button", { name: "Anuluj" })).toBeDisabled();
    fireEvent.click(wTrakcie);

    zakoncz({ data: null, error: null });
    await screen.findByText("Dostawa potwierdzona.");
    expect(atrapa.historia.filter((z) => z.tabela.startsWith("rpc:"))).toHaveLength(1);
  });
});

describe("W-85/K6: dostawa już potwierdzona", () => {
  test("drugie potwierdzenie (np. z innego urządzenia): „Ta dostawa jest już potwierdzona.” i odświeżona lista", async () => {
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);
    // Inne urządzenie odbiorcy potwierdziło dostawę po otwarciu listy.
    potwierdzenieJakWBazie("potwierdz_dostawe_odbiorcy", { _point_id: "p-w-drodze" });
    const przed = zapytaniaPrzystankow();

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    expect(await screen.findByText("Ta dostawa jest już potwierdzona.")).toBeInTheDocument();
    await waitFor(() => expect(zapytaniaPrzystankow()).toBeGreaterThan(przed));
    await within(wDrodze).findByText("Brak dostaw w drodze.");
    expect(screen.queryByText("Dostawa potwierdzona.")).toBeNull();
  });

  test("błąd po naszej stronie: komunikat „Nie udało się…”, przycisk znowu aktywny, log z kodem bez identyfikatorów", async () => {
    const blad = vi.spyOn(console, "error").mockImplementation(() => {});
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: { code: "XX000", message: "awaria" } }));
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    expect(await screen.findByText("Nie udało się potwierdzić dostawy. Spróbuj ponownie.")).toBeInTheDocument();
    await waitFor(() => expect(within(wDrodze).getByRole("button", { name: "Potwierdzam dostawę" })).toBeEnabled());
    expect(blad).toHaveBeenCalledWith("Potwierdzenie dostawy: błąd zapisu", "XX000");
    expect(JSON.stringify(blad.mock.calls)).not.toContain("p-w-drodze");
  });

  test("konto spoza odbiorcy (42501): „Nie masz dostępu do tej dostawy.” i ostrzeżenie z kodem", async () => {
    const ostrzezenie = vi.spyOn(console, "warn").mockImplementation(() => {});
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: { code: "42501", message: "Dostawę potwierdza odbiorca." } }));
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    expect(await screen.findByText("Nie masz dostępu do tej dostawy.")).toBeInTheDocument();
    expect(ostrzezenie).toHaveBeenCalledWith("Potwierdzenie dostawy: brak dostępu", "42501");
  });
});

describe("W-85/K8: „Historia” z ostatnich 30 dni", () => {
  test("dostawy potwierdzone 31 i 5 dni temu: w „Historii” tylko ta sprzed 5 dni", async () => {
    const { historia } = await otworzDostawy();

    expect(await within(historia).findByText("Smak sprzed 5 dni")).toBeInTheDocument();
    expect(within(historia).queryByText("Smak sprzed 31 dni")).toBeNull();
    expect(screen.queryByText("Smak sprzed 31 dni")).toBeNull();
    // Zapytanie „Historii” ogranicza potwierdzenia do 30 dni wstecz (gte recipient_confirmed_at).
    const granica = atrapa.historia
      .filter((z) => z.tabela === "delivery_points")
      .flatMap((z) => z.operacje.filter((o) => o.metoda === "gte").map((o) => o.args));
    expect(granica).toHaveLength(1);
    expect(granica[0][0]).toBe("recipient_confirmed_at");
    const dni = (Date.now() - new Date(granica[0][1] as string).getTime()) / DZIEN;
    expect(dni).toBeCloseTo(30, 2);
  });

  test("bez dostaw: „Brak dostaw w drodze.” i „Brak potwierdzonych dostaw z ostatnich 30 dni.”", async () => {
    tabele.delivery_points = [];
    const { wDrodze, historia } = await otworzDostawy();

    expect(within(wDrodze).getByText("Brak dostaw w drodze.")).toBeInTheDocument();
    expect(within(historia).getByText("Brak potwierdzonych dostaw z ostatnich 30 dni.")).toBeInTheDocument();
  });
});

describe("Dostawa dostarczona przed N16 bez potwierdzenia odbiorcy (ADR-039 pkt 5)", () => {
  test("jest w „W drodze”, a „Potwierdzam dostawę” woła potwierdz_odbior zamiast potwierdz_dostawe_odbiorcy", async () => {
    tabele.delivery_points = tabele.delivery_points.filter((p) => p.id !== "p-w-drodze");
    przystanek("p-stara", { status: "delivered", delivered_at: dniTemu(2) }, "Smak sprzed N16");
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: null }));
    const { wDrodze } = await otworzDostawy();
    const okno = await otworzOknoPotwierdzenia(wDrodze);

    fireEvent.click(within(okno).getByRole("button", { name: "Tak, potwierdzam" }));

    await screen.findByText("Dostawa potwierdzona.");
    const wywolania = atrapa.historia.filter((z) => z.tabela.startsWith("rpc:"));
    expect(wywolania.map((z) => [z.tabela, z.operacje[0].args[0]])).toEqual([["rpc:potwierdz_odbior", { _point_id: "p-stara" }]]);
  });
});

describe("Odświeżanie na żywo „Dostaw” odbiorcy (ADR-033, ADR-039 pkt 7)", () => {
  test("zmiany delivery_points i b2b_orders unieważniają „W drodze” i „Historię” (przedrostek incoming-deliveries)", () => {
    for (const tabela of ["delivery_points", "b2b_orders"] as const) {
      expect(KLUCZE_NA_ZYWO[tabela].map((k) => k[0])).toContain("incoming-deliveries");
    }
  });
});
