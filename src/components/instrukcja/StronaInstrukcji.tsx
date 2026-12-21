import { useState } from "react";
import { BookOpenText } from "lucide-react";
import { NaglowekStrony } from "@/components/uklad";
import { useAuth } from "@/contexts/AuthContext";
import { naglowki, renderujMarkdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import { NAZWA_ROLI, ROLE_INSTRUKCJI, adresZrzutu, trescRoli } from "./tresc";

// Strona „Instrukcji” (W-82, ADR-037 pkt 4, 6; ADR-038 pkt 1, 3; issue #205, T58). Widok PANEL.instrukcja
// każdego panelu, ładowany leniwie przez WidokInstrukcji. Treść według roli zalogowanej, nie panelu.
// Przełącznik „Pokaż instrukcję roli” tylko dla administratora (R3; od N17 jedyna rola zarządcza, W-89/K6), wybór w stanie
// komponentu: bez adresu i pamięci przeglądarki, nowe wejście = własna rola (R5, Z2). Parametrów adresu
// strona nie czyta, więc adres wskazujący inną rolę niczego nie zmienia (W-82/K4). Wygląd wg Z1: karty
// i nagłówki v2, spis rozdziałów na górze, jedna kolumna.

/** Role z przełącznikiem „Pokaż instrukcję roli” (R3). */
const ROLE_Z_PRZELACZNIKIEM: readonly UserRole[] = ["admin"];

const KARTA = "rounded-xl border-2 border-border bg-white p-4 sm:p-6";

/** Spis rozdziałów i treść pliku roli albo stan „Pusty”. */
export function TrescInstrukcji({ tresc }: { tresc: string | undefined }) {
  if (!tresc) {
    return (
      <div className={KARTA}>
        <p className="font-bold">Instrukcja dla tej roli jest w przygotowaniu.</p>
      </div>
    );
  }
  const rozdzialy = naglowki(tresc, 2);
  return (
    <>
      {rozdzialy.length > 0 && (
        <nav aria-label="Spis rozdziałów" className={KARTA}>
          <h2 className="pb-2 text-base font-black uppercase">Spis rozdziałów</h2>
          <ol className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {rozdzialy.map((r) => (
              <li key={r.id}>
                <a
                  href={`#${r.id}`}
                  className="inline-flex min-h-6 items-center rounded font-semibold text-brand-black underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {r.tekst}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <article className={cn(KARTA, "flex min-w-0 flex-col gap-3 break-words")}>
        {renderujMarkdown(tresc, { adresObrazu: adresZrzutu, pominNaglowek1: true })}
      </article>
    </>
  );
}

export default function StronaInstrukcji() {
  const { user } = useAuth();
  const wlasna = user?.role;
  const [wybrana, ustawWybrana] = useState<UserRole | null>(null);
  if (!wlasna) return null;

  const zPrzelacznikiem = ROLE_Z_PRZELACZNIKIEM.includes(wlasna);
  const rola = zPrzelacznikiem && wybrana ? wybrana : wlasna;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <NaglowekStrony tytul={`Instrukcja: ${NAZWA_ROLI[rola]}`} opis="Jak korzystać z ekranów tej roli, krok po kroku." />
      {zPrzelacznikiem && (
        <div className={cn(KARTA, "flex flex-col gap-3")}>
          <p id="przelacznik-instrukcji" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
            <BookOpenText aria-hidden="true" className="h-4 w-4" />
            Pokaż instrukcję roli
          </p>
          {/* Wzorzec Tabs.jsx (design v2) jako przyciski przełączające; zawijane, więc mieści się na 375 px. */}
          <div role="group" aria-labelledby="przelacznik-instrukcji" className="flex flex-wrap gap-1.5 rounded-xl bg-muted p-1">
            {ROLE_INSTRUKCJI.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === rola}
                onClick={() => ustawWybrana(r)}
                className={cn(
                  "min-h-10 rounded-lg px-3 text-sm font-bold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  r === rola ? "bg-brand-black text-white" : "text-brand-black hover:bg-white",
                )}
              >
                {NAZWA_ROLI[r]}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* key: zmiana roli montuje treść od nowa (bez starej treści przy szybkim przełączaniu). */}
      <TrescInstrukcji key={rola} tresc={trescRoli(rola)} />
    </div>
  );
}
