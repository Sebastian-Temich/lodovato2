import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import type { Widok } from "@/lib/widoki";
import { ArkuszDolny } from "./ArkuszDolny";
import { MenuBoczne } from "./MenuBoczne";
import { PozycjaMenu } from "./PozycjaMenu";
import { DO_TELEFONU, OD_BIURKA, useZapytanieMedialne } from "./useZapytanieMedialne";

export interface UkladBiurowyProps {
  widoki: Widok[];
  aktywny?: string;
  onWybierz: (klucz: string) => void;
  liczniki?: Partial<Record<string, number>>;
  /** Logistyka i kierowca: na telefonie (do 767 px) dolny pasek zamiast przycisku „Menu” (W-65 Z3). */
  pasekNaTelefonie?: boolean;
  children: ReactNode;
}

/**
 * Układ paneli pracy przy biurku (Admin, Magazyn, Logistyka, Produkcja; ADR-032 pkt 6): nagłówek
 * DashboardLayout jak dziś, boczne menu z grupami od 1024 px, poniżej przycisk „Menu” z listą od dołu
 * (W-62 Z3), a w wariancie `pasekNaTelefonie` dolny pasek do 767 px. Każdy klucz jest w nawigacji
 * najwyżej raz: renderuje się tylko nawigacja bieżącej szerokości.
 */
export function UkladBiurowy({ widoki, aktywny, onWybierz, liczniki, pasekNaTelefonie = false, children }: UkladBiurowyProps) {
  const odBiurka = useZapytanieMedialne(OD_BIURKA);
  const telefon = useZapytanieMedialne(DO_TELEFONU);
  const [menuOtwarte, ustawMenuOtwarte] = useState(false);

  if (odBiurka) {
    return (
      <DashboardLayout>
        <div data-uklad="biurowy" className="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-6">
          <MenuBoczne
            widoki={widoki}
            aktywny={aktywny}
            onWybierz={onWybierz}
            liczniki={liczniki}
            className="sticky top-4"
          />
          <div className="flex min-w-0 flex-col gap-6">{children}</div>
        </div>
      </DashboardLayout>
    );
  }

  if (pasekNaTelefonie && telefon) {
    return (
      <DashboardLayout>
        <div data-uklad="biurowy" className="flex min-w-0 flex-col gap-6 pb-24">
          {children}
        </div>
        <nav
          aria-label="Menu panelu"
          className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-border bg-white px-1 pb-4 pt-1"
        >
          {widoki.map((w) => (
            <PozycjaMenu
              key={w.klucz}
              wariant="pasek"
              klucz={w.klucz}
              etykieta={w.etykieta}
              ikona={w.ikona}
              aktywna={w.klucz === aktywny}
              licznik={liczniki?.[w.klucz]}
              onClick={() => onWybierz(w.klucz)}
            />
          ))}
        </nav>
      </DashboardLayout>
    );
  }

  const aktywnyWidok = widoki.find((w) => w.klucz === aktywny);

  return (
    <DashboardLayout>
      <div data-uklad="biurowy" className="flex min-w-0 flex-col gap-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-11 border-2"
            aria-haspopup="dialog"
            aria-expanded={menuOtwarte}
            onClick={() => ustawMenuOtwarte(true)}
          >
            <Menu aria-hidden="true" />
            Menu
          </Button>
          {aktywnyWidok && (
            <span className="truncate text-sm font-bold uppercase tracking-wider text-muted-foreground">
              {aktywnyWidok.etykieta}
            </span>
          )}
        </div>
        {children}
      </div>
      <ArkuszDolny otwarty={menuOtwarte} onZmianaOtwarcia={ustawMenuOtwarte} tytul="Menu">
        <MenuBoczne
          widoki={widoki}
          aktywny={aktywny}
          liczniki={liczniki}
          className="mx-3 border-0 p-0"
          onWybierz={(klucz) => {
            ustawMenuOtwarte(false);
            onWybierz(klucz);
          }}
        />
      </ArkuszDolny>
    </DashboardLayout>
  );
}
