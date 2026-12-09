import { Check, ListTodo, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TON_TEKSTU, TON_TLA, type Ton } from "./ton";

export interface Zadanie {
  id: string;
  ton?: Ton;
  ikona: LucideIcon;
  tytul: string;
  opis?: string;
  akcja?: string;
  onAkcja?: () => void;
}

export interface KartaZadaniaProps {
  tytul?: string;
  ikona?: LucideIcon;
  pozycje: Zadanie[];
  /** Przycisk z ptaszkiem przy pozycji („Oznacz jako załatwione”). */
  onZalatwione?: (id: string) => void;
  tekstPusty?: string;
}

/** Lista spraw na dziś (odpowiednik TaskCard z ShellV2.jsx). */
export function KartaZadania({
  tytul = "Do zrobienia dziś",
  ikona: Ikona = ListTodo,
  pozycje,
  onZalatwione,
  tekstPusty = "Wszystko zrobione. Nic nie czeka.",
}: KartaZadaniaProps) {
  return (
    <Card className="border-2 border-brand-black">
      <div className="flex items-center justify-between gap-3 px-6 pb-2 pt-5">
        <h3 className="flex items-center gap-2 text-lg font-black uppercase">
          <Ikona aria-hidden="true" className="h-5 w-5" />
          {tytul}
        </h3>
        <Badge className="bg-brand-black text-white">{pozycje.length}</Badge>
      </div>
      <div className="px-3 pb-3 pt-1">
        {pozycje.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{tekstPusty}</p>}
        {pozycje.map((z, i) => {
          const ton = z.ton ?? "peach";
          const IkonaZadania = z.ikona;
          return (
            <div key={z.id} className={cn("flex items-center gap-3 p-3", i > 0 && "border-t border-border")}>
              <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", TON_TLA[ton])}>
                <IkonaZadania aria-hidden="true" className={cn("h-5 w-5", TON_TEKSTU[ton])} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{z.tytul}</p>
                {z.opis && <p className="text-xs text-muted-foreground">{z.opis}</p>}
              </div>
              {z.akcja && (
                <Button type="button" size="sm" variant="outline" onClick={z.onAkcja}>
                  {z.akcja}
                </Button>
              )}
              {onZalatwione && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground"
                  aria-label="Oznacz jako załatwione"
                  title="Oznacz jako załatwione"
                  onClick={() => onZalatwione(z.id)}
                >
                  <Check aria-hidden="true" />
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
