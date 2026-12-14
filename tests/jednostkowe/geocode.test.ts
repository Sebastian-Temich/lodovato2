// W-79 (issue #191, ADR-036 pkt 3): wyszukiwanie adresu w Nominatim. Limit czasu 8 s (AbortController),
// `countrycodes=pl`, `limit=1`, wynik pusty odróżniony od błędu, błąd w `console.warn` z kodem, bez adresu.
// Testy bez sieci: `fetch` podmieniony atrapą.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { geocodeAddress, LIMIT_CZASU_WYSZUKIWANIA_MS, wyszukajAdres } from "@/lib/geocode";

const ADRES = "ul. Żółta 5/7, Łódź & okolice";

function odpowiedz(status: number, cialo: unknown): Response {
  return new Response(JSON.stringify(cialo), { status, headers: { "Content-Type": "application/json" } });
}

let ostrzezenia: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  ostrzezenia = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  ostrzezenia.mockRestore();
});

/** Wszystkie argumenty `console.warn` sklejone w jeden tekst. */
function trescOstrzezen(): string {
  return ostrzezenia.mock.calls.flat().map(String).join(" ");
}

describe("W-79: wyszukajAdres (Nominatim)", () => {
  test("zapytanie: zakodowany adres, countrycodes=pl, limit=1, format=json", async () => {
    const fetchAtrapa = vi.fn(async () => odpowiedz(200, [{ lat: "51.759445", lon: "19.457216" }]));
    vi.stubGlobal("fetch", fetchAtrapa);

    await wyszukajAdres(ADRES);

    const url = new URL(String((fetchAtrapa.mock.calls[0] as unknown[])[0]));
    expect(url.origin + url.pathname).toBe("https://nominatim.openstreetmap.org/search");
    expect(url.searchParams.get("q")).toBe(ADRES);
    expect(url.searchParams.get("countrycodes")).toBe("pl");
    expect(url.searchParams.get("limit")).toBe("1");
    expect(url.searchParams.get("format")).toBe("json");
    expect(String((fetchAtrapa.mock.calls[0] as unknown[])[0])).not.toContain(" ");
  });

  test("wynik niepusty: stan „znaleziono” ze współrzędnymi liczbowymi", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, [{ lat: "51.759445", lon: "19.457216" }])));

    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "znaleziono", lat: 51.759445, lng: 19.457216 });
    expect(ostrzezenia).not.toHaveBeenCalled();
  });

  test("pusta tablica: stan „brak” (nie błąd), bez ostrzeżenia w konsoli", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, [])));

    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "brak" });
    expect(ostrzezenia).not.toHaveBeenCalled();
  });

  test("odpowiedź 429 (limit usługi): stan „błąd”, console.warn z kodem 429 i bez adresu", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(429, { error: "limit" })));

    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "blad", kod: "http_429" });
    expect(trescOstrzezen()).toContain("429");
    expect(trescOstrzezen()).not.toContain("Żółta");
    expect(trescOstrzezen()).not.toContain("Łódź");
  });

  test("odpowiedź 500: stan „błąd”", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(500, {})));

    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "blad", kod: "http_500" });
  });

  test("błąd sieci: stan „błąd”, console.warn bez adresu", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError(`Failed to fetch ${ADRES}`))));

    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "blad", kod: "siec" });
    expect(trescOstrzezen()).not.toContain("Żółta");
  });

  test("odpowiedź bez tablicy albo z niepoprawnymi współrzędnymi: stan „błąd”", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, { cos: 1 })));
    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "blad", kod: "odpowiedz" });

    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, [{ lat: "x", lon: "19" }])));
    expect(await wyszukajAdres(ADRES)).toEqual({ stan: "blad", kod: "odpowiedz" });
  });

  test("brak odpowiedzi po 8 s: zapytanie przerwane, stan „błąd” z kodem limitu czasu", async () => {
    vi.useFakeTimers();
    let sygnal: AbortSignal | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, opcje: RequestInit) =>
          new Promise<Response>((_ok, blad) => {
            sygnal = opcje.signal ?? undefined;
            sygnal?.addEventListener("abort", () => blad(new DOMException("Aborted", "AbortError")));
          }),
      ),
    );

    expect(LIMIT_CZASU_WYSZUKIWANIA_MS).toBe(8000);
    const wynik = wyszukajAdres(ADRES);
    await vi.advanceTimersByTimeAsync(7999);
    expect(sygnal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(await wynik).toEqual({ stan: "blad", kod: "limit_czasu" });
    expect(sygnal?.aborted).toBe(true);
    expect(trescOstrzezen()).toContain("limit_czasu");
  });

  test("przerwanie przez wywołującego (zamknięcie okna): stan „przerwano”, bez ostrzeżenia", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, opcje: RequestInit) =>
          new Promise<Response>((_ok, blad) => {
            opcje.signal?.addEventListener("abort", () => blad(new DOMException("Aborted", "AbortError")));
          }),
      ),
    );
    const sterownik = new AbortController();

    const wynik = wyszukajAdres(ADRES, { signal: sterownik.signal });
    sterownik.abort();

    expect(await wynik).toEqual({ stan: "przerwano" });
    expect(ostrzezenia).not.toHaveBeenCalled();
  });
});

describe("geocodeAddress (zgodność wstecz: trasa, przypisanie kierowcy)", () => {
  test("znaleziony adres daje { lat, lng }, pusty wynik i błąd dają null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, [{ lat: "52.25", lon: "21" }])));
    expect(await geocodeAddress(ADRES)).toEqual({ lat: 52.25, lng: 21 });

    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(200, [])));
    expect(await geocodeAddress(ADRES)).toBeNull();

    vi.stubGlobal("fetch", vi.fn(async () => odpowiedz(503, {})));
    expect(await geocodeAddress(ADRES)).toBeNull();
  });
});
