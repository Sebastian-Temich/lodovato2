// Wspólna funkcja dnia polskiego ekranu (issue #79, T20, N8; W-42/K4, K5, W-45/K2; ADR-025 pkt 1).
// Naprawa B-602: „dziś” to data kalendarzowa w Polsce (Europe/Warsaw), dzień od północy do następnej
// północy czasu polskiego (koniec wyłącznie), w dniu zmiany czasu 23 albo 25 godzin, niezależnie od
// strefy procesu (urządzenia). dataKalendarza (B-603) bierze dzień z części lokalnych daty kalendarza.
import { afterAll, afterEach, describe, expect, test } from "vitest";
import { STREFA_POLSKA, dataKalendarza, dzisWarszawa, zakresDniaWarszawa } from "@/lib/dataLokalna";

const GODZINA = 60 * 60 * 1000;
const POPRZEDNIA_STREFA = process.env.TZ;

function przywrocStrefe() {
  if (POPRZEDNIA_STREFA === undefined) delete process.env.TZ;
  else process.env.TZ = POPRZEDNIA_STREFA;
}

afterEach(przywrocStrefe);
afterAll(przywrocStrefe);

function dlugoscZakresuGodzin(zakres: { od: string; do: string }): number {
  return (Date.parse(zakres.do) - Date.parse(zakres.od)) / GODZINA;
}

function wZakresie(zakres: { od: string; do: string }, chwila: Date): boolean {
  const t = chwila.getTime();
  return t >= Date.parse(zakres.od) && t < Date.parse(zakres.do);
}

describe("dzisWarszawa i zakresDniaWarszawa (src/lib/dataLokalna.ts)", () => {
  test("strefa to Europe/Warsaw", () => {
    expect(STREFA_POLSKA).toBe("Europe/Warsaw");
  });

  test("B-602 lato: 2026-07-01T22:30Z (00:30 w Polsce) to dzień 2026-07-02, zakres od 22:00Z do 22:00Z", () => {
    const chwila = new Date("2026-07-01T22:30:00Z");
    expect(dzisWarszawa(chwila)).toBe("2026-07-02");
    expect(zakresDniaWarszawa(chwila)).toEqual({
      od: "2026-07-01T22:00:00.000Z",
      do: "2026-07-02T22:00:00.000Z",
    });
  });

  test("B-602 zima: 2026-01-15T23:30Z (00:30 w Polsce) to dzień 2026-01-16, zakres od 23:00Z do 23:00Z", () => {
    const chwila = new Date("2026-01-15T23:30:00Z");
    expect(dzisWarszawa(chwila)).toBe("2026-01-16");
    expect(zakresDniaWarszawa(chwila)).toEqual({
      od: "2026-01-15T23:00:00.000Z",
      do: "2026-01-16T23:00:00.000Z",
    });
  });

  test("B-602 w południe czasu polskiego dzień jest ten sam co w UTC", () => {
    expect(dzisWarszawa(new Date("2026-07-01T10:00:00Z"))).toBe("2026-07-01");
  });

  test("B-602 zmiana czasu 2026-03-29: dzień polski ma 23 godziny (od 23:00Z do 22:00Z)", () => {
    const zakres = zakresDniaWarszawa(new Date("2026-03-29T10:00:00Z"));
    expect(zakres).toEqual({ od: "2026-03-28T23:00:00.000Z", do: "2026-03-29T22:00:00.000Z" });
    expect(dlugoscZakresuGodzin(zakres)).toBe(23);
    expect(dzisWarszawa(new Date("2026-03-28T23:30:00Z"))).toBe("2026-03-29");
  });

  test("B-602 zmiana czasu 2026-10-25: dzień polski ma 25 godzin (od 22:00Z do 23:00Z)", () => {
    const zakres = zakresDniaWarszawa(new Date("2026-10-25T10:00:00Z"));
    expect(zakres).toEqual({ od: "2026-10-24T22:00:00.000Z", do: "2026-10-25T23:00:00.000Z" });
    expect(dlugoscZakresuGodzin(zakres)).toBe(25);
    expect(dzisWarszawa(new Date("2026-10-25T22:30:00Z"))).toBe("2026-10-25");
  });

  test("B-602 ostatnia chwila dnia: 23:59:59,500 czasu polskiego jest w zakresie, północ już nie", () => {
    const zakres = zakresDniaWarszawa(new Date("2026-07-01T10:00:00Z"));
    // 2026-07-01 23:59:59,500 w Polsce (CEST, UTC+2) to 21:59:59,500Z.
    const ostatnia = new Date("2026-07-01T21:59:59.500Z");
    expect(dzisWarszawa(ostatnia)).toBe("2026-07-01");
    expect(wZakresie(zakres, ostatnia)).toBe(true);
    expect(wZakresie(zakres, new Date("2026-07-01T22:00:00.000Z"))).toBe(false);
    expect(wZakresie(zakres, new Date("2026-06-30T22:00:00.000Z"))).toBe(true);
  });

  test("B-602 granica roku: 2026-12-31T23:30Z to 2027-01-01 w Polsce", () => {
    const chwila = new Date("2026-12-31T23:30:00Z");
    expect(dzisWarszawa(chwila)).toBe("2027-01-01");
    expect(zakresDniaWarszawa(chwila)).toEqual({
      od: "2026-12-31T23:00:00.000Z",
      do: "2027-01-01T23:00:00.000Z",
    });
  });

  test("bez argumentu liczy dzień dla bieżącej chwili", () => {
    const przed = dzisWarszawa(new Date());
    const wynik = dzisWarszawa();
    const po = dzisWarszawa(new Date());
    expect([przed, po]).toContain(wynik);
    expect(wynik).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  for (const strefa of ["UTC", "America/New_York"]) {
    test(`B-602 proces w strefie ${strefa}: dzień i zakres jak w Europe/Warsaw`, () => {
      process.env.TZ = strefa;
      // Sprawdzenie, że zmiana strefy procesu zadziałała (inaczej test nic by nie dowodził).
      expect(new Date("2026-07-01T22:30:00Z").getTimezoneOffset()).toBe(strefa === "UTC" ? 0 : 240);
      expect(dzisWarszawa(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02");
      expect(dzisWarszawa(new Date("2026-01-15T23:30:00Z"))).toBe("2026-01-16");
      expect(zakresDniaWarszawa(new Date("2026-07-01T22:30:00Z"))).toEqual({
        od: "2026-07-01T22:00:00.000Z",
        do: "2026-07-02T22:00:00.000Z",
      });
      expect(dlugoscZakresuGodzin(zakresDniaWarszawa(new Date("2026-03-29T10:00:00Z")))).toBe(23);
      expect(dlugoscZakresuGodzin(zakresDniaWarszawa(new Date("2026-10-25T10:00:00Z")))).toBe(25);
    });
  }
});

describe("dataKalendarza (B-603, W-44 Z3)", () => {
  for (const strefa of ["Europe/Warsaw", "UTC", "America/New_York", "Asia/Tokyo"]) {
    test(`B-603 strefa ${strefa}: północ lokalna 3 lipca z kalendarza to '2026-07-03'`, () => {
      process.env.TZ = strefa;
      expect(dataKalendarza(new Date(2026, 6, 3))).toBe("2026-07-03");
    });
  }
});
