import type { Widok } from "@/lib/widoki";
import { cn } from "@/lib/utils";
import { PozycjaMenu } from "./PozycjaMenu";

export interface MenuBoczneProps {
  /** Widoki panelu w kolejności rejestru (useWidokiRoli). */
  widoki: Widok[];
  /** Klucz aktywnego widoku. */
  aktywny?: string;
  onWybierz: (klucz: string) => void;
  /** Liczniki spraw według klucza widoku; 0 i brak licznika nie są pokazywane. */
  liczniki?: Partial<Record<string, number>>;
  className?: string;
}

/** Grupy w kolejności pierwszego wystąpienia w rejestrze. */
function grupuj(widoki: Widok[]): [string, Widok[]][] {
  const grupy: [string, Widok[]][] = [];
  for (const w of widoki) {
    const ostatnia = grupy[grupy.length - 1];
    if (ostatnia && ostatnia[0] === w.grupa) ostatnia[1].push(w);
    else grupy.push([w.grupa, [w]]);
  }
  return grupy;
}

/** Boczne menu z grupami (wzorzec SidebarShell z ShellV2.jsx; W-62/K2). */
export function MenuBoczne({ widoki, aktywny, onWybierz, liczniki, className }: MenuBoczneProps) {
  return (
    <nav aria-label="Menu panelu" className={cn("flex flex-col gap-5 rounded-xl border-2 border-border bg-white p-3", className)}>
      {grupuj(widoki).map(([grupa, pozycje]) => (
        <div key={grupa} className="flex flex-col gap-0.5">
          <h2 className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[.05em] text-muted-foreground">{grupa}</h2>
          {pozycje.map((w) => (
            <PozycjaMenu
              key={w.klucz}
              klucz={w.klucz}
              etykieta={w.etykieta}
              ikona={w.ikona}
              aktywna={w.klucz === aktywny}
              licznik={liczniki?.[w.klucz]}
              onClick={() => onWybierz(w.klucz)}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}
