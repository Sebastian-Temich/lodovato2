// Rejestr widoków zgodny z migracjami matrycy (issue #118, T34; ADR-031 pkt 1, 8, 9; W-69/K1, R4, R5;
// issue #193, T56: ADR-036 pkt 6). Pliki migracji *_n12_uprawnienia_widokow.sql i
// *_n14_widok_mapa_punktow.sql czytane jako tekst: pary (widok, rola) z ich instrukcji insert to razem
// te same 74 pary co klucze i role rejestru src/lib/widoki.ts (bez admin.uprawnienia, poza matrycą).
// N17 (issue #242, ADR-041 pkt 4): rejestr nie ma roli ceo, więc to 31 par migracji bez 43 par ceo.
import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PANELE, WIDOKI, wMatrycy } from "@/lib/widoki";

const KATALOG_MIGRACJI = path.resolve(__dirname, "../../supabase/migrations");
const migracje = readdirSync(KATALOG_MIGRACJI);
const plikiN12 = migracje.filter((p) => p.endsWith("_n12_uprawnienia_widokow.sql"));
const plikiN14 = migracje.filter((p) => p.endsWith("_n14_widok_mapa_punktow.sql"));
const czytaj = (pliki: string[]) => (pliki.length === 1 ? readFileSync(path.join(KATALOG_MIGRACJI, pliki[0]), "utf8") : "");
const tekstN12 = czytaj(plikiN12);
const tekstN14 = czytaj(plikiN14);

/** Pary `widok|rola` z instrukcji insert into public.uprawnienia_widokow w migracji. */
function paryMigracji(sql: string): string[] {
  const insert = /insert into public\.uprawnienia_widokow \(widok, rola(?:, dozwolony)?\) values([\s\S]*?);/.exec(sql)?.[1] ?? "";
  return [...insert.matchAll(/\('([a-z0-9_]+\.[a-z0-9_]+)', '([a-z0-9_]+)'(?:, true)?\)/g)].map(([, w, r]) => `${w}|${r}`);
}

const paryMatrycy = () => [...paryMigracji(tekstN12), ...paryMigracji(tekstN14)];
// N17 (issue #242, ADR-041 pkt 3, 4): pary dawnej roli prezesa zostają w bazie do kontrakcji, ale nie ma
// ich w rejestrze aplikacji (W-89 R1, K4).
const paryMatrycyBezPrezesa = () => paryMatrycy().filter((p) => !p.endsWith("|ceo"));
// T58 (#205, ADR-037 pkt 1): widoki pozaMatryca („Instrukcja”) nie mają par w migracjach.
const paryRejestru = WIDOKI.filter(wMatrycy).flatMap((w) => w.role.map((r) => `${w.klucz}|${r}`));

describe("rejestr widoków i migracje matrycy (ADR-031 pkt 1, 9; ADR-036 pkt 6)", () => {
  test("w supabase/migrations jest dokładnie jeden plik *_n12_uprawnienia_widokow.sql, późniejszy niż migracja T30", () => {
    expect(plikiN12).toHaveLength(1);
    const znacznik = plikiN12[0].split("_")[0];
    expect(znacznik).toMatch(/^\d{14}$/);
    expect(znacznik > "20261208221840").toBe(true);
  });

  test("jest dokładnie jeden plik *_n14_widok_mapa_punktow.sql, późniejszy niż migracja współrzędnych T53", () => {
    expect(plikiN14).toHaveLength(1);
    const znacznik = plikiN14[0].split("_")[0];
    expect(znacznik).toMatch(/^\d{14}$/);
    expect(znacznik > "20261214223624").toBe(true);
  });

  test("migracja n12 wstawia 73 różne pary (widok, rola), bez roli admin i bez admin.uprawnienia", () => {
    const pary = paryMigracji(tekstN12);
    expect(pary).toHaveLength(73);
    expect(new Set(pary).size).toBe(73);
    expect(pary.filter((p) => p.endsWith("|admin"))).toEqual([]);
    expect(pary.filter((p) => p.startsWith("admin.uprawnienia|"))).toEqual([]);
  });

  test("migracja n14 wstawia tylko parę (admin.mapa_punktow, ceo), dozwoloną, z on conflict do nothing", () => {
    expect(paryMigracji(tekstN14)).toEqual(["admin.mapa_punktow|ceo"]);
    expect(tekstN14).toMatch(/on conflict \(widok, rola\) do nothing;/);
    // Bez zmian tabeli, polityk i funkcji matrycy (ADR-036 pkt 6).
    expect(tekstN14).not.toMatch(/^\s*(alter|create|drop|grant|revoke|update|delete)\b/im);
  });

  test("klucze i role rejestru src/lib/widoki.ts to 31 par migracji n12 i n14 bez 43 par roli ceo (N17, W-89/K4)", () => {
    expect(new Set(paryMatrycy()).size).toBe(74);
    expect(paryMatrycy().filter((p) => p.endsWith("|ceo"))).toHaveLength(43);
    expect(paryRejestru).toHaveLength(31);
    expect([...paryMatrycyBezPrezesa()].sort()).toEqual([...paryRejestru].sort());
    expect(paryRejestru.some((p) => p.endsWith("|ceo"))).toBe(false);
  });

  test("widoki pozaMatryca (W-82/K5): żaden klucz *.instrukcja nie występuje w migracjach matrycy", () => {
    const poza = WIDOKI.filter((w) => w.pozaMatryca).map((w) => w.klucz);
    expect(poza).toHaveLength(6);
    for (const klucz of poza) {
      expect(paryMatrycy().some((p) => p.startsWith(`${klucz}|`)), klucz).toBe(false);
      expect(`${tekstN12}\n${tekstN14}`).not.toContain(`'${klucz}'`);
    }
  });

  test("rejestr: 43 widoki w matrycy, admin.uprawnienia tylko dla administratora (pusta lista ról)", () => {
    expect(WIDOKI.filter(wMatrycy)).toHaveLength(43);
    const uprawnienia = WIDOKI.find((w) => w.klucz === "admin.uprawnienia");
    expect(uprawnienia?.tylkoAdministrator).toBe(true);
    expect(uprawnienia?.role).toEqual([]);
  });

  test("każda para migracji (bez roli ceo, N17) należy do roli z dostępem do danych panelu (R4)", () => {
    for (const p of paryMatrycyBezPrezesa()) {
      const [klucz, rola] = p.split("|");
      const panel = klucz.split(".")[0] as keyof typeof PANELE;
      expect(PANELE[panel]?.role, p).toContain(rola);
    }
  });
});
