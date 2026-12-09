import type { ReactNode } from "react";

export interface NaglowekStronyProps {
  tytul: string;
  opis?: ReactNode;
  /** Przyciski albo znaczniki po prawej. */
  children?: ReactNode;
}

/** Brzoskwiniowy nagłówek widoku z kropkami (odpowiednik PageHero; wygląd dzisiejszych nagłówków paneli). */
export function NaglowekStrony({ tytul, opis, children }: NaglowekStronyProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-peach p-5 sm:p-6">
      <div aria-hidden="true" className="polka-dots absolute inset-0 opacity-30" />
      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-black uppercase tracking-tight text-brand-black sm:text-2xl">{tytul}</h1>
          {opis && <p className="mt-1 text-sm font-medium text-brand-black/70 sm:text-base">{opis}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}
