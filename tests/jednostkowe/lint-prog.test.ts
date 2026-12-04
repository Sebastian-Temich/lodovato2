import { describe, expect, it } from "vitest";
import { ocenLint, policzBledy, PROG_DOMYSLNY } from "../../scripts/lint-prog.mjs";

describe("scripts/lint-prog.mjs", () => {
  it("próg domyślny to 204 błędy ze stanu wyjściowego analizy", () => {
    expect(PROG_DOMYSLNY).toBe(204);
  });

  it("liczy tylko błędy (severity 2), bez ostrzeżeń", () => {
    const wyniki = [
      { errorCount: 3, warningCount: 5 },
      { errorCount: 0, warningCount: 1 },
      { errorCount: 2, warningCount: 0 },
    ];
    expect(policzBledy(wyniki)).toBe(5);
  });

  it("204 błędy przy progu 204: wynik zielony (kod 0)", () => {
    expect(ocenLint(204, 204).kod).toBe(0);
  });

  it("mniej błędów niż próg: zielony i komunikat o możliwym obniżeniu progu", () => {
    const wynik = ocenLint(200, 204);
    expect(wynik.kod).toBe(0);
    expect(wynik.komunikat).toMatch(/obniż/);
  });

  it("205 błędów przy progu 204: wynik czerwony (kod 1)", () => {
    const wynik = ocenLint(205, 204);
    expect(wynik.kod).toBe(1);
    expect(wynik.komunikat).toMatch(/205/);
  });
});
