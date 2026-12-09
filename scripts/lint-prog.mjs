#!/usr/bin/env node
// Próg błędów ESLint dla projektu przejętego (AGENTS.md, „Stack (kontrakt)”, Lint).
// Stan wyjściowy z analizy (docs/00-analiza/raport.md, „Testy i CI”): 204 błędy; po N11 (T27, #105,
// W-58/K3): 152 błędy; po N13 (T50, #152, W-77/K2): 143 błędy. Liczba błędów nie może rosnąć: powyżej
// progu kod wyjścia 1 (czerwony job lint w CI). Ostrzeżenia się nie liczą.
// Próg obniża zadanie, które celowo czyści błędy (zmiana PROG_DOMYSLNY w tym pliku).
//
// Użycie: node scripts/lint-prog.mjs   (albo pnpm lint:prog)
import { pathToFileURL } from "node:url";

export const PROG_DOMYSLNY = 143;

/** Suma błędów (severity 2) z wyników ESLint. */
export function policzBledy(wyniki) {
  return wyniki.reduce((suma, plik) => suma + plik.errorCount, 0);
}

/** Ocena liczby błędów względem progu: { kod, komunikat }. */
export function ocenLint(bledy, prog) {
  if (bledy > prog) {
    return {
      kod: 1,
      komunikat: `lint: ${bledy} błędów, próg ${prog}. Nowy albo zmieniany kod dodał ${bledy - prog} błędów.`,
    };
  }
  if (bledy < prog) {
    return {
      kod: 0,
      komunikat: `lint: ${bledy} błędów, próg ${prog}. Można obniżyć próg do ${bledy} w scripts/lint-prog.mjs.`,
    };
  }
  return { kod: 0, komunikat: `lint: ${bledy} błędów, równo z progiem ${prog}.` };
}

async function main() {
  const { ESLint } = await import("eslint");
  const eslint = new ESLint();
  const wyniki = await eslint.lintFiles(["."]);
  const formatter = await eslint.loadFormatter("stylish");
  const tekst = await formatter.format(wyniki);
  if (tekst) console.log(tekst);
  const wynik = ocenLint(policzBledy(wyniki), PROG_DOMYSLNY);
  console.log(wynik.komunikat);
  process.exitCode = wynik.kod;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
