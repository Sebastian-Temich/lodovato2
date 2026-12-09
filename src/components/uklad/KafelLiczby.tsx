import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { TON_TEKSTU, type Ton } from "./ton";

export interface KafelLiczbyProps {
  etykieta: string;
  wartosc: number | string;
  jednostka?: string;
  ton?: Ton;
  ikona?: LucideIcon;
}

/** Kafel z liczbą (odpowiednik StatTile z ShellV2.jsx). */
export function KafelLiczby({ etykieta, wartosc, jednostka, ton, ikona: Ikona }: KafelLiczbyProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border-2 border-border bg-white p-4">
      <div className="flex items-center gap-1.5">
        {Ikona && <Ikona aria-hidden="true" className={cn("h-3.5 w-3.5", ton ? TON_TEKSTU[ton] : "text-muted-foreground")} />}
        <span className="text-[10px] font-bold uppercase tracking-[.05em] text-muted-foreground">{etykieta}</span>
      </div>
      <span className={cn("text-[28px] font-black tabular-nums", ton ? TON_TEKSTU[ton] : "text-brand-black")}>
        {wartosc}
        {jednostka && <span className="ml-1 text-xs font-bold text-muted-foreground">{jednostka}</span>}
      </span>
    </div>
  );
}
