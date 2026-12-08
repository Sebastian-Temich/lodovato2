import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface DuzyLicznikProps {
  wartosc: number;
  onZmiana: (wartosc: number) => void;
  /** Nazwa liczonej rzeczy (np. smak); trafia do etykiet przycisków. */
  etykieta: string;
  min?: number;
  max?: number;
  jednostka?: string;
  wylaczony?: boolean;
}

/** Duże przyciski plus i minus (56 px, co najmniej 48 px; odpowiednik BigStepper z MobileShell.jsx). */
export function DuzyLicznik({ wartosc, onZmiana, etykieta, min = 0, max = 999, jednostka, wylaczony = false }: DuzyLicznikProps) {
  return (
    <div role="group" aria-label={etykieta} className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-14 w-14 shrink-0 rounded-[14px] border-2 border-input [&_svg]:size-6"
        aria-label={`Zmniejsz: ${etykieta}`}
        disabled={wylaczony || wartosc <= min}
        onClick={() => onZmiana(Math.max(min, wartosc - 1))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <output aria-live="polite" className="min-w-16 text-center text-[28px] font-black tabular-nums">
        {wartosc}
        {jednostka && <span className="ml-0.5 text-xs font-bold text-muted-foreground">{jednostka}</span>}
      </output>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-14 w-14 shrink-0 rounded-[14px] border-2 border-input [&_svg]:size-6"
        aria-label={`Zwiększ: ${etykieta}`}
        disabled={wylaczony || wartosc >= max}
        onClick={() => onZmiana(Math.min(max, wartosc + 1))}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
