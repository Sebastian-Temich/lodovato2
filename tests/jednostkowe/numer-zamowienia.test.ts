// Numer zamówienia B2B na ekranach i zapas na starej bazie bez kolumny order_number (issue #117, T31;
// W-61/K9, K11, K12; ADR-030 pkt 9, 10, 12).
//
// numerZamowienia(zamowienie, wariant) daje order_number, a bez niego dzisiejszy skrót UUID (pierwsze 8
// znaków albo 4 ostatnie wielkimi literami). Zapytania z jawną listą kolumn z order_number przy błędzie
// „kolumna nie istnieje” (42703, PGRST204) ponawiają się raz bez tej kolumny; inny błąd zostaje błędem.
// Atrapa klienta Supabase w pamięci (tests/jednostkowe/pomocnicze), bez sieci.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createElement } from "react";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { atrapa, opakowanieZapytan, zapytaniaDo, type Wynik, type Zapytanie } from "./pomocnicze/atrapa-supabase";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "00000000-0000-4000-8000-000000000001" } }),
}));

import { czyBrakKolumnyNumeru, numerZamowienia, zapytanieZNumerem } from "@/lib/numerZamowienia";
import { useB2BOrders, useSubmitB2BOrder } from "@/hooks/useB2B";
import { useAcceptedOrders } from "@/hooks/useLogistics";
import { useAdminB2BOrders } from "@/hooks/useAdminB2BOrders";
import { useDriverDeliveries } from "@/hooks/useDeliveries";
import { AdminCleanup } from "@/components/admin/AdminCleanup";

const ID = "3f2a9c1e-7b4d-4e8a-9f10-0a1b2c3dab12";
const NUMER = "20261208_kawiarniatychy";
const KLIENT = "c0000000-0000-4000-8000-000000000001";

const BRAK_KOLUMNY_42703 = {
  code: "42703",
  message: "column b2b_orders.order_number does not exist",
  details: null,
  hint: null,
};
const BRAK_KOLUMNY_PGRST204 = {
  code: "PGRST204",
  message: "Could not find the 'order_number' column of 'b2b_orders' in the schema cache",
  details: null,
  hint: null,
};
const INNY_BLAD = { code: "42501", message: "permission denied for table b2b_orders", details: null, hint: null };

const wybraneKolumny = (z: Zapytanie) =>
  String(z.operacje.find((o) => o.metoda === "select")?.args[0] ?? "");
const zNumerem = (z: Zapytanie) => wybraneKolumny(z).includes("order_number");

/** Odpowiedź b2b_orders: z kolumną numeru `bladNumeru` (albo wiersze z numerem), bez niej wiersze bez pola. */
function odpowiedziZamowien(wiersz: Record<string, unknown>, bladNumeru: unknown | null) {
  atrapa.ustawOdpowiedzi((z): Wynik => {
    if (z.tabela !== "b2b_orders") return { data: [], error: null };
    if (zNumerem(z)) {
      return bladNumeru ? { data: null, error: bladNumeru } : { data: [{ ...wiersz, order_number: NUMER }], error: null };
    }
    return { data: [wiersz], error: null };
  });
}

beforeEach(() => {
  atrapa.wyczysc();
});

describe("numerZamowienia: pełny numer albo dzisiejszy skrót (W-61/K9, K12)", () => {
  test("numer obecny → pełny numer w obu wariantach", () => {
    expect(numerZamowienia({ id: ID, order_number: NUMER }, "poczatek8")).toBe(NUMER);
    expect(numerZamowienia({ id: ID, order_number: NUMER }, "koniec4")).toBe(NUMER);
  });

  test("brak pola → skrót UUID: poczatek8 to pierwsze 8 znaków, koniec4 to 4 ostatnie wielkimi literami", () => {
    expect(numerZamowienia({ id: ID }, "poczatek8")).toBe("3f2a9c1e");
    expect(numerZamowienia({ id: ID }, "koniec4")).toBe("AB12");
  });

  test("numer null albo pusty → skrót UUID", () => {
    expect(numerZamowienia({ id: ID, order_number: null }, "koniec4")).toBe("AB12");
    expect(numerZamowienia({ id: ID, order_number: "" }, "poczatek8")).toBe("3f2a9c1e");
  });

  test("przedrostek i przyrostek dzisiejszego skrótu tylko przy skrócie, numer bez nich", () => {
    const opcje = { przedSkrotem: "#", poSkrocie: "…" };
    expect(numerZamowienia({ id: ID }, "koniec4", opcje)).toBe("#AB12…");
    expect(numerZamowienia({ id: ID, order_number: NUMER }, "koniec4", opcje)).toBe(NUMER);
  });
});

describe("zapytanieZNumerem: ponowienie bez kolumny na starej bazie (W-61/K12, ADR-030 pkt 12)", () => {
  test.each([
    ["42703", BRAK_KOLUMNY_42703],
    ["PGRST204", BRAK_KOLUMNY_PGRST204],
  ])("błąd %s → jedno ponowienie bez kolumny i wynik bez błędu", async (_kod, blad) => {
    const wykonaj = vi.fn((kolumna: boolean) =>
      Promise.resolve(kolumna ? { data: null, error: blad } : { data: [{ id: ID }], error: null }),
    );

    const wynik = await zapytanieZNumerem(wykonaj);

    expect(wykonaj.mock.calls).toEqual([[true], [false]]);
    expect(wynik).toEqual({ data: [{ id: ID }], error: null });
  });

  test("inny błąd → ten sam błąd, bez ponowienia", async () => {
    const wykonaj = vi.fn(() => Promise.resolve({ data: null, error: INNY_BLAD }));

    const wynik = await zapytanieZNumerem(wykonaj);

    expect(wykonaj).toHaveBeenCalledTimes(1);
    expect(wynik.error).toBe(INNY_BLAD);
  });

  test("czyBrakKolumnyNumeru rozpoznaje tylko 42703 i PGRST204", () => {
    expect(czyBrakKolumnyNumeru(BRAK_KOLUMNY_42703)).toBe(true);
    expect(czyBrakKolumnyNumeru(BRAK_KOLUMNY_PGRST204)).toBe(true);
    expect(czyBrakKolumnyNumeru(INNY_BLAD)).toBe(false);
    expect(czyBrakKolumnyNumeru(null)).toBe(false);
  });
});

describe("useB2BOrders: lista zamówień klienta z numerem (W-61/K9, K12)", () => {
  const wiersz = {
    id: ID,
    status: "submitted",
    delivery_date: "2026-12-10",
    notes: null,
    created_at: "2026-12-08T10:00:00Z",
    updated_at: "2026-12-08T10:00:00Z",
    b2b_order_items: [],
  };

  test("numer obecny → zamówienie ma order_number", async () => {
    odpowiedziZamowien(wiersz, null);
    const { result } = renderHook(() => useB2BOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((z) => z.order_number)).toEqual([NUMER]);
    expect(zapytaniaDo("b2b_orders")).toHaveLength(1);
  });

  test.each([
    ["42703", BRAK_KOLUMNY_42703],
    ["PGRST204", BRAK_KOLUMNY_PGRST204],
  ])("błąd %s → ponowienie bez order_number, lista bez błędu i ze skrótem", async (_kod, blad) => {
    odpowiedziZamowien(wiersz, blad);
    const { result } = renderHook(() => useB2BOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const [pierwsze, drugie] = zapytaniaDo("b2b_orders");
    expect(zNumerem(pierwsze)).toBe(true);
    expect(zNumerem(drugie)).toBe(false);
    expect(result.current.data).toHaveLength(1);
    expect(numerZamowienia(result.current.data![0], "koniec4")).toBe("AB12");
  });

  test("inny błąd → stan błędu, bez ponowienia", async () => {
    odpowiedziZamowien(wiersz, INNY_BLAD);
    const { result } = renderHook(() => useB2BOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(zapytaniaDo("b2b_orders")).toHaveLength(1);
  });
});

describe("useSubmitB2BOrder: numer z wyniku submit_b2b_order (W-61/K9, ADR-030 pkt 8)", () => {
  async function zloz(wynik: unknown) {
    atrapa.ustawOdpowiedziRpc(() => ({ data: wynik, error: null }));
    const { result } = renderHook(() => useSubmitB2BOrder(), { wrapper: opakowanieZapytan() });
    return result.current.mutateAsync({
      cart: [{ flavorId: "f1", flavorName: "Śmietanka", quantity: 1, price: 10 } as never],
      deliveryDate: new Date(2026, 11, 10),
      notes: "",
    });
  }

  test("wynik z order_number → zamówienie z numerem", async () => {
    await expect(zloz({ order_id: ID, items_count: 1, idempotent: false, order_number: NUMER })).resolves.toEqual({
      id: ID,
      order_number: NUMER,
    });
  });

  test("stara baza: wynik bez order_number → numer null (potwierdzenie pokaże skrót)", async () => {
    await expect(zloz({ order_id: ID, items_count: 1, idempotent: false })).resolves.toEqual({
      id: ID,
      order_number: null,
    });
  });
});

describe("useAcceptedOrders: kompletacja z numerem (W-61/K9, K12)", () => {
  const wiersz = { id: ID, client_id: KLIENT, delivery_date: "2026-12-10", status: "accepted", notes: null };

  test("numer obecny → zamówienie kompletacji ma order_number", async () => {
    odpowiedziZamowien(wiersz, null);
    const { result } = renderHook(() => useAcceptedOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((z) => z.order_number)).toEqual([NUMER]);
  });

  test.each([
    ["42703", BRAK_KOLUMNY_42703],
    ["PGRST204", BRAK_KOLUMNY_PGRST204],
  ])("błąd %s → ponowienie bez kolumny, lista bez błędu", async (_kod, blad) => {
    odpowiedziZamowien(wiersz, blad);
    const { result } = renderHook(() => useAcceptedOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(zapytaniaDo("b2b_orders").map(zNumerem)).toEqual([true, false]);
    expect(result.current.data?.map((z) => numerZamowienia(z, "koniec4"))).toEqual(["AB12"]);
  });

  test("inny błąd → stan błędu", async () => {
    odpowiedziZamowien(wiersz, INNY_BLAD);
    const { result } = renderHook(() => useAcceptedOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(zapytaniaDo("b2b_orders")).toHaveLength(1);
  });
});

describe("useAdminB2BOrders: select('*') przenosi order_number (W-61/K9, K12)", () => {
  test.each([
    ["nowa baza", { order_number: NUMER }, NUMER],
    ["stara baza bez kolumny", {}, null],
  ])("%s → order_number %s", async (_opis, dodatek, oczekiwany) => {
    atrapa.ustawOdpowiedzi((z) =>
      z.tabela === "b2b_orders"
        ? { data: [{ id: ID, client_id: KLIENT, status: "submitted", created_at: "2026-12-08T10:00:00Z", ...dodatek }], error: null }
        : { data: [], error: null },
    );
    const { result } = renderHook(() => useAdminB2BOrders(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((z) => z.order_number)).toEqual([oczekiwany]);
  });
});

describe("AdminCleanup: porządkowanie z numerem (W-61/K9, K12)", () => {
  const wiersz = { id: ID, status: "submitted", created_at: "2026-11-01T10:00:00Z", client_id: KLIENT, notes: "E2E" };

  test("numer obecny → wiersz pokazuje pełny numer bez wielokropka", async () => {
    odpowiedziZamowien(wiersz, null);
    render(createElement(AdminCleanup), { wrapper: opakowanieZapytan() });

    expect(await screen.findByText(NUMER, { exact: true })).toBeInTheDocument();
  });

  test.each([
    ["42703", BRAK_KOLUMNY_42703],
    ["PGRST204", BRAK_KOLUMNY_PGRST204],
  ])("błąd %s → ponowienie bez kolumny i dzisiejszy skrót „3f2a9c1e…”", async (_kod, blad) => {
    odpowiedziZamowien(wiersz, blad);
    render(createElement(AdminCleanup), { wrapper: opakowanieZapytan() });

    expect(await screen.findByText("3f2a9c1e…", { exact: true })).toBeInTheDocument();
    expect(zapytaniaDo("b2b_orders").map(zNumerem)).toEqual([true, false]);
  });

  test("inny błąd → bez wierszy zamówień i bez ponowienia", async () => {
    odpowiedziZamowien(wiersz, INNY_BLAD);
    render(createElement(AdminCleanup), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(zapytaniaDo("b2b_orders")).toHaveLength(1));
    expect(screen.queryByText("3f2a9c1e…")).toBeNull();
    expect(screen.queryByText(NUMER)).toBeNull();
  });
});

describe("useDriverDeliveries: numer dostawy B2B przez zlecenie wydania (W-61/K11, K12)", () => {
  const ZLECENIE = "a0000000-0000-4000-8000-0000000000a1";
  const punkt = {
    id: "d0000000-0000-4000-8000-0000000000d1",
    name: "Kawiarnia Tychy",
    address: "ul. Testowa 1",
    status: "pending",
    delivered_at: null,
    delivery_date: "2026-12-09",
    location_id: null,
    transfer_order_id: ZLECENIE,
  };

  function odpowiedziTrasy(bladNumeru: unknown | null) {
    atrapa.ustawOdpowiedzi((z): Wynik => {
      if (z.tabela === "delivery_points") return { data: [punkt], error: null };
      if (z.tabela === "transfer_orders") {
        return { data: [{ id: ZLECENIE, recipient_type: "b2b", order_id: ID }], error: null };
      }
      if (z.tabela === "b2b_orders") {
        if (!zNumerem(z)) return { data: [{ id: ID }], error: null };
        return bladNumeru ? { data: null, error: bladNumeru } : { data: [{ id: ID, order_number: NUMER }], error: null };
      }
      return { data: [], error: null };
    });
  }

  test("dostawa B2B ma numer swojego zamówienia", async () => {
    odpowiedziTrasy(null);
    const { result } = renderHook(() => useDriverDeliveries(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((p) => p.orderNumber)).toEqual([NUMER]);
  });

  test.each([
    ["42703", BRAK_KOLUMNY_42703],
    ["PGRST204", BRAK_KOLUMNY_PGRST204],
  ])("błąd %s → ponowienie bez kolumny, trasa bez numeru i bez błędu", async (_kod, blad) => {
    odpowiedziTrasy(blad);
    const { result } = renderHook(() => useDriverDeliveries(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(zapytaniaDo("b2b_orders").map(zNumerem)).toEqual([true, false]);
    expect(result.current.data?.map((p) => [p.name, p.orderNumber ?? null])).toEqual([["Kawiarnia Tychy", null]]);
  });

  test("inny błąd odczytu numeru → stan błędu", async () => {
    odpowiedziTrasy(INNY_BLAD);
    const { result } = renderHook(() => useDriverDeliveries(), { wrapper: opakowanieZapytan() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
