import { describe, expect, it, test } from "vitest";
import { QA } from "./fikstury/konta-qa";

// B-212 (issue #11, ADR-003 pkt 6, E-001): funkcje qa-* mają w kodzie adresy e-mail (domena firmy i
// adres prywatny) oraz stałe hasła. Oczekiwane: kod funkcji bez danych osobowych i haseł (naprawa po
// M1: usunięcie funkcji qa-*). Asercje na liczbach, bez wypisywania wartości.

const ROLE = ["admin", "ceo", "production_manager", "warehouse", "logistics", "driver", "pos_leader", "b2b_client"];

describe("kod funkcji qa-*", () => {
  it("fikstura odczytuje z kodu funkcji niepuste listy kont, role z app_role i hasła", () => {
    expect(QA.sprzatanie.zachowaj.length).toBeGreaterThan(1);
    expect(QA.sprzatanie.zachowaj.every((k) => ROLE.includes(k.rola))).toBe(true);
    expect(QA.sprzatanie.usun.length).toBeGreaterThan(0);
    expect(QA.reset.cele.length).toBeGreaterThan(0);
    expect(QA.kierowca.email.includes("@")).toBe(true);
    expect([QA.kierowca.haslo, QA.sprzatanie.haslo, QA.reset.haslo].every((h) => h.length >= 6)).toBe(true);
  });

  test.fails("B-212: kod funkcji qa-* nie zawiera adresów e-mail", () => {
    const adresy = new Set([
      QA.kierowca.email,
      ...QA.sprzatanie.zachowaj.map((k) => k.email),
      ...QA.sprzatanie.usun,
      ...QA.reset.cele,
    ]);
    expect(adresy.size).toBe(0);
  });

  test.fails("B-212: kod funkcji qa-* nie zawiera stałych haseł", () => {
    const hasla = [QA.kierowca.haslo, QA.sprzatanie.haslo, QA.reset.haslo].filter((h) => h.length > 0);
    expect(hasla.length).toBe(0);
  });
});
