import { lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// Widok PANEL.instrukcja w dashboardach (ADR-037 pkt 6): strona i treści plików ról w osobnym, leniwym
// fragmencie (ADR-038 Konsekwencje). Błąd renderowania łapie granica błędów układu (#181).
const StronaInstrukcji = lazy(() => import("./StronaInstrukcji"));

/** Stan „W trakcie” z karty W-82: szkielet strony bez tekstu. */
function SzkieletInstrukcji() {
  return (
    <div data-testid="szkielet-instrukcji" aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export function WidokInstrukcji() {
  return (
    <Suspense fallback={<SzkieletInstrukcji />}>
      <StronaInstrukcji />
    </Suspense>
  );
}
