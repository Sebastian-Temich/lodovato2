import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface GranicaBledowProps {
  children: ReactNode;
  /** Zmiana klucza (np. wybór innego widoku) zdejmuje ekran awarii bez odmontowania układu. */
  kluczResetu?: string;
  /** Domyślnie przeładowanie strony. */
  onOdswiez?: () => void;
}

interface Stan {
  blad: boolean;
}

/** Wpis w konsoli: stały tekst i sam rodzaj błędu, bez treści (może mieć dane osobowe). */
const WPIS_KONSOLI = "[GranicaBledow] Błąd renderowania widoku";

/**
 * Granica błędów renderowania (issue #181, pkt 2): zamiast pustego ekranu pokazuje „Coś poszło nie
 * tak” z przyciskiem „Odśwież stronę”, bez danych technicznych na ekranie.
 */
export class GranicaBledow extends Component<GranicaBledowProps, Stan> {
  state: Stan = { blad: false };

  static getDerivedStateFromError(): Stan {
    return { blad: true };
  }

  componentDidCatch(error: unknown, _info: ErrorInfo) {
    console.error(WPIS_KONSOLI, error instanceof Error ? error.name : typeof error);
  }

  componentDidUpdate(poprzednie: GranicaBledowProps) {
    if (this.state.blad && poprzednie.kluczResetu !== this.props.kluczResetu) {
      this.setState({ blad: false });
    }
  }

  render() {
    if (!this.state.blad) return this.props.children;
    const odswiez = this.props.onOdswiez ?? (() => window.location.reload());
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <AlertTriangle aria-hidden="true" className="h-10 w-10 text-destructive" />
        <h2 className="text-lg font-black uppercase tracking-wider">Coś poszło nie tak</h2>
        <p className="text-sm text-muted-foreground">Odśwież stronę. Jeśli błąd się powtórzy, zgłoś go administratorowi.</p>
        <Button type="button" className="h-11" onClick={odswiez}>
          <RefreshCw aria-hidden="true" />
          Odśwież stronę
        </Button>
      </div>
    );
  }
}
