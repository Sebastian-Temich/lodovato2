import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface ArkuszDolnyProps {
  otwarty: boolean;
  onZmianaOtwarcia: (otwarty: boolean) => void;
  tytul: string;
  /** Opis dla czytników ekranu; bez opisu okno nie ma aria-describedby. */
  opis?: string;
  children: ReactNode;
  className?: string;
}

/** Panel wysuwany od dołu (odpowiednik MSheet z MobileShell.jsx) na shadcn/ui Sheet. */
export function ArkuszDolny({ otwarty, onZmianaOtwarcia, tytul, opis, children, className }: ArkuszDolnyProps) {
  return (
    <Sheet open={otwarty} onOpenChange={onZmianaOtwarcia}>
      <SheetContent
        side="bottom"
        {...(opis ? {} : { "aria-describedby": undefined })}
        className={cn("max-h-[90vh] overflow-y-auto rounded-t-[20px] px-0 pb-7 pt-5", className)}
      >
        <div aria-hidden="true" className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-border" />
        <SheetHeader className="px-5 pb-3 text-left">
          <SheetTitle className="text-xl font-black uppercase tracking-tight">{tytul}</SheetTitle>
          {opis && <SheetDescription>{opis}</SheetDescription>}
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
