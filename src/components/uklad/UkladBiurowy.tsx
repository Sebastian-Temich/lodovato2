import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { GranicaBledow } from "@/components/wspolne/GranicaBledow";
import type { Widok } from "@/lib/widoki";
import { cn } from "@/lib/utils";
import { ArkuszDolny } from "./ArkuszDolny";
import { MenuBoczne } from "./MenuBoczne";
import { PozycjaMenu } from "./PozycjaMenu";
import { POZYCJE_PASKA } from "./UkladDotykowy";
import { DO_TELEFONU, OD_BIURKA, useZapytanieMedialne } from "./useZapytanieMedialne";

export interface UkladBiurowyProps {
  widoki: Widok[];
  aktywny?: string;
  onWybierz: (klucz: string) => void;
  liczniki?: Partial<Record<string, number>>;
  /** Logistyka i kierowca: na telefonie (do 767 px) dolny pasek zamiast przycisku „Menu” (W-65 Z3). */
  pasekNaTelefonie?: boolean;
  /** Treść na całą szerokość okna (DashboardLayout `pelnaSzerokosc`); tylko Kompletacja, issue #250. */
  pelnaSzerokosc?: boolean;
  children: ReactNode;
}

/**
 * Układ paneli pracy przy biurku (Admin, Magazyn, Logistyka, Produkcja; ADR-032 pkt 6): nagłówek
 * DashboardLayout jak dziś, boczne menu z grupami od 1024 px, poniżej przycisk „Menu” z listą od dołu
 * (W-62 Z3), a w wariancie `pasekNaTelefonie` dolny pasek do 767 px (najwyżej 5 pozycji, reszta w
 * „Więcej”, ADR-037 pkt 3). Każdy klucz jest w nawigacji
 * najwyżej raz: renderuje się tylko nawigacja bieżącej szerokości. Treść panelu (`children`) jest we
 * wszystkich wariantach w tym samym miejscu drzewa, więc zmiana szerokości przełącza tylko nawigację i
 * nie odmontowuje treści (stan formularzy zostaje; review iteracji 1).
 */
export function UkladBiurowy({
  widoki,
  aktywny,
  onWybierz,
  liczniki,
  pasekNaTelefonie = false,
  pelnaSzerokosc = false,
  children,
}: UkladBiurowyProps) {
  const odBiurka = useZapytanieMedialne(OD_BIURKA);
  const telefon = useZapytanieMedialne(DO_TELEFONU);
  const [menuOtwarte, ustawMenuOtwarte] = useState(false);
  const [wiecejOtwarte, ustawWiecejOtwarte] = useState(false);
  const tryb = odBiurka ? "menu-boczne" : pasekNaTelefonie && telefon ? "pasek" : "przycisk-menu";
  // W-75 B6: arkusz „Menu” znika razem z trybem przycisku, więc jego stan otwarcia też; inaczej po
  // powrocie poniżej 1024 px arkusz otwierał się sam. To samo dla arkusza „Więcej” paska (T58).
  useEffect(() => {
    if (tryb !== "przycisk-menu") ustawMenuOtwarte(false);
    if (tryb !== "pasek") ustawWiecejOtwarte(false);
  }, [tryb]);
  const aktywnyWidok = widoki.find((w) => w.klucz === aktywny);
  // ADR-037 pkt 3: pasek najwyżej POZYCJE_PASKA pozycji; przy większej liczbie widoków cztery pierwsze
  // i „Więcej” z resztą (jak w UkladDotykowy).
  const sMiejscem = widoki.length <= POZYCJE_PASKA;
  const wPasku = sMiejscem ? widoki : widoki.slice(0, POZYCJE_PASKA - 1);
  const wWiecej = sMiejscem ? [] : widoki.slice(POZYCJE_PASKA - 1);

  let nawigacja: ReactNode;
  if (tryb === "menu-boczne") {
    nawigacja = (
      <MenuBoczne widoki={widoki} aktywny={aktywny} onWybierz={onWybierz} liczniki={liczniki} className="sticky top-4" />
    );
  } else if (tryb === "pasek") {
    nawigacja = (
      <nav
        aria-label="Menu panelu"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-border bg-white px-1 pb-4 pt-1"
      >
        {wPasku.map((w) => (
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
        {wWiecej.length > 0 && (
          <PozycjaMenu
            wariant="pasek"
            etykieta="Więcej"
            ikona={Menu}
            aktywna={wWiecej.some((w) => w.klucz === aktywny)}
            rozwiniete={wiecejOtwarte}
            onClick={() => ustawWiecejOtwarte(true)}
          />
        )}
      </nav>
    );
  } else {
    nawigacja = (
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
    );
  }

  return (
    <DashboardLayout pelnaSzerokosc={pelnaSzerokosc}>
      <div
        data-uklad="biurowy"
        className={
          tryb === "menu-boczne"
            ? "grid grid-cols-[232px_minmax(0,1fr)] items-start gap-6"
            : cn("flex min-w-0 flex-col gap-6", tryb === "pasek" && "pb-24")
        }
      >
        {/* Stała kolejność: [nawigacja, treść]; zmienia się tylko element nawigacji. */}
        <Fragment key="nawigacja">{nawigacja}</Fragment>
        <div key="tresc" className="flex min-w-0 flex-col gap-6">
          {/* #181: awaria widoku daje ekran „Coś poszło nie tak”, menu zostaje; inny widok zdejmuje ekran. */}
          <GranicaBledow kluczResetu={aktywny}>{children}</GranicaBledow>
        </div>
      </div>
      {tryb === "przycisk-menu" && (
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
      )}
      {tryb === "pasek" && wWiecej.length > 0 && (
        <ArkuszDolny otwarty={wiecejOtwarte} onZmianaOtwarcia={ustawWiecejOtwarte} tytul="Więcej">
          <div className="flex flex-col">
            {wWiecej.map((w) => (
              <PozycjaMenu
                key={w.klucz}
                wariant="lista"
                klucz={w.klucz}
                etykieta={w.etykieta}
                ikona={w.ikona}
                aktywna={w.klucz === aktywny}
                licznik={liczniki?.[w.klucz]}
                onClick={() => {
                  ustawWiecejOtwarte(false);
                  onWybierz(w.klucz);
                }}
              />
            ))}
          </div>
        </ArkuszDolny>
      )}
    </DashboardLayout>
  );
}
