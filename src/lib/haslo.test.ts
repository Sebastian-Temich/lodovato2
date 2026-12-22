// W-96 i W-92/K4 (issue #261, T76; ADR-043 pkt 4): zasada hasła na ekranie i na serwerze (ta sama na tych
// samych danych) oraz generator „Wygeneruj”.
import { describe, expect, test } from "vitest";
import * as ekran from "./haslo";
import * as serwer from "../../supabase/functions/_shared/haslo";

const PRZYPADKI: [string, unknown, boolean][] = [
  ["puste", "", false],
  ["7 znaków z literą i cyfrą", "abcde12", false],
  ["8 znaków z literą i cyfrą", "abcdef12", true],
  ["8 znaków bez cyfry", "abcdefgh", false],
  ["8 znaków bez litery", "12345678", false],
  ["same znaki specjalne i cyfra", "!!!!!!!1", false],
  ["polska litera i cyfry", "ż1234567", true],
  ["7 emoji i cyfra bez litery", "😀😀😀😀😀😀😀1", false],
  ["5 znaków zapisanych na 8 jednostkach UTF-16", "😀😀😀a1", false],
  ["72 znaki", `${"a".repeat(71)}1`, true],
  ["73 znaki", `${"a".repeat(72)}1`, false],
  ["40 znaków, ale ponad 72 bajty (limit skrótu w Supabase Auth)", `${"ż".repeat(39)}1`, false],
  ["brak wartości", undefined, false],
  ["liczba zamiast tekstu", 12345678, false],
];

describe("W-96: zasada hasła", () => {
  test.each(PRZYPADKI)("%s", (_opis, haslo, oczekiwane) => {
    expect(ekran.hasloZgodne(haslo)).toBe(oczekiwane);
    expect(serwer.hasloZgodne(haslo)).toBe(oczekiwane);
  });

  test("komunikat ze specyfikacji, ten sam na ekranie i na serwerze", () => {
    expect(ekran.KOMUNIKAT_ZASADY_HASLA).toBe("Hasło musi mieć co najmniej 8 znaków, literę i cyfrę");
    expect(serwer.KOMUNIKAT_ZASADY_HASLA).toBe(ekran.KOMUNIKAT_ZASADY_HASLA);
  });
});

describe("W-92/K4: generator hasła tymczasowego", () => {
  test("500 haseł: 12 znaków, zgodne z zasadą, bez powtórzeń i bez znaków łatwych do pomylenia", () => {
    const hasla = Array.from({ length: 500 }, () => ekran.wygenerujHaslo());
    for (const haslo of hasla) {
      expect(haslo).toMatch(/^[A-Za-z0-9]{12}$/);
      expect(haslo).not.toMatch(/[0O1lI]/);
      expect(ekran.hasloZgodne(haslo)).toBe(true);
    }
    expect(new Set(hasla).size).toBe(hasla.length);
  });
});
