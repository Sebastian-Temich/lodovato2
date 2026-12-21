import { useState, type ReactNode } from "react";
import { Menu, type LucideIcon } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GranicaBledow } from "@/components/wspolne/GranicaBledow";
import type { Widok } from "@/lib/widoki";
import { cn } from "@/lib/utils";
import { ArkuszDolny } from "./ArkuszDolny";
import { PozycjaMenu } from "./PozycjaMenu";

/** Najwięcej pozycji w pasku, razem z „Więcej” (W-67, W-68). */
export const POZYCJE_PASKA = 5;

/** Pozycja nawigacji bez własnego klucza widoku (np. Koszyk klienta B2B w widoku b2b.katalog). */
export interface PozycjaPomocnicza {
  /** Wartość atrybutu data-pozycja. */
  nazwa: string;
  etykieta: string;
  ikona: LucideIcon;
  /** Klucz widoku, za którym stoi pozycja; bez niego pozycja jest na końcu. */
  po?: string;
  licznik?: number;
  aktywna?: boolean;
  onClick: () => void;
}

export interface UkladDotykowyProps {
  widoki: Widok[];
  aktywny?: string;
  onWybierz: (klucz: string) => void;
  liczniki?: Partial<Record<string, number>>;
  pozycjePomocnicze?: PozycjaPomocnicza[];
  /** Dodatkowa treść na końcu listy „Więcej” (np. Wyloguj). */
  stopkaWiecej?: ReactNode;
  /**
   * Najwięcej pozycji w pasku, razem z „Więcej” (ADR-042 pkt 1): domyślnie 5 jak dziś (Punkt sprzedaży);
   * panel klienta B2B podaje 6, więc jego sześć pozycji mieści się bez „Więcej” (W-91).
   */
  limitPozycji?: number;
  children: ReactNode;
}

/**
 * Etykiety paska z więcej niż 5 pozycjami (ok. 58 px na pozycję przy 360 px): zawijanie do kolejnej linii
 * (także w środku słowa, z dzieleniem dla lang="pl", gdy przeglądarka je ma) zamiast ucinania wielokropkiem
 * (W-91 R3, K4; ADR-042 Konsekwencje). Przez selektor rodzica, więc PozycjaMenu i pasek POS bez zmian.
 */
const ZAWIJANIE_ETYKIET =
  "[&>button>span:last-child]:whitespace-normal [&>button>span:last-child]:[overflow-wrap:anywhere] [&>button>span:last-child]:hyphens-auto [&>button>span:last-child]:text-center [&>button>span:last-child]:leading-tight";

type Pozycja = { rodzaj: "widok"; widok: Widok } | { rodzaj: "pomocnicza"; pozycja: PozycjaPomocnicza };

/** Widoki w kolejności rejestru z pozycjami pomocniczymi wstawionymi za ich widokiem. */
function ulozPozycje(widoki: Widok[], pomocnicze: PozycjaPomocnicza[]): Pozycja[] {
  const wynik: Pozycja[] = [];
  for (const w of widoki) {
    wynik.push({ rodzaj: "widok", widok: w });
    for (const p of pomocnicze) if (p.po === w.klucz) wynik.push({ rodzaj: "pomocnicza", pozycja: p });
  }
  for (const p of pomocnicze) {
    if (!p.po || !widoki.some((w) => w.klucz === p.po)) wynik.push({ rodzaj: "pomocnicza", pozycja: p });
  }
  return wynik;
}

/**
 * Układ do pracy palcem (Punkt sprzedaży, Klient B2B; ADR-032 pkt 6): dolny pasek do 767 px, szyna z
 * boku od 768 px (ta sama nawigacja, inny układ CSS, więc każdy klucz jest w niej raz). W pasku najwyżej
 * `limitPozycji` pozycji (domyślnie 5), pozycje pomocnicze się wliczają; gdy zostają widoki poza paskiem,
 * ostatnia pozycja to „Więcej” z ArkuszDolny z resztą widoków.
 */
export function UkladDotykowy({
  widoki,
  aktywny,
  onWybierz,
  liczniki,
  pozycjePomocnicze = [],
  stopkaWiecej,
  limitPozycji = POZYCJE_PASKA,
  children,
}: UkladDotykowyProps) {
  const [wiecejOtwarte, ustawWiecejOtwarte] = useState(false);
  const pozycje = ulozPozycje(widoki, pozycjePomocnicze);
  const sMiejscem = pozycje.length <= limitPozycji;
  const wPasku = sMiejscem ? pozycje : pozycje.slice(0, limitPozycji - 1);
  const wWiecej = sMiejscem ? [] : pozycje.slice(limitPozycji - 1);
  const zawijanie = wPasku.length + (wWiecej.length > 0 ? 1 : 0) > POZYCJE_PASKA;
  const pomocniczaAktywna = pozycjePomocnicze.some((p) => p.aktywna);
  const czyAktywny = (p: Pozycja) =>
    p.rodzaj === "widok" ? !pomocniczaAktywna && p.widok.klucz === aktywny : Boolean(p.pozycja.aktywna);
  const wiecejAktywne = wWiecej.some(czyAktywny);

  const pozycjaNawigacji = (p: Pozycja, wariant: "pasek" | "lista", poWyborze?: () => void) =>
    p.rodzaj === "widok" ? (
      <PozycjaMenu
        key={p.widok.klucz}
        wariant={wariant}
        klucz={p.widok.klucz}
        etykieta={p.widok.etykieta}
        ikona={p.widok.ikona}
        aktywna={czyAktywny(p)}
        licznik={liczniki?.[p.widok.klucz]}
        onClick={() => {
          poWyborze?.();
          onWybierz(p.widok.klucz);
        }}
      />
    ) : (
      <PozycjaMenu
        key={`pozycja-${p.pozycja.nazwa}`}
        wariant={wariant}
        pozycja={p.pozycja.nazwa}
        etykieta={p.pozycja.etykieta}
        ikona={p.pozycja.ikona}
        aktywna={czyAktywny(p)}
        licznik={p.pozycja.licznik}
        onClick={() => {
          poWyborze?.();
          p.pozycja.onClick();
        }}
      />
    );

  return (
    <DashboardLayout>
      <div data-uklad="dotykowy" className="pb-24 md:flex md:items-start md:gap-6 md:pb-0">
        <nav
          aria-label="Nawigacja panelu"
          data-zawijanie={zawijanie ? "" : undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-border bg-white px-1 pb-4 pt-1 md:sticky md:top-4 md:z-auto md:w-[104px] md:shrink-0 md:flex-col md:gap-1 md:rounded-xl md:border-2 md:px-0 md:py-3 md:[&>button]:min-h-[76px] md:[&>button]:w-full md:[&>button]:flex-none",
            zawijanie && ZAWIJANIE_ETYKIET,
          )}
        >
          {wPasku.map((p) => pozycjaNawigacji(p, "pasek"))}
          {wWiecej.length > 0 && (
            <PozycjaMenu
              wariant="pasek"
              etykieta="Więcej"
              ikona={Menu}
              aktywna={wiecejAktywne}
              rozwiniete={wiecejOtwarte}
              onClick={() => ustawWiecejOtwarte(true)}
            />
          )}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* #181: awaria widoku daje ekran „Coś poszło nie tak”, nawigacja zostaje. */}
          <GranicaBledow kluczResetu={aktywny}>{children}</GranicaBledow>
        </div>
      </div>
      {wWiecej.length > 0 && (
        <ArkuszDolny otwarty={wiecejOtwarte} onZmianaOtwarcia={ustawWiecejOtwarte} tytul="Więcej">
          <div className="flex flex-col">
            {wWiecej.map((p) => pozycjaNawigacji(p, "lista", () => ustawWiecejOtwarte(false)))}
            {stopkaWiecej}
          </div>
        </ArkuszDolny>
      )}
    </DashboardLayout>
  );
}
