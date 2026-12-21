// Rejestr widoków i hook roli (issue #116, T32; ADR-031 pkt 1, ADR-032 pkt 3–5).
// Dzisiejsze uprawnienia tras ze stałej tabeli karty W-69 (do T35: allowedRoles z src/App.tsx).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { BookOpenText } from "lucide-react";
import { TRASA_BRAK_WIDOKOW, sciezkaStartowa, widokiRoli, type MatrycaRoli, type UserRole } from "@/types/auth";

const auth = vi.hoisted(() => ({ rola: null as string | null }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: auth.rola ? { id: "u", email: "u@example.com", name: "U", role: auth.rola } : null }),
}));

import { MIEJSCA_PODZIALU, PANELE, WIDOKI, napisZPodzialem, widokiPanelu, wMatrycy, type PanelWidokow } from "@/lib/widoki";
import { useAktywnyWidok, useWidokiRoli } from "@/hooks/useWidokiRoli";

// N17 (issue #242, W-89 R1, ADR-041 pkt 7): 7 ról aplikacji, bez dawnej roli prezesa.
const ROLE: UserRole[] = ["admin", "production_manager", "warehouse", "driver", "pos_leader", "b2b_client", "logistics"];

/**
 * Trasa → role sprzed N12: stała tabela „Trasa | Role dziś” z karty docs/00-intake/funkcje/W-69.md.
 * Do T35 czytana z allowedRoles w src/App.tsx; od T35 App.tsx przekazuje klucz panelu (ADR-031 pkt 5;
 * E-006, opcja A). N17 (W-89): bez dawnej roli prezesa, której konta mają rolę admin.
 */
function dzisiejszeUprawnieniaTras(): Record<string, string[]> {
  return {
    "/admin": ["admin"],
    "/production": ["production_manager", "admin"],
    "/warehouse": ["warehouse", "admin"],
    "/pos": ["pos_leader", "admin"],
    "/b2b": ["b2b_client", "admin"],
    "/logistics": ["logistics", "driver", "admin"],
  };
}

const MATRYCA = WIDOKI.filter(wMatrycy);
const PANELE_KOLEJNO: PanelWidokow[] = ["admin", "produkcja", "magazyn", "logistyka", "pos", "b2b"];

describe("rejestr widoków src/lib/widoki.ts (ADR-031 pkt 1)", () => {
  // T56 (#193, ADR-036 pkt 6): admin.mapa_punktow dodaje 1 widok matrycy (42→43, 43→44 z uprawnieniami).
  // T58 (#205, ADR-037 pkt 1): + 6 widoków PANEL.instrukcja poza matrycą (44→50), matryca bez zmian.
  test("43 klucze matrycy + admin.uprawnienia + 6 × instrukcja, unikalne, w formacie panel.zakladka", () => {
    expect(MATRYCA).toHaveLength(43);
    expect(WIDOKI).toHaveLength(50);
    const klucze = WIDOKI.map((w) => w.klucz);
    expect(new Set(klucze).size).toBe(50);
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
      "admin.uzytkownicy", "admin.konfiguracja_pos", "admin.uprawnienia", "admin.instrukcja",
      "produkcja.zasilenie", "produkcja.mroznia", "produkcja.smaki", "produkcja.historia", "produkcja.instrukcja",
      "magazyn.stan", "magazyn.wydanie", "magazyn.zwroty", "magazyn.straty", "magazyn.instrukcja",
      "logistyka.pulpit", "logistyka.kompletacja", "logistyka.auto", "logistyka.trasy", "logistyka.zwroty",
      "logistyka.mroznia", "logistyka.instrukcja",
      "pos.start", "pos.stan", "pos.inwentaryzacja", "pos.dostawy", "pos.braki", "pos.magazyn_suchy", "pos.historia",
      "pos.instrukcja",
      "b2b.start", "b2b.katalog", "b2b.zamowienia", "b2b.dostawy", "b2b.instrukcja",
    ]);
  });

  test("„Instrukcja” (ADR-037 pkt 1, 2): ostatni widok każdego z 6 paneli, pozaMatryca, grupa „Pomoc”, ikona BookOpenText", () => {
    for (const panel of PANELE_KOLEJNO) {
      const lista = widokiPanelu(panel);
      const ostatni = lista[lista.length - 1];
      expect(ostatni.klucz, panel).toBe(`${panel}.instrukcja`);
      expect(ostatni.zakladka).toBe("instrukcja");
      expect(ostatni.etykieta).toBe("Instrukcja");
      expect(ostatni.grupa).toBe("Pomoc");
      expect(ostatni.ikona).toBe(BookOpenText);
      expect(ostatni.pozaMatryca).toBe(true);
      expect(ostatni.tylkoAdministrator).toBe(false);
      expect(wMatrycy(ostatni)).toBe(false);
    }
    expect(WIDOKI.filter((w) => w.pozaMatryca)).toHaveLength(6);
    expect(WIDOKI.filter((w) => w.pozaMatryca && w.tylkoAdministrator)).toEqual([]);
  });

  test("31 dozwolonych par (widok, rola), bez roli admin; admin.uprawnienia tylko administrator", () => {
    const pary = MATRYCA.flatMap((w) => w.role.map((r) => `${w.klucz}|${r}`));
    // T56: +1 para (admin.mapa_punktow, ceo), 73→74. N17 (#242, W-89/K4): bez 43 par dawnej roli
    // prezesa (zostają w bazie do kontrakcji, ADR-041 pkt 4), 74→31; panel administratora bez par.
    expect(pary).toHaveLength(31);
    expect(new Set(pary).size).toBe(31);
    expect(pary.filter((p) => p.startsWith("admin."))).toEqual([]);
    expect(pary.some((p) => p.endsWith("|admin"))).toBe(false);
    const uprawnienia = WIDOKI.find((w) => w.klucz === "admin.uprawnienia");
    expect(uprawnienia?.tylkoAdministrator).toBe(true);
    expect(uprawnienia?.role).toEqual([]);
    expect(WIDOKI.filter((w) => w.tylkoAdministrator)).toHaveLength(1);
  });

  test("role z dostępem do danych według panelu (ADR-031 pkt 1)", () => {
    // N17 (W-89 R1, R4): administrator poza listą, dawnej roli prezesa nie ma.
    const oczekiwane: Record<PanelWidokow, string[]> = {
      admin: [],
      produkcja: ["production_manager"],
      magazyn: ["warehouse"],
      logistyka: ["driver", "logistics"],
      pos: ["pos_leader"],
      b2b: ["b2b_client"],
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
      ["Pomoc", ["Instrukcja"]],
    ]);
    expect(grupy("magazyn")).toEqual([
      ["Mroźnia", ["Stan magazynu"]],
      ["Ruchy", ["Wydanie do POS", "Zwroty", "Straty"]],
      ["Pomoc", ["Instrukcja"]],
    ]);
    expect(grupy("logistyka")).toEqual([
      ["Dzień", ["Pulpit", "Kompletacja", "Auto", "Trasy"]],
      ["Ruchy", ["Zwroty i puste", "Stan mroźni"]],
      ["Pomoc", ["Instrukcja"]],
    ]);
    expect(grupy("produkcja")).toEqual([
      ["Produkcja", ["Zasilenie", "Mroźnia"]],
      ["Katalog", ["Smaki"]],
      ["Historia", ["Historia partii"]],
      ["Pomoc", ["Instrukcja"]],
    ]);
    expect(grupy("pos")).toEqual([
      // T74 (#255): punkt sprzedaży bez „Więcej”, wszystkie widoki w grupie „Pasek”.
      ["Pasek", ["Start", "Stan", "Inwentaryzacja", "Dostawy", "Zgłoś brak", "Magazyn suchy", "Historia"]],
      ["Pomoc", ["Instrukcja"]],
    ]);
    expect(grupy("b2b")).toEqual([
      ["Pasek", ["Start", "Katalog", "Zamówienia", "Dostawy"]],
      ["Pomoc", ["Instrukcja"]],
    ]);
  });

  // T74 (#255): długie słowo dzieli się tylko w ustalonym miejscu (miękki łącznik), inne słowa bez zmian.
  test("napisZPodzialem: miękki łącznik tylko w słowach z MIEJSCA_PODZIALU, bez zmiany liter", () => {
    expect(napisZPodzialem("Inwentaryzacja")).toBe("Inwenta\u00ADryzacja");
    expect(napisZPodzialem("Magazyn suchy")).toBe("Magazyn suchy");
    expect(napisZPodzialem("Zgłoś brak")).toBe("Zgłoś brak");
    for (const [slowo, zPodzialem] of Object.entries(MIEJSCA_PODZIALU)) {
      expect(zPodzialem.replace(/\u00AD/g, "")).toBe(slowo);
      expect(zPodzialem.split("\u00AD")).toHaveLength(2);
    }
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
        // Dziś zakładki w panelu nie zależą od roli: rola wpuszczona widzi wszystkie widoki matrycy
        // i „Instrukcję” na końcu (T58, ADR-037 pkt 1).
        const oczekiwane = wpuszcza
          ? widokiPanelu(panel).filter((w) => !w.tylkoAdministrator || rola === "admin").map((w) => w.klucz)
          : [];
        if (wpuszcza) expect(oczekiwane[oczekiwane.length - 1]).toBe(`${panel}.instrukcja`);
        expect(result.current.map((w) => w.klucz), `${rola} w ${panel}`).toEqual(oczekiwane);
      }
    }
  });

  test("administrator dostaje wszystkie widoki, z admin.uprawnienia; żadna inna rola nie ma panelu administratora (W-89 R4)", () => {
    auth.rola = "admin";
    // T56: + admin.mapa_punktow (administrator 18→19). T58: + admin.instrukcja (20).
    const admin = renderHook(() => useWidokiRoli("admin")).result.current.map((w) => w.klucz);
    expect(admin).toHaveLength(20);
    expect(admin).toContain("admin.uprawnienia");
    for (const rola of ROLE.filter((r) => r !== "admin")) {
      auth.rola = rola;
      expect(renderHook(() => useWidokiRoli("admin")).result.current, rola).toEqual([]);
    }
  });

  test("bez zalogowanego użytkownika brak widoków", () => {
    expect(renderHook(() => useWidokiRoli("pos")).result.current).toEqual([]);
  });
});

/** Matryca roli z wyłączonymi widokami (klucz → false); pozostałe klucze włączone (R7). */
function matrycaZWylaczonymi(klucze: string[]): MatrycaRoli {
  return new Map(klucze.map((k) => [k, false]));
}

describe("widokiRoli i sciezkaStartowa z widokami pozaMatryca (W-82/K5, ADR-037 pkt 1, 5)", () => {
  test("każda z 7 ról z co najmniej jednym widokiem ma „Instrukcję” na końcu listy menu każdego swojego panelu", () => {
    for (const rola of ROLE) {
      const widoki = widokiRoli(rola, null);
      expect(widoki.length, rola).toBeGreaterThan(0);
      const panele = [...new Set(widoki.map((w) => w.panel))];
      for (const panel of panele) {
        const wPanelu = widoki.filter((w) => w.panel === panel).map((w) => w.klucz);
        expect(wPanelu[wPanelu.length - 1], `${rola} w ${panel}`).toBe(`${panel}.instrukcja`);
        expect(wPanelu.filter((k) => k.endsWith(".instrukcja"))).toHaveLength(1);
      }
    }
  });

  test("„Instrukcji” nie da się wyłączyć: wpis false w matrycy dla *.instrukcja jest pomijany (R2)", () => {
    const widoki = widokiRoli("driver", matrycaZWylaczonymi(["logistyka.instrukcja"])).map((w) => w.klucz);
    expect(widoki[widoki.length - 1]).toBe("logistyka.instrukcja");
  });

  test("rola z matrycą wyłączającą wszystkie widoki: bez widoków (także bez „Instrukcji”) i sciezkaStartowa /brak-widokow", () => {
    const wszystkie = widokiPanelu("logistyka").filter(wMatrycy).map((w) => w.klucz);
    const matryca = matrycaZWylaczonymi(wszystkie);
    expect(widokiRoli("driver", matryca)).toEqual([]);
    expect(sciezkaStartowa("driver", matryca)).toBe(TRASA_BRAK_WIDOKOW);
  });

  test("rola z jednym widokiem: sciezkaStartowa to trasa tego widoku, nie „Instrukcja”; menu = widok i „Instrukcja”", () => {
    const poza = widokiPanelu("logistyka").filter((w) => wMatrycy(w) && w.klucz !== "logistyka.trasy").map((w) => w.klucz);
    const matryca = matrycaZWylaczonymi(poza);
    expect(widokiRoli("driver", matryca).map((w) => w.klucz)).toEqual(["logistyka.trasy", "logistyka.instrukcja"]);
    expect(sciezkaStartowa("driver", matryca)).toBe("/logistics");
    // N17 (#242): przypadek „rola w kilku panelach z wyłączonym jednym” miała tylko dawna rola prezesa;
    // administrator ignoruje matrycę i ma „Instrukcję” w każdym panelu.
    const admin = widokiRoli("admin", matrycaZWylaczonymi(widokiPanelu("pos").filter(wMatrycy).map((w) => w.klucz)));
    expect(admin.filter((w) => w.pozaMatryca).map((w) => w.klucz)).toEqual([
      "admin.instrukcja", "produkcja.instrukcja", "magazyn.instrukcja", "logistyka.instrukcja", "pos.instrukcja",
      "b2b.instrukcja",
    ]);
  });

  test("sciezkaStartowa każdej roli bez matrycy to trasa pierwszego widoku matrycy (bez zmian po T58)", () => {
    const oczekiwane: Record<UserRole, string> = {
      admin: "/admin", production_manager: "/production", warehouse: "/warehouse",
      logistics: "/logistics", driver: "/logistics", pos_leader: "/pos", b2b_client: "/b2b",
    };
    for (const rola of ROLE) expect(sciezkaStartowa(rola, null), rola).toBe(oczekiwane[rola]);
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
