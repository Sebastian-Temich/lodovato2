// Wspólne menu archiwizacji (issue #147, T43; karta W-73, kryterium W-73/K5; ADR-034 pkt 2).
// ArchiveActionMenu renderowany jak w „Trasach” (DriverDeliveryRegistry: delivery_points, „Dostawa”) i
// „Porządkowaniu” (wariant cleanup) z prawdziwym useArchive i atrapą klienta Supabase. Menu Radix
// (DropdownMenu) podmienione na zwykłe przyciski: jsdom nie obsługuje pointer capture.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const toast = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/hooks/use-toast", () => ({ toast, useToast: () => ({ toast }) }));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => <div role="menu">{children}</div>,
  DropdownMenuItem: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" role="menuitem" onClick={onClick}>
      {children}
    </button>
  ),
}));

import {
  BRAK_FUNKCJI,
  atrapa,
  opakowanieZapytan,
  zapytaniaDo,
  type Wynik,
} from "../../../tests/jednostkowe/pomocnicze/atrapa-supabase";
import { ArchiveActionMenu } from "./ArchiveActionMenu";

const ID = "90000000-0000-4000-8000-0000000000bb";
const OPIS_BLEDU = "Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.";
const BRAK_ZMIANY = { code: "P0002", message: OPIS_BLEDU, details: null, hint: null };

function renderuj(props: { isArchived?: boolean; variant?: "archive" | "cleanup" } = {}) {
  const Opakowanie = opakowanieZapytan();
  return render(
    <Opakowanie>
      <ArchiveActionMenu
        table="delivery_points"
        id={ID}
        isArchived={props.isArchived ?? false}
        recordLabel="Dostawa"
        variant={props.variant}
      />
    </Opakowanie>,
  );
}

function rpcZwraca(wynik: Wynik) {
  atrapa.ustawOdpowiedziRpc(() => wynik);
}

function updateZwraca(wynik: Wynik) {
  atrapa.ustawOdpowiedzi((z) => (z.operacje.some((o) => o.metoda === "update") ? wynik : { data: null, error: null }));
}

/** Menu › „Archiwizuj” › powód › przycisk potwierdzenia w oknie. */
async function archiwizujPrzezMenu(przycisk = "Archiwizuj") {
  fireEvent.click(screen.getByRole("menuitem", { name: "Archiwizuj" }));
  const okno = await screen.findByRole("dialog");
  fireEvent.change(screen.getByLabelText("Powód archiwizacji"), { target: { value: "stara trasa" } });
  fireEvent.click(screen.getAllByRole("button", { name: przycisk }).find((b) => okno.contains(b))!);
  await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
  return okno;
}

beforeEach(() => {
  atrapa.wyczysc();
  toast.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("ArchiveActionMenu: toast po archiwizacji (W-73/K5, R4)", () => {
  test("W-73/K5: RPC z błędem P0002 (0 wierszy) → toast „Błąd archiwizacji” z tekstem karty, nie „Zarchiwizowano”", async () => {
    rpcZwraca({ data: null, error: BRAK_ZMIANY });
    renderuj();
    await archiwizujPrzezMenu();
    expect(toast).toHaveBeenCalledWith({ title: "Błąd archiwizacji", description: OPIS_BLEDU, variant: "destructive" });
    expect(toast).not.toHaveBeenCalledWith(expect.objectContaining({ title: "Zarchiwizowano" }));
    // Okno zostaje otwarte z wpisanym powodem.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("W-73/K5: stara baza (PGRST202) i UPDATE z .select() zwracający 0 wierszy → toast „Błąd archiwizacji”", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [], error: null });
    renderuj();
    await archiwizujPrzezMenu();
    expect(zapytaniaDo("delivery_points")).toHaveLength(1);
    expect(toast).toHaveBeenCalledWith({ title: "Błąd archiwizacji", description: OPIS_BLEDU, variant: "destructive" });
    expect(toast).not.toHaveBeenCalledWith(expect.objectContaining({ title: "Zarchiwizowano" }));
  });

  test("W-73/K5: wariant „Porządkowanie” przy 0 wierszach → „Błąd archiwizacji”, nie „Artefakt usunięty”", async () => {
    rpcZwraca({ data: null, error: BRAK_ZMIANY });
    renderuj({ variant: "cleanup" });
    await archiwizujPrzezMenu("Usuń artefakt");
    expect(toast).toHaveBeenCalledWith({ title: "Błąd archiwizacji", description: OPIS_BLEDU, variant: "destructive" });
  });

  test("RPC bez błędu → toast „Zarchiwizowano” z opisem karty i okno się zamyka", async () => {
    rpcZwraca({ data: { id: ID, zarchiwizowany: true }, error: null });
    renderuj();
    await archiwizujPrzezMenu();
    expect(toast).toHaveBeenCalledWith({ title: "Zarchiwizowano", description: "Dostawa został przeniesiony do archiwum." });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("stara baza (PGRST202) i UPDATE z .select() zwracający 1 wiersz → toast „Zarchiwizowano”", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [{ id: ID }], error: null });
    renderuj();
    await archiwizujPrzezMenu();
    expect(toast).toHaveBeenCalledWith({ title: "Zarchiwizowano", description: "Dostawa został przeniesiony do archiwum." });
  });
});

describe("ArchiveActionMenu: toast po przywróceniu (W-73 R4)", () => {
  test("RPC z błędem P0002 → toast „Błąd” z tekstem karty, nie „Przywrócono”", async () => {
    rpcZwraca({ data: null, error: BRAK_ZMIANY });
    renderuj({ isArchived: true });
    fireEvent.click(screen.getByRole("menuitem", { name: "Przywróć" }));
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast).toHaveBeenCalledWith({ title: "Błąd", description: OPIS_BLEDU, variant: "destructive" });
  });

  test("RPC bez błędu → toast „Przywrócono”", async () => {
    rpcZwraca({ data: { id: ID, zarchiwizowany: false }, error: null });
    renderuj({ isArchived: true });
    fireEvent.click(screen.getByRole("menuitem", { name: "Przywróć" }));
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast).toHaveBeenCalledWith({ title: "Przywrócono", description: "Dostawa powrócił do widoku operacyjnego." });
  });
});
