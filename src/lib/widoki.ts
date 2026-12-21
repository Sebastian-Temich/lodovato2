// Rejestr widoków: jedno źródło dla menu, tras, przekierowań i matrycy uprawnień
// (ADR-031 pkt 1, ADR-032 pkt 3). Klucz `panel.zakladka`, kolejność = kolejność menu v2.
// Zadania paneli (M16, M17) czytają rejestr i go nie zmieniają. Ostatni widok każdego panelu to
// „Instrukcja” poza matrycą (`pozaMatryca`, W-82, ADR-037 pkt 1, 2; T58).
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  ClipboardList,
  Eye,
  Grid3X3,
  History,
  Home,
  IceCream,
  KeyRound,
  LayoutDashboard,
  MapPin,
  MapPinned,
  Package,
  PackageCheck,
  Plus,
  RotateCcw,
  Route,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Snowflake,
  Sparkles,
  Truck,
  Users,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

export type PanelWidokow = "admin" | "produkcja" | "magazyn" | "logistyka" | "pos" | "b2b";

/** Rola z wpisem w matrycy: administrator jest poza matrycą i ma zawsze wszystkie widoki. */
export type RolaMatrycy = Exclude<UserRole, "admin">;

export interface Panel {
  /** Trasa panelu w src/App.tsx. */
  trasa: string;
  /** Role z dostępem do danych panelu (ADR-031 pkt 1, R4); administrator poza listą. */
  role: readonly RolaMatrycy[];
}

export interface Widok {
  /** `panel.zakladka`, wspólny z migracją matrycy (ADR-031). */
  klucz: string;
  panel: PanelWidokow;
  /** Wartość parametru `?widok=` (ADR-032 pkt 5). */
  zakladka: string;
  trasa: string;
  etykieta: string;
  grupa: string;
  /** Pozycja w menu całej aplikacji (rośnie w kolejności rejestru). */
  kolejnosc: number;
  ikona: LucideIcon;
  /** Role z dostępem do danych (dozwolone pary matrycy); pusta dla widoku tylko administratora. */
  role: readonly RolaMatrycy[];
  /** Widok poza matrycą, tylko dla administratora (`admin.uprawnienia`). */
  tylkoAdministrator: boolean;
  /**
   * Widok poza matrycą dla każdej roli panelu (`PANEL.instrukcja`, ADR-037 pkt 1): bez pary w
   * `uprawnienia_widokow`, bez wiersza na ekranie „Uprawnienia”, nie do wyłączenia; wyklucza się z
   * `tylkoAdministrator`.
   */
  pozaMatryca: boolean;
}

// N17 (W-89 R1, R4, ADR-041 pkt 7): bez dawnej roli prezesa; panel administratora tylko dla `admin`
// (poza listą). Pary tej roli w uprawnienia_widokow zostają w bazie do kontrakcji, bez wpływu na dostęp.
export const PANELE: Record<PanelWidokow, Panel> = {
  admin: { trasa: "/admin", role: [] },
  produkcja: { trasa: "/production", role: ["production_manager"] },
  magazyn: { trasa: "/warehouse", role: ["warehouse"] },
  logistyka: { trasa: "/logistics", role: ["logistics", "driver"] },
  pos: { trasa: "/pos", role: ["pos_leader"] },
  b2b: { trasa: "/b2b", role: ["b2b_client"] },
};

type Wpis = [zakladka: string, etykieta: string, grupa: string, ikona: LucideIcon];

const WPISY: Record<PanelWidokow, Wpis[]> = {
  // W-63: Operacje, Stany, Katalog, Kontrola, System (AdminV2.jsx NAV) + Uprawnienia (W-69 Z9)
  // + Mapa punktów (W-81, ADR-036 pkt 6; para w migracji *_n14_widok_mapa_punktow.sql).
  admin: [
    ["pulpit", "Pulpit", "Operacje", LayoutDashboard],
    ["zamowienia_b2b", "Zamówienia B2B", "Operacje", ShoppingCart],
    ["zamowienia_pos", "Zamówienia POS", "Operacje", ClipboardList],
    ["trasy", "Trasy", "Operacje", Route],
    ["mroznia", "Mroźnia", "Operacje", Snowflake],
    ["stan_pos", "Stan POS", "Stany", Eye],
    ["stan_globalny", "Stan globalny", "Stany", Grid3X3],
    ["magazyn_suchy", "Magazyn suchy", "Stany", Warehouse],
    ["produkty", "Produkty", "Katalog", Package],
    ["lokalizacje", "Lokalizacje", "Katalog", MapPin],
    ["mapa_punktow", "Mapa punktów", "Katalog", MapPinned],
    ["alokacje", "Alokacje", "Katalog", BarChart3],
    ["dziennik", "Dziennik", "Kontrola", BookOpen],
    ["korekty", "Korekty", "Kontrola", Wrench],
    ["bezpieczenstwo", "Bezpieczeństwo", "Kontrola", Shield],
    ["porzadkowanie", "Porządkowanie", "Kontrola", Sparkles],
    ["uzytkownicy", "Użytkownicy", "System", Users],
    ["konfiguracja_pos", "Konfig. POS", "System", Settings],
    ["uprawnienia", "Uprawnienia", "System", KeyRound],
  ],
  // W-66: Produkcja, Katalog, Historia (ProductionV2.jsx groups).
  produkcja: [
    ["zasilenie", "Zasilenie", "Produkcja", Plus],
    ["mroznia", "Mroźnia", "Produkcja", Snowflake],
    ["smaki", "Smaki", "Katalog", IceCream],
    ["historia", "Historia partii", "Historia", History],
  ],
  // W-64: Mroźnia, Ruchy (WarehouseV2.jsx groups; bez Pulpitu i Historii, W-64 Z1, Z3).
  magazyn: [
    ["stan", "Stan magazynu", "Mroźnia", Package],
    ["wydanie", "Wydanie do POS", "Ruchy", Truck],
    ["zwroty", "Zwroty", "Ruchy", RotateCcw],
    ["straty", "Straty", "Ruchy", AlertTriangle],
  ],
  // W-65: Dzień, Ruchy (LogisticsV2.jsx groups).
  logistyka: [
    ["pulpit", "Pulpit", "Dzień", LayoutDashboard],
    ["kompletacja", "Kompletacja", "Dzień", Package],
    ["auto", "Auto", "Dzień", Truck],
    ["trasy", "Trasy", "Dzień", Route],
    ["zwroty", "Zwroty i puste", "Ruchy", RotateCcw],
    ["mroznia", "Stan mroźni", "Ruchy", Snowflake],
  ],
  // W-67; T74 (#255, decyzja właściciela 2026-12-21): wszystkie widoki w pasku i w szynie, bez „Więcej”
  // (było: Zgłoś brak, Magazyn suchy, Historia w grupie „Więcej”).
  pos: [
    ["start", "Start", "Pasek", Home],
    ["stan", "Stan", "Pasek", IceCream],
    ["inwentaryzacja", "Inwentaryzacja", "Pasek", ClipboardCheck],
    ["dostawy", "Dostawy", "Pasek", PackageCheck],
    ["braki", "Zgłoś brak", "Pasek", AlertTriangle],
    ["magazyn_suchy", "Magazyn suchy", "Pasek", Warehouse],
    ["historia", "Historia", "Pasek", History],
  ],
  // W-68: pasek Start, Katalog (z pozycją pomocniczą Koszyk), Zamówienia, Dostawy.
  b2b: [
    ["start", "Start", "Pasek", Home],
    ["katalog", "Katalog", "Pasek", ShoppingBag],
    ["zamowienia", "Zamówienia", "Pasek", ClipboardList],
    ["dostawy", "Dostawy", "Pasek", PackageCheck],
  ],
};

const KOLEJNOSC_PANELI: PanelWidokow[] = ["admin", "produkcja", "magazyn", "logistyka", "pos", "b2b"];

/** Zakładka widoku „Instrukcja” (W-82, ADR-037 pkt 1): ostatni wpis każdego panelu, poza matrycą. */
export const ZAKLADKA_INSTRUKCJI = "instrukcja";
const INSTRUKCJA: Wpis = [ZAKLADKA_INSTRUKCJI, "Instrukcja", "Pomoc", BookOpenText];

export const WIDOKI: readonly Widok[] = KOLEJNOSC_PANELI.flatMap((panel) =>
  [...WPISY[panel], INSTRUKCJA].map(([zakladka, etykieta, grupa, ikona]) => {
    const tylkoAdministrator = panel === "admin" && zakladka === "uprawnienia";
    const pozaMatryca = zakladka === ZAKLADKA_INSTRUKCJI;
    return {
      klucz: `${panel}.${zakladka}`,
      panel,
      zakladka,
      trasa: PANELE[panel].trasa,
      etykieta,
      grupa,
      kolejnosc: 0,
      ikona,
      role: tylkoAdministrator ? [] : PANELE[panel].role,
      tylkoAdministrator,
      pozaMatryca,
    };
  }),
).map((w, i) => ({ ...w, kolejnosc: i + 1 }));

/** Czy widok ma pary w matrycy uprawnień (bez `admin.uprawnienia` i widoków `pozaMatryca`). */
export function wMatrycy(w: Widok): boolean {
  return !w.tylkoAdministrator && !w.pozaMatryca;
}

/**
 * Ustalone miejsca podziału długich słów etykiet menu (miękki łącznik U+00AD; T74, #255, decyzja
 * właściciela 2026-12-21, np. „Inwenta-ryzacja”): w pasku i szynie układu dotykowego słowo dzieli się
 * tylko tu, z widocznym łącznikiem. Etykieta w rejestrze, `aria-label` i `data-etykieta` są bez łącznika.
 */
export const MIEJSCA_PODZIALU: Readonly<Record<string, string>> = {
  Inwentaryzacja: "Inwenta\u00ADryzacja",
  Instrukcja: "Instruk\u00ADcja",
  Zamówienia: "Zamó\u00ADwienia",
};

/** Etykieta z miękkimi łącznikami w ustalonych miejscach (MIEJSCA_PODZIALU), słowo po słowie. */
export function napisZPodzialem(etykieta: string): string {
  return etykieta
    .split(" ")
    .map((slowo) => MIEJSCA_PODZIALU[slowo] ?? slowo)
    .join(" ");
}

/** Widoki panelu w kolejności menu. */
export function widokiPanelu(panel: PanelWidokow): Widok[] {
  return WIDOKI.filter((w) => w.panel === panel);
}

/** Widok o kluczu `panel.zakladka` albo `undefined`. */
export function widok(klucz: string): Widok | undefined {
  return WIDOKI.find((w) => w.klucz === klucz);
}

/** Czy rola ma widok według dzisiejszych uprawnień (administrator: każdy widok). */
export function rolaMaWidok(rola: UserRole, w: Widok): boolean {
  return rola === "admin" || (w.role as readonly UserRole[]).includes(rola);
}
