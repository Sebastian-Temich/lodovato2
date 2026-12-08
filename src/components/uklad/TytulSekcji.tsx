import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface TytulSekcjiProps {
  ikona?: LucideIcon;
  children: ReactNode;
  /** Treść po prawej (np. przycisk albo licznik). */
  prawa?: ReactNode;
}

/** Tytuł sekcji karty (odpowiednik SectionTitle z ShellV2.jsx). */
export function TytulSekcji({ ikona: Ikona, children, prawa }: TytulSekcjiProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-base font-black uppercase">
        {Ikona && <Ikona aria-hidden="true" className="h-[18px] w-[18px]" />}
        {children}
      </h3>
      {prawa}
    </div>
  );
}
