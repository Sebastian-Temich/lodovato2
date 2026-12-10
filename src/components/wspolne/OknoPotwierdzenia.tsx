import { useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export interface OknoPotwierdzeniaProps {
  otwarte: boolean;
  onZmianaOtwarcia: (otwarte: boolean) => void;
  /** Pytanie, np. „Usunąć alokację?”. */
  tytul: string;
  /** Skutek akcji dla użytkownika. */
  opis: ReactNode;
  /** Nazwa akcji na przycisku potwierdzenia. */
  etykietaPotwierdzenia: string;
  /** Operacja; okno czeka na jej koniec. Błąd obsługuje wołający (komunikat), okno tylko się zamyka. */
  onPotwierdz: () => unknown;
  /** Czerwony przycisk potwierdzenia (domyślnie tak: okno stoi przed nieodwracalną akcją). */
  niszczace?: boolean;
}

/**
 * Okno „Czy na pewno?” przed nieodwracalną akcją (issue #181): operacja wołana dopiero po potwierdzeniu
 * i najwyżej raz; w trakcie zapisu oba przyciski są zablokowane, a okna nie da się zamknąć.
 */
export function OknoPotwierdzenia({
  otwarte,
  onZmianaOtwarcia,
  tytul,
  opis,
  etykietaPotwierdzenia,
  onPotwierdz,
  niszczace = true,
}: OknoPotwierdzeniaProps) {
  const [trwa, ustawTrwa] = useState(false);
  // Ref, bo drugie kliknięcie może przyjść przed ponownym renderem z `trwa`.
  const trwaRef = useRef(false);

  const potwierdz = async () => {
    if (trwaRef.current) return;
    trwaRef.current = true;
    ustawTrwa(true);
    try {
      await onPotwierdz();
    } catch {
      // Komunikat błędu pokazuje wołający; tu tylko zamykamy okno.
    } finally {
      trwaRef.current = false;
      ustawTrwa(false);
      onZmianaOtwarcia(false);
    }
  };

  return (
    <AlertDialog
      open={otwarte}
      onOpenChange={(o) => {
        if (!trwaRef.current) onZmianaOtwarcia(o);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tytul}</AlertDialogTitle>
          <AlertDialogDescription>{opis}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={trwa}>Anuluj</AlertDialogCancel>
          <Button
            type="button"
            variant={niszczace ? "destructive" : "default"}
            disabled={trwa}
            aria-busy={trwa}
            onClick={() => void potwierdz()}
          >
            {trwa && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {etykietaPotwierdzenia}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
