import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { napisZPodzialem } from "@/lib/widoki";

export type WariantPozycji = "menu" | "pasek" | "lista";

/**
 * Napis pozycji paska (T74, #255): `linia` jak dotąd (jedna linia, wielokropek; pasek układu biurowego),
 * `zawijany` (układ dotykowy do 5 pozycji: wersaliki 11 px do dwóch linii) i `gesty` (układ dotykowy z
 * ponad 5 pozycjami: na telefonie 10 px bez wersalików, od 768 px w szynie jak `zawijany`).
 * W `zawijany` i `gesty` napis łamie się tylko między wyrazami albo w miejscu miękkiego łącznika
 * (MIEJSCA_PODZIALU w src/lib/widoki.ts, widoczny łącznik przy złamaniu), nigdy w dowolnym miejscu słowa.
 */
export type NapisPozycji = "linia" | "zawijany" | "gesty";

/** Zasady łamania napisów bez ucinania: tylko między wyrazami i w miejscu miękkiego łącznika. */
const LAMANIE = "whitespace-normal [overflow-wrap:normal] [word-break:normal] hyphens-manual text-center leading-tight";

const KLASY_NAPISU: Record<NapisPozycji, { napis: string; aktywny: string; zwykly: string }> = {
  linia: {
    napis: "truncate px-1 text-[11px] uppercase tracking-[.03em]",
    aktywny: "font-black",
    zwykly: "font-bold",
  },
  zawijany: {
    napis: `${LAMANIE} px-1 text-[11px] uppercase tracking-[.03em]`,
    aktywny: "font-black",
    zwykly: "font-bold",
  },
  // Telefon: 8 pozycji po 45 px przy 360 px. Najdłuższe słowo bez podziału („Magazyn”) przy 10 px miało
  // 46 px (CI run 50893435094), więc 9,5 px z odstępem −0,02 em (ok. 43 px) i ta sama grubość dla pozycji
  // aktywnej (wyróżnia ją pigułka ikony i kolor), żeby aktywna pozycja też się mieściła. Od 768 px szyna
  // 104 px: napis jak `zawijany`.
  gesty: {
    napis: `${LAMANIE} px-0 text-[9.5px] tracking-[-.02em] md:px-1 md:text-[11px] md:uppercase md:tracking-[.03em]`,
    aktywny: "font-semibold md:font-black",
    zwykly: "font-semibold md:font-bold",
  },
};

export interface PozycjaMenuProps {
  etykieta: string;
  ikona: LucideIcon;
  aktywna?: boolean;
  /** Liczba spraw; 0 i brak licznika nie są pokazywane. */
  licznik?: number;
  onClick: () => void;
  /** Klucz widoku z rejestru (atrybut data-widok, kontrakt e2e; ADR-032 pkt 8). */
  klucz?: string;
  /** Nazwa pozycji pomocniczej bez własnego klucza (atrybut data-pozycja). */
  pozycja?: string;
  wariant?: WariantPozycji;
  /** Pozycja otwierająca okno (np. „Więcej”): aria-haspopup="dialog" i aria-expanded z tą wartością. */
  rozwiniete?: boolean;
  /** Napis w wariancie `pasek` (domyślnie `linia`, jak dotąd). */
  napis?: NapisPozycji;
}

/**
 * Pozycja nawigacji układów v2. `menu`: boczne menu (wzorzec NavItemV2), `pasek`: dolny pasek i szyna
 * układu dotykowego (NavBtn; szynę od 768 px układa rodzic), `lista`: lista od dołu („Więcej”, MoreView).
 */
export function PozycjaMenu({
  etykieta,
  ikona: Ikona,
  aktywna = false,
  licznik,
  onClick,
  klucz,
  pozycja,
  wariant = "menu",
  rozwiniete,
  napis = "linia",
}: PozycjaMenuProps) {
  const pokazLicznik = typeof licznik === "number" && licznik > 0;
  const wspolne = {
    type: "button" as const,
    onClick,
    "data-widok": klucz,
    "data-pozycja": klucz ? undefined : pozycja,
    "data-etykieta": etykieta,
    "aria-current": aktywna ? ("page" as const) : undefined,
    "aria-label": pokazLicznik ? `${etykieta}, ${licznik}` : etykieta,
    "aria-haspopup": rozwiniete === undefined ? undefined : ("dialog" as const),
    "aria-expanded": rozwiniete,
  };

  if (wariant === "pasek") {
    const klasy = KLASY_NAPISU[napis];
    return (
      <button
        {...wspolne}
        className="relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative flex h-8 w-14 max-w-full items-center justify-center rounded-full transition-colors duration-150 motion-reduce:transition-none",
            aktywna ? "bg-brand-black text-white" : "text-brand-black",
          )}
        >
          <Ikona className={cn("h-[22px] w-[22px]", aktywna && "stroke-[2.5]")} />
          {pokazLicznik && (
            <span className="absolute -top-1 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-brand-red px-1 text-[11px] font-bold text-white">
              {licznik}
            </span>
          )}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "max-w-full",
            klasy.napis,
            aktywna ? klasy.aktywny : klasy.zwykly,
            aktywna ? "text-brand-black" : "text-muted-foreground",
          )}
        >
          {napis === "linia" ? etykieta : napisZPodzialem(etykieta)}
        </span>
      </button>
    );
  }

  if (wariant === "lista") {
    return (
      <button
        {...wspolne}
        className={cn(
          "flex min-h-[60px] w-full items-center gap-3.5 border-t border-border px-4 text-left font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          aktywna && "bg-brand-peach/35",
        )}
      >
        <Ikona aria-hidden="true" className="h-[22px] w-[22px] shrink-0" />
        <span aria-hidden="true" className="flex-1 text-base font-bold">
          {etykieta}
        </span>
        {pokazLicznik && (
          <span
            aria-hidden="true"
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-status-amber-100 px-1.5 text-[11px] font-bold text-status-amber-800"
          >
            {licznik}
          </span>
        )}
        <ChevronRight aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
      </button>
    );
  }

  return (
    <button
      {...wspolne}
      className={cn(
        "flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-left font-sans text-sm transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        aktywna ? "bg-brand-black font-bold text-white" : "font-medium text-brand-black hover:bg-brand-peach/35",
      )}
    >
      <Ikona aria-hidden="true" className={cn("h-4 w-4 shrink-0", aktywna && "stroke-[2.5]")} />
      <span aria-hidden="true" className="min-w-0 flex-1 truncate">
        {etykieta}
      </span>
      {pokazLicznik && (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
            aktywna ? "bg-brand-peach text-brand-black" : "bg-status-amber-100 text-status-amber-800",
          )}
        >
          {licznik}
        </span>
      )}
    </button>
  );
}
