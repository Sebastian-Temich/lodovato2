// Rejestr widoków i hook roli (issue #116, T32; ADR-031 pkt 1, ADR-032 pkt 3–5).
// Dzisiejsze uprawnienia tras ze stałej tabeli karty W-69 (do T35: allowedRoles z src/App.tsx).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { UserRole } from "@/types/auth";

const auth = vi.hoisted(() => ({ rola: null as string | null }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: auth.rola ? { id: "u", email: "u@example.com", name: "U", role: auth.rola } : null }),
}));

import { PANELE, WIDOKI, widokiPanelu, type PanelWidokow } from "@/lib/widoki";
import { useAktywnyWidok, useWidokiRoli } from "@/hooks/useWidokiRoli";

const ROLE: UserRole[] = ["ceo", "admin", "production_manager", "warehouse", "driver", "pos_leader", "b2b_client", "logistics"];

/**
 * Trasa → role sprzed N12: stała tabela „Trasa | Role dziś” z karty docs/00-intake/funkcje/W-69.md.
 * Do T35 czytana z allowedRoles w src/App.tsx; od T35 App.tsx przekazuje klucz panelu (ADR-031 pkt 5;
 * E-006, opcja A).
 */
function dzisiejszeUprawnieniaTras(): Record<string, string[]> {
  return {
    "/admin": ["admin", "ceo"],
    "/production": ["production_manager", "admin", "ceo"],
    "/warehouse": ["warehouse", "admin", "ceo"],
    "/pos": ["pos_leader", "admin", "ceo"],
    "/b2b": ["b2b_client", "admin", "ceo"],
    "/logistics": ["logistics", "driver", "admin", "ceo"],
  };
}

const MATRYCA = WIDOKI.filter((w) => !w.tylkoAdministrator);

describe("rejestr widoków src/lib/widoki.ts (ADR-031 pkt 1)", () => {
  // T56 (#193, ADR-036 pkt 6): admin.mapa_punktow dodaje 1 widok matrycy (42→43, 43→44 z uprawnieniami).
  test("43 klucze matrycy + admin.uprawnienia, unikalne, w formacie panel.zakladka", () => {
    expect(MATRYCA).toHaveLength(43);
    expect(WIDOKI).toHaveLength(44);
    const klucze = WIDOKI.map((w) => w.klucz);
    expect(new Set(klucze).size).toBe(44);
    for (const w of WIDOKI) {
      expect(w.klucz).toMatch(/^[a-z0-9_]+\.[a-z0-9_]+$/);
      expect(w.klucz).toBe(`${w.panel}.${w.zakladka}`);
    }
  });

  test("klucze w kolejności menu v2 z ADR-031 pkt 1", () => {
    expect(WIDOKI.map((w) => w.klucz)).toEqual([
      "admin.pulpit", "admin.zamowienia_b2b", "admin.zamowienia_pos", "admin.trasy", "admin.mroznia",
      "admin.stan_pos", "admin.stan_globalny", "admin.magazyn_suchy", "admin.produkty", "admin.lokalizacje",
      "admin.mapa_punktow", "admin.alokacje", "admin.dziennik", "admin.korekty", "admin.bezpieczenstwo", "admin.porzadkowanie",
      "admin.uzytkownicy", "admin.konfiguracja_pos", "admin.uprawnienia",
      "produkcja.zasilenie", "produkcja.mroznia", "produkcja.smaki", "produkcja.historia",
      "magazyn.stan", "magazyn.wydanie", "magazyn.zwroty", "magazyn.straty",
      "logistyka.pulpit", "logistyka.kompletacja", "logistyka.auto", "logistyka.trasy", "logistyka.zwroty",
      "logistyka.mroznia",
      "pos.start", "pos.stan", "pos.inwentaryzacja", "pos.dostawy", "pos.braki", "pos.magazyn_suchy", "pos.historia",
      "b2b.start", "b2b.katalog", "b2b.zamowienia", "b2b.dostawy",
    ]);
  });

  test("74 dozwolone pary (widok, rola), bez roli admin; admin.uprawnienia tylko administrator", () => {
    const pary = MATRYCA.flatMap((w) => w.role.map((r) => `${w.klucz}|${r}`));
    // T56: +1 para (admin.mapa_punktow, ceo), 73→74.
    expect(pary).toHaveLength(74);
    expect(new Set(pary).size).toBe(74);
    expect(pary.some((p) => p.endsWith("|admin"))).toBe(false);
    const uprawnienia = WIDOKI.find((w) => w.klucz === "admin.uprawnienia");
    expect(uprawnienia?.tylkoAdministrator).toBe(true);
    expect(uprawnienia?.role).toEqual([]);
    expect(WIDOKI.filter((w) => w.tylkoAdministrator)).toHaveLength(1);
  });

  test("role z dostępem do danych według panelu (ADR-031 pkt 1)", () => {
    const oczekiwane: Record<PanelWidokow, string[]> = {
      admin: ["ceo"],
      produkcja: ["ceo", "production_manager"],
      magazyn: ["ceo", "warehouse"],
      logistyka: ["ceo", "driver", "logistics"],
      pos: ["ceo", "pos_leader"],
      b2b: ["b2b_client", "ceo"],
    };
    for (const w of MATRYCA) {
      expect([...w.role].sort()).toEqual(oczekiwane[w.panel]);
    }
  });

  test("grupy, etykiety i kolejność według ADR-032 pkt 3", () => {
    const grupy = (panel: PanelWidokow) =>
      widokiPanelu(panel).reduce<[string, string[]][]>((acc, w) => {
        const ostatnia = acc[acc.length - 1];
        if (ostatnia && ostatnia[0] === w.grupa) ostatnia[1].push(w.etykieta);
        else acc.push([w.grupa, [w.etykieta]]);
        return acc;
      }, []);
    expect(grupy("admin")).toEqual([
      ["Operacje", ["Pulpit", "Zamówienia B2B", "Zamówienia POS", "Trasy", "Mroźnia"]],
      ["Stany", ["Stan POS", "Stan globalny", "Magazyn suchy"]],
      ["Katalog", ["Produkty", "Lokalizacje", "Mapa punktów", "Alokacje"]],
      ["Kontrola", ["Dziennik", "Korekty", "Bezpieczeństwo", "Porządkowanie"]],
      ["System", ["Użytkownicy", "Konfig. POS", "Uprawnienia"]],
    ]);
    expect(grupy("magazyn")).toEqual([
      ["Mroźnia", ["Stan magazynu"]],
      ["Ruchy", ["Wydanie do POS", "Zwroty", "Straty"]],
    ]);
    expect(grupy("logistyka")).toEqual([
      ["Dzień", ["Pulpit", "Kompletacja", "Auto", "Trasy"]],
      ["Ruchy", ["Zwroty i puste", "Stan mroźni"]],
    ]);
    expect(grupy("produkcja")).toEqual([
      ["Produkcja", ["Zasilenie", "Mroźnia"]],
      ["Katalog", ["Smaki"]],
      ["Historia", ["Historia partii"]],
    ]);
    expect(grupy("pos")).toEqual([
      ["Pasek", ["Start", "Stan", "Inwentaryzacja", "Dostawy"]],
      ["Więcej", ["Zgłoś brak", "Magazyn suchy", "Historia"]],
    ]);
    expect(grupy("b2b")).toEqual([["Pasek", ["Start", "Katalog", "Zamówienia", "Dostawy"]]]);
  });

  test("kolejność rośnie w panelu, każdy widok ma trasę panelu i ikonę lucide", () => {
    for (const panel of Object.keys(PANELE) as PanelWidokow[]) {
      const lista = widokiPanelu(panel);
      expect(lista.map((w) => w.kolejnosc)).toEqual([...lista.map((w) => w.kolejnosc)].sort((a, b) => a - b));
      for (const w of lista) {
        expect(w.trasa).toBe(PANELE[panel].trasa);
        expect(w.ikona).toBeTruthy();
        expect(w.ikona.displayName ?? (w.ikona as { render?: unknown }).render).toBeTruthy();
      }
    }
  });
});

describe("useWidokiRoli: dzisiejsze uprawnienia (ADR-032 pkt 4)", () => {
  beforeEach(() => {
    auth.rola = null;
  });

  test("dla każdej roli panel ma widoki dokładnie wtedy, gdy allowedRoles trasy w App.tsx ją wpuszcza", () => {
    const trasy = dzisiejszeUprawnieniaTras();
    expect(Object.keys(trasy).sort()).toEqual(Object.values(PANELE).map((p) => p.trasa).sort());
    for (const rola of ROLE) {
      auth.rola = rola;
      for (const panel of Object.keys(PANELE) as PanelWidokow[]) {
        const { result } = renderHook(() => useWidokiRoli(panel));
        const wpuszcza = trasy[PANELE[panel].trasa].includes(rola);
        // Dziś zakładki w panelu nie zależą od roli: rola wpuszczona widzi wszystkie widoki matrycy.
        const oczekiwane = wpuszcza
          ? widokiPanelu(panel).filter((w) => !w.tylkoAdministrator || rola === "admin").map((w) => w.klucz)
          : [];
        expect(result.current.map((w) => w.klucz), `${rola} w ${panel}`).toEqual(oczekiwane);
      }
    }
  });

  test("administrator dostaje wszystkie widoki, z admin.uprawnienia; Prezes bez niego", () => {
    auth.rola = "admin";
    // T56: + admin.mapa_punktow (administrator 18→19, Prezes 17→18).
    expect(renderHook(() => useWidokiRoli("admin")).result.current).toHaveLength(19);
    auth.rola = "ceo";
    const prezes = renderHook(() => useWidokiRoli("admin")).result.current.map((w) => w.klucz);
    expect(prezes).toHaveLength(18);
    expect(prezes).toContain("admin.mapa_punktow");
    expect(prezes).not.toContain("admin.uprawnienia");
  });

  test("bez zalogowanego użytkownika brak widoków", () => {
    expect(renderHook(() => useWidokiRoli("pos")).result.current).toEqual([]);
  });
});

describe("useAktywnyWidok: widok w ?widok= (ADR-032 pkt 5)", () => {
  function render(adres: string) {
    const lokalizacja = { search: "" };
    const opakowanie = ({ children }: { children: ReactNode }) => createElement(MemoryRouter, { initialEntries: [adres] }, children);
    const wynik = renderHook(
      () => {
        const aktywny = useAktywnyWidok("magazyn");
        lokalizacja.search = useLocation().search;
        return aktywny;
      },
      { wrapper: opakowanie },
    );
    return { wynik, lokalizacja };
  }

  beforeEach(() => {
    auth.rola = "warehouse";
  });

  test("?widok=straty otwiera magazyn.straty", () => {
    expect(render("/warehouse?widok=straty").wynik.result.current.aktywny?.klucz).toBe("magazyn.straty");
  });

  test("brak parametru → pierwszy dostępny widok", () => {
    expect(render("/warehouse").wynik.result.current.aktywny?.klucz).toBe("magazyn.stan");
  });

  test("?widok=nieznany → pierwszy widok", () => {
    expect(render("/warehouse?widok=nieznany").wynik.result.current.aktywny?.klucz).toBe("magazyn.stan");
  });

  test("?widok= widoku innego panelu → pierwszy widok", () => {
    expect(render("/warehouse?widok=uprawnienia").wynik.result.current.aktywny?.klucz).toBe("magazyn.stan");
  });

  test("ustawWidok zapisuje zakładkę w ?widok= i zmienia aktywny widok", () => {
    const { wynik, lokalizacja } = render("/warehouse?x=1");
    act(() => wynik.result.current.ustawWidok("magazyn.zwroty"));
    expect(wynik.result.current.aktywny?.klucz).toBe("magazyn.zwroty");
    expect(new URLSearchParams(lokalizacja.search).get("widok")).toBe("zwroty");
    expect(new URLSearchParams(lokalizacja.search).get("x")).toBe("1");
  });

  test("ustawWidok z kluczem niedostępnym dla roli nie zmienia widoku", () => {
    const { wynik } = render("/warehouse?widok=wydanie");
    act(() => wynik.result.current.ustawWidok("admin.uprawnienia"));
    expect(wynik.result.current.aktywny?.klucz).toBe("magazyn.wydanie");
  });
});
