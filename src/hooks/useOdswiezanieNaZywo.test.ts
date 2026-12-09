// Hook odświeżania na żywo: zapas pollingu i sprzątanie (issue #149, T48; W-71/K5, Z2; ADR-033 pkt 4, 6).
// Udawany zegar i atrapa kanału Realtime: gdy kanał nie jest SUBSCRIBED, co 30 s unieważnia wszystkie
// klucze mapy; po powrocie do SUBSCRIBED unieważnia je od razu raz i przestaje odpytywać.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, QueryObserver } from "@tanstack/react-query";
import { realtime } from "../../tests/jednostkowe/pomocnicze/atrapa-realtime";

vi.mock("@/integrations/supabase/client", async () => {
  const { realtime: r } = await import("../../tests/jednostkowe/pomocnicze/atrapa-realtime");
  return { supabase: r.supabase };
});

import { ODSWIEZANIE_ZAPASOWE_MS, wszystkieKlucze } from "@/lib/naZywo";
import { useOdswiezanieNaZywo } from "./useOdswiezanieNaZywo";

const WSZYSTKIE = wszystkieKlucze().length;

let klient: QueryClient;
let uniewaznij: ReturnType<typeof vi.spyOn>;
let ostrzezenie: ReturnType<typeof vi.spyOn>;

function zamontuj(sesja: { u: string | undefined; r: string | undefined } = { u: "u-1", r: "admin" }) {
  const opakowanie = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: klient }, children);
  return renderHook(({ u, r }) => useOdswiezanieNaZywo(u, r), {
    wrapper: opakowanie,
    initialProps: sesja,
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  realtime.wyczysc();
  klient = new QueryClient();
  uniewaznij = vi.spyOn(klient, "invalidateQueries");
  ostrzezenie = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("W-71/K5: kanał w stanie błędu → zapytania ponawiane co 30 s", () => {
  test.each(["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"] as const)(
    "%s: po 30 s unieważnione wszystkie klucze mapy, przed upływem 30 s nic",
    (status) => {
      zamontuj();
      realtime.ustawStatus("SUBSCRIBED");
      realtime.ustawStatus(status);

      vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS - 1);
      expect(uniewaznij).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(uniewaznij).toHaveBeenCalledTimes(WSZYSTKIE);
      expect(uniewaznij.mock.calls.map(([f]) => (f as { queryKey: unknown }).queryKey)).toEqual(
        wszystkieKlucze().map((k) => [...k]),
      );

      vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS);
      expect(uniewaznij).toHaveBeenCalledTimes(WSZYSTKIE * 2);
    },
  );

  test("aktywne zapytanie widoku jest pobierane ponownie po 30 s błędu", async () => {
    const pobierz = vi.fn(async () => 1);
    // Aktywne zapytanie: ma obserwatora, jak na otwartym ekranie; staleTime jak w aplikacji (5 min).
    const anuluj = new QueryObserver(klient, { queryKey: ["admin-kpis"], queryFn: pobierz, staleTime: 300_000 }).subscribe(
      () => {},
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(pobierz).toHaveBeenCalledTimes(1);

    zamontuj();
    realtime.ustawStatus("CHANNEL_ERROR");
    await vi.advanceTimersByTimeAsync(ODSWIEZANIE_ZAPASOWE_MS);

    expect(pobierz).toHaveBeenCalledTimes(2);
    anuluj();
  });

  test("kanał jeszcze niepołączony (bez statusu) też odświeża co 30 s", () => {
    zamontuj();

    vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS);
    expect(uniewaznij).toHaveBeenCalledTimes(WSZYSTKIE);
  });

  test("ostrzeżenie w konsoli z nazwą kanału i stanem, bez komunikatu na ekranie", () => {
    zamontuj();
    realtime.ustawStatus("CHANNEL_ERROR");

    const nazwa = realtime.kanaly[0].nazwa;
    expect(ostrzezenie).toHaveBeenCalledWith(expect.stringContaining(nazwa));
    expect(ostrzezenie).toHaveBeenCalledWith(expect.stringContaining("CHANNEL_ERROR"));
  });
});

describe("W-71/K5, Z2: po ponownym połączeniu unieważnienie od razu", () => {
  test("CHANNEL_ERROR → SUBSCRIBED: od razu jedno unieważnienie wszystkich kluczy, potem bez pollingu", () => {
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");
    realtime.ustawStatus("CHANNEL_ERROR");
    vi.advanceTimersByTime(10_000);
    expect(uniewaznij).not.toHaveBeenCalled();

    realtime.ustawStatus("SUBSCRIBED");
    expect(uniewaznij).toHaveBeenCalledTimes(WSZYSTKIE);

    vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS * 3);
    expect(uniewaznij).toHaveBeenCalledTimes(WSZYSTKIE);
  });

  test("pierwsze SUBSCRIBED po starcie nie unieważnia (dane właśnie pobrane) i wyłącza polling", () => {
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");

    vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS * 2);
    expect(uniewaznij).not.toHaveBeenCalled();
  });
});

describe("sprzątanie: wylogowanie i zmiana roli (ADR-033 pkt 6)", () => {
  test("bez użytkownika nie ma kanału", () => {
    zamontuj({ u: undefined, r: undefined });
    expect(realtime.channel).not.toHaveBeenCalled();
  });

  test("odmontowanie zamyka kanał, zatrzymuje polling i ignoruje CLOSED z zamknięcia", () => {
    const { unmount } = zamontuj();
    realtime.ustawStatus("CHANNEL_ERROR");
    realtime.emituj("b2b_orders");
    ostrzezenie.mockClear();

    unmount();

    expect(realtime.removeChannel).toHaveBeenCalledWith(realtime.kanaly[0]);
    expect(ostrzezenie).not.toHaveBeenCalled();
    vi.advanceTimersByTime(ODSWIEZANIE_ZAPASOWE_MS * 2);
    expect(uniewaznij).not.toHaveBeenCalled();
  });

  test("wylogowanie (brak użytkownika) zamyka kanał; zmiana roli zamyka stary i otwiera nowy kanał", () => {
    const { rerender } = zamontuj({ u: "u-1", r: "admin" });
    expect(realtime.otwarte()).toHaveLength(1);

    rerender({ u: "u-1", r: "logistics" });
    expect(realtime.removeChannel).toHaveBeenCalledWith(realtime.kanaly[0]);
    expect(realtime.otwarte()).toEqual([realtime.kanaly[1]]);
    expect(realtime.kanaly[1].nazwa).not.toBe(realtime.kanaly[0].nazwa);

    rerender({ u: undefined, r: undefined });
    expect(realtime.otwarte()).toEqual([]);
  });
});
