// Atrapa klienta Supabase dla testów charakteryzujących hooków z src/hooks (#9, Z-07).
// Zapisuje każde zapytanie (tabela + łańcuch wywołań) i odpowiada wynikiem z funkcji ustawionej w teście.
// Nie łączy się z siecią ani z bazą.
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export interface Operacja {
  metoda: string;
  args: unknown[];
}

export interface Zapytanie {
  tabela: string;
  operacje: Operacja[];
}

export interface Wynik {
  data: unknown;
  error: unknown;
}

export type Odpowiadacz = (zapytanie: Zapytanie, historia: Zapytanie[]) => Wynik;

/** Odpowiedź na `supabase.rpc(nazwa, args)` (N7, T16); domyślnie `{ data: null, error: null }` jak dotąd. */
export type OdpowiadaczRpc = (nazwa: string, args: unknown, historia: Zapytanie[]) => Wynik;

/** Błąd PostgREST dla funkcji, której nie ma w bazie (stara baza bez N7; ADR-024 pkt 2). */
export const BRAK_FUNKCJI = {
  code: "PGRST202",
  message: "Could not find the function in the schema cache",
  details: null,
  hint: null,
} as const;

const METODY_LANCUCHA = [
  "select",
  "insert",
  "update",
  "upsert",
  "delete",
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "is",
  "not",
  "or",
  "order",
  "limit",
  "match",
];

export const UZYTKOWNIK_TESTOWY = "00000000-0000-4000-8000-000000000001";

function utworzAtrape() {
  const historia: Zapytanie[] = [];
  let odpowiadacz: Odpowiadacz = () => ({ data: null, error: null });
  let odpowiadaczRpc: OdpowiadaczRpc = () => ({ data: null, error: null });

  const zapytanie = (tabela: string) => {
    const z: Zapytanie = { tabela, operacje: [] };
    historia.push(z);
    const lancuch: Record<string, unknown> = {};
    for (const metoda of METODY_LANCUCHA) {
      lancuch[metoda] = (...args: unknown[]) => {
        z.operacje.push({ metoda, args });
        return lancuch;
      };
    }
    const zakoncz = (metoda: string) => () => {
      z.operacje.push({ metoda, args: [] });
      return Promise.resolve(odpowiadacz(z, historia));
    };
    lancuch.single = zakoncz("single");
    lancuch.maybeSingle = zakoncz("maybeSingle");
    lancuch.then = (ok?: (w: Wynik) => unknown, blad?: (e: unknown) => unknown) =>
      Promise.resolve(odpowiadacz(z, historia)).then(ok, blad);
    return lancuch;
  };

  const supabase = {
    from: (tabela: string) => zapytanie(tabela),
    rpc: (nazwa: string, args: unknown) => {
      historia.push({ tabela: `rpc:${nazwa}`, operacje: [{ metoda: "rpc", args: [args] }] });
      return Promise.resolve(odpowiadaczRpc(nazwa, args, historia));
    },
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: UZYTKOWNIK_TESTOWY } }, error: null }),
    },
  };

  return {
    supabase,
    historia,
    ustawOdpowiedzi(f: Odpowiadacz) {
      odpowiadacz = f;
    },
    ustawOdpowiedziRpc(f: OdpowiadaczRpc) {
      odpowiadaczRpc = f;
    },
    wyczysc() {
      historia.length = 0;
      odpowiadacz = () => ({ data: null, error: null });
      odpowiadaczRpc = () => ({ data: null, error: null });
    },
  };
}

// Jedna instancja na plik testów: vi.mock klienta Supabase zwraca atrapa.supabase.
export const atrapa = utworzAtrape();

export function zapytaniaDo(tabela: string): Zapytanie[] {
  return atrapa.historia.filter((z) => z.tabela === tabela);
}

export function argumentyOperacji(z: Zapytanie, metoda: string): unknown[][] {
  return z.operacje.filter((o) => o.metoda === metoda).map((o) => o.args);
}

export function opakowanieZapytan() {
  const klient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: klient }, children);
}
