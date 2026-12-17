// W-82/K6 (issue #205, T58; ADR-038 pkt 1): treść „Instrukcji” każdej roli to import pliku
// docs/uzytkownik/<rola>.md, ten sam tekst co dokumentacja użytkowa.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { UserRole } from "@/types/auth";
import { NAZWA_ROLI, PLIK_ROLI, ROLE_INSTRUKCJI, trescRoli } from "./tresc";

const KATALOG = path.resolve(__dirname, "../../../docs/uzytkownik");

describe("mapa rola → plik docs/uzytkownik/<rola>.md (W-82/K6)", () => {
  test("8 ról, każda z własnym plikiem", () => {
    const oczekiwane: Record<UserRole, string> = {
      admin: "administrator.md",
      ceo: "prezes.md",
      production_manager: "produkcja.md",
      warehouse: "magazyn.md",
      logistics: "logistyka.md",
      driver: "kierowca.md",
      pos_leader: "punkt-sprzedazy.md",
      b2b_client: "klient-b2b.md",
    };
    expect(PLIK_ROLI).toEqual(oczekiwane);
    expect(ROLE_INSTRUKCJI).toHaveLength(8);
    expect(new Set(Object.values(PLIK_ROLI)).size).toBe(8);
  });

  test.each(Object.entries(PLIK_ROLI) as [UserRole, string][])("treść roli %s to dokładnie plik %s z repo", (rola, plik) => {
    const zPliku = readFileSync(path.join(KATALOG, plik), "utf8");
    expect(zPliku.length).toBeGreaterThan(0);
    expect(trescRoli(rola)).toBe(zPliku);
  });

  test("nazwy ról w nagłówku i przełączniku (W-82 Z3)", () => {
    expect(ROLE_INSTRUKCJI.map((r) => NAZWA_ROLI[r])).toEqual([
      "Administrator", "Prezes", "Produkcja", "Magazyn", "Logistyka", "Kierowca", "Punkt sprzedaży", "Klient B2B",
    ]);
  });
});
