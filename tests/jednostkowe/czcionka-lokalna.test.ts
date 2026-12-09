// Czcionka lokalna i tokeny designu v2 (issue #116, T32; W-62/K1; ADR-032 pkt 1, 2).
// src/index.css czytany jako tekst: bez Google Fonts, @font-face z plików src/assets/fonts/,
// font-display: swap i unicode-range jak w tokens/fonts.css designu v2 (po archiwizacji cyklu M13:
// docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/).
import { describe, expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const KATALOG = path.resolve(__dirname, "../..");
const DESIGN = "docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2";
const TOKENY = `${DESIGN}/tokens`;
const indexCss = readFileSync(path.join(KATALOG, "src/index.css"), "utf8");
const fontsCss = readFileSync(path.join(KATALOG, TOKENY, "fonts.css"), "utf8");
const colorsCss = readFileSync(path.join(KATALOG, TOKENY, "colors.css"), "utf8");
const tailwind = readFileSync(path.join(KATALOG, "tailwind.config.ts"), "utf8");

/** Bloki @font-face z pliku CSS: [plik czcionki, unicode-range, font-display]. */
function blokiFontFace(css: string): { plik: string; zakres: string; display: string }[] {
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, tresc]) => ({
    plik: /url\(['"]?([^'")]+)['"]?\)/.exec(tresc)?.[1] ?? "",
    zakres: (/unicode-range:\s*([^;]+);/.exec(tresc)?.[1] ?? "").trim(),
    display: (/font-display:\s*([^;]+);/.exec(tresc)?.[1] ?? "").trim(),
  }));
}

describe("czcionka Inter z plików aplikacji (W-62/K1)", () => {
  test("src/index.css nie odwołuje się do fonts.googleapis.com ani fonts.gstatic.com", () => {
    expect(indexCss).not.toMatch(/fonts\.googleapis\.com/);
    expect(indexCss).not.toMatch(/fonts\.gstatic\.com/);
  });

  test("@font-face wskazuje pliki z src/assets/fonts/, a oba pliki istnieją", () => {
    const bloki = blokiFontFace(indexCss);
    expect(bloki.map((b) => path.basename(b.plik)).sort()).toEqual(["Inter-latin-ext.woff2", "Inter-latin.woff2"]);
    for (const { plik } of bloki) {
      const sciezka = path.resolve(KATALOG, "src", plik);
      expect(sciezka.startsWith(path.join(KATALOG, "src/assets/fonts") + path.sep)).toBe(true);
      expect(existsSync(sciezka)).toBe(true);
    }
    expect(existsSync(path.join(KATALOG, "src/assets/fonts/LICENSE.txt"))).toBe(true);
  });

  test("pliki czcionek są kopiami plików z designu", () => {
    for (const nazwa of ["Inter-latin.woff2", "Inter-latin-ext.woff2"]) {
      const wAplikacji = readFileSync(path.join(KATALOG, "src/assets/fonts", nazwa));
      const wDesignie = readFileSync(path.join(KATALOG, DESIGN, "fonts", nazwa));
      expect(wAplikacji.equals(wDesignie)).toBe(true);
    }
  });

  test("font-display: swap i unicode-range jak w tokens/fonts.css", () => {
    const wzor = Object.fromEntries(blokiFontFace(fontsCss).map((b) => [path.basename(b.plik), b.zakres]));
    const bloki = blokiFontFace(indexCss);
    expect(bloki).toHaveLength(2);
    for (const b of bloki) {
      expect(b.display).toBe("swap");
      expect(b.zakres).toBe(wzor[path.basename(b.plik)]);
    }
  });

  test("licencja SIL OFL 1.1 w src/assets/fonts/LICENSE.txt", () => {
    const licencja = readFileSync(path.join(KATALOG, "src/assets/fonts/LICENSE.txt"), "utf8");
    expect(licencja).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
  });
});

describe("tokeny stanów i kategorii smaków (ADR-032 pkt 2)", () => {
  const tokeny = [...colorsCss.matchAll(/(--(?:status|flavor)-[a-z0-9-]+):\s*([^;]+);/g)].map(([, nazwa, wartosc]) => [
    nazwa,
    wartosc.trim(),
  ]);

  test("każdy token --status-* i --flavor-* z designu jest w src/index.css z tą samą wartością", () => {
    expect(tokeny.length).toBeGreaterThan(20);
    for (const [nazwa, wartosc] of tokeny) {
      expect(indexCss).toContain(`${nazwa}: ${wartosc};`);
    }
  });

  test("każdy token ma klasę koloru w tailwind.config.ts", () => {
    for (const [nazwa] of tokeny) {
      expect(tailwind).toContain(`var(${nazwa})`);
    }
  });

  test("dzisiejsze zmienne src/index.css bez zmian wartości", () => {
    const dzisiejsze: [string, string][] = [
      ["--brand-peach", "31 96% 72%"],
      ["--brand-black", "0 0% 0%"],
      ["--brand-red", "0 84% 60%"],
      ["--muted", "30 20% 96%"],
      ["--border", "30 20% 90%"],
      ["--radius", "0.75rem"],
      ["--sidebar-accent", "31 80% 65%"],
    ];
    for (const [nazwa, wartosc] of dzisiejsze) {
      expect(indexCss).toContain(`${nazwa}: ${wartosc};`);
    }
  });
});
