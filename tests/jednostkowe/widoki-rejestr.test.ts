// Rejestr widoków zgodny z migracją matrycy (issue #118, T34; ADR-031 pkt 1, 8, 9; W-69/K1, R4, R5).
// Plik migracji *_n12_uprawnienia_widokow.sql czytany jako tekst: pary (widok, rola) z instrukcji insert
// to te same 73 pary co klucze i role rejestru src/lib/widoki.ts (bez admin.uprawnienia, poza matrycą).
import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PANELE, WIDOKI } from "@/lib/widoki";

const KATALOG_MIGRACJI = path.resolve(__dirname, "../../supabase/migrations");
const pliki = readdirSync(KATALOG_MIGRACJI).filter((p) => p.endsWith("_n12_uprawnienia_widokow.sql"));
const tekst = pliki.length === 1 ? readFileSync(path.join(KATALOG_MIGRACJI, pliki[0]), "utf8") : "";

/** Pary `widok|rola` z instrukcji insert into public.uprawnienia_widokow w migracji. */
function paryMigracji(sql: string): string[] {
  const insert = /insert into public\.uprawnienia_widokow \(widok, rola\) values([\s\S]*?);/.exec(sql)?.[1] ?? "";
  return [...insert.matchAll(/\('([a-z0-9_]+\.[a-z0-9_]+)', '([a-z0-9_]+)'\)/g)].map(([, w, r]) => `${w}|${r}`);
}

const paryRejestru = WIDOKI.filter((w) => !w.tylkoAdministrator).flatMap((w) => w.role.map((r) => `${w.klucz}|${r}`));

describe("rejestr widoków i migracja matrycy (ADR-031 pkt 1, 9)", () => {
  test("w supabase/migrations jest dokładnie jeden plik *_n12_uprawnienia_widokow.sql, późniejszy niż migracja T30", () => {
    expect(pliki).toHaveLength(1);
    const znacznik = pliki[0].split("_")[0];
    expect(znacznik).toMatch(/^\d{14}$/);
    expect(znacznik > "20261208221840").toBe(true);
  });

  test("migracja wstawia 73 różne pary (widok, rola), bez roli admin i bez admin.uprawnienia", () => {
    const pary = paryMigracji(tekst);
    expect(pary).toHaveLength(73);
    expect(new Set(pary).size).toBe(73);
    expect(pary.filter((p) => p.endsWith("|admin"))).toEqual([]);
    expect(pary.filter((p) => p.startsWith("admin.uprawnienia|"))).toEqual([]);
  });

  test("klucze i role rejestru src/lib/widoki.ts to te same 73 pary co w migracji", () => {
    expect(paryRejestru).toHaveLength(73);
    expect([...paryMigracji(tekst)].sort()).toEqual([...paryRejestru].sort());
  });

  test("rejestr: 42 widoki w matrycy, admin.uprawnienia tylko dla administratora (pusta lista ról)", () => {
    expect(WIDOKI.filter((w) => !w.tylkoAdministrator)).toHaveLength(42);
    const uprawnienia = WIDOKI.find((w) => w.klucz === "admin.uprawnienia");
    expect(uprawnienia?.tylkoAdministrator).toBe(true);
    expect(uprawnienia?.role).toEqual([]);
  });

  test("każda para migracji należy do roli z dostępem do danych panelu (R4)", () => {
    for (const p of paryMigracji(tekst)) {
      const [klucz, rola] = p.split("|");
      const panel = klucz.split(".")[0] as keyof typeof PANELE;
      expect(PANELE[panel]?.role, p).toContain(rola);
    }
  });
});
