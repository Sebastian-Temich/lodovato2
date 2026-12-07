// Pole „Ilość (szt.)” w formularzu „Wydanie Towaru” (issue #92, T24, N10; W-49/K3, O-4).
// Błąd: B-401 (formularz nie miał pola ilości i wydawał zawsze cały stan partii).
//
// Formularz renderowany z atrapami hooków danych (useInventory, useDrivers, useFlavors) i natywnym
// <select> zamiast Radix Select (jsdom nie obsługuje pointer capture). Mutacja wydania to vi.fn():
// test sprawdza, z jaką ilością jest wołana albo że nie jest wołana wcale.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const mutateAsync = vi.fn();

const PARTIA = {
  location_id: "4e26573c-b007-4136-aea4-c2ba110dcda2",
  batch_id: "ba000000-0000-4000-8000-000000000401",
  flavor_id: "f0000000-0000-4000-8000-000000000401",
  flavor_name: "Smak testowy",
  flavor_color: "#FEF3C7",
  production_date: "",
  batch_number: "P-401",
  batch_status: "active",
  current_qty: 10,
};

const stan = { partie: [PARTIA] };

vi.mock("@/hooks/useInventory", () => ({
  MROZNIA_ID: "4e26573c-b007-4136-aea4-c2ba110dcda2",
  useWarehouseStock: () => ({ data: stan.partie, isLoading: false }),
  useRecipients: () => ({
    data: [{ id: "a0000000-0000-4000-8000-000000000401", name: "Punkt testowy", type: "pos" }],
    isLoading: false,
  }),
  useTransferOut: () => ({ mutateAsync, isPending: false }),
}));

vi.mock("@/hooks/useDrivers", () => ({
  useDriversWithTrucks: () => ({
    data: [{ userId: "c0000000-0000-4000-8000-000000000401", name: "Kierowca testowy", truckId: "auto-401", truckName: "Auto" }],
    isLoading: false,
  }),
}));

vi.mock("@/hooks/useFlavors", () => ({
  useFlavors: () => ({ data: [{ id: PARTIA.flavor_id, name: "Smak testowy", color: "#FEF3C7" }] }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Natywny <select>: Select zbiera SelectItem jako <option>, SelectTrigger i SelectValue pomija.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value }: { value: string }) => <option value={value}>{value}</option>,
}));

import { TransferForm } from "@/components/warehouse/TransferForm";

const GODZINA_MS = 60 * 60 * 1000;

/** Kroki 1–4: odbiorca, smak, partia (pole ilości z całym stanem), kierowca. */
function wypelnijFormularz() {
  render(<TransferForm />);
  const [odbiorca, kierowca] = screen.getAllByRole("combobox");
  fireEvent.change(odbiorca, { target: { value: "a0000000-0000-4000-8000-000000000401" } });
  fireEvent.click(screen.getByRole("button", { name: /Smak testowy/ }));
  fireEvent.click(screen.getByRole("button", { name: /P-401/ }));
  fireEvent.change(kierowca, { target: { value: "c0000000-0000-4000-8000-000000000401" } });
  return screen.getByRole("spinbutton", { name: "Ilość (szt.)" });
}

function przyciskWydania() {
  return screen.getByRole("button", { name: /^Wydaj Towar/ });
}

describe("TransferForm: ilość wydania z partii (B-401, W-49/K3)", () => {
  beforeEach(() => {
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue({});
    stan.partie = [{ ...PARTIA, production_date: new Date(Date.now() - 72 * GODZINA_MS).toISOString() }];
  });

  test("B-401: po wyborze partii pole ilości ma cały stan partii, a przycisk „Wydaj Towar (10 szt.)”", () => {
    const pole = wypelnijFormularz();

    expect(pole).toHaveValue(10);
    expect(pole).toHaveAttribute("min", "1");
    expect(pole).toHaveAttribute("max", "10");
    expect(screen.getByText("Stan partii: 10 szt.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wydaj Towar (10 szt.)" })).toBeEnabled();
  });

  test.each([
    ["0", "0"],
    ["11", "11"],
    ["pusto", ""],
    ["4,5", "4,5"],
  ])("B-401: ilość %s daje komunikat „Podaj ilość od 1 do 10 szt.”, nieaktywny przycisk i brak wydania", (_opis, wartosc) => {
    const pole = wypelnijFormularz();

    fireEvent.change(pole, { target: { value: wartosc } });

    const komunikat = screen.getByText("Podaj ilość od 1 do 10 szt.");
    expect(komunikat).toBeVisible();
    expect(pole).toHaveAttribute("aria-invalid", "true");
    expect(pole.getAttribute("aria-describedby")).toContain(komunikat.id);
    expect(przyciskWydania()).toBeDisabled();
    fireEvent.click(przyciskWydania());
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  test("B-401: ilość 4 daje aktywny przycisk „Wydaj Towar (4 szt.)” i wydanie z ilością 4", async () => {
    const pole = wypelnijFormularz();

    fireEvent.change(pole, { target: { value: "4" } });

    expect(screen.queryByText("Podaj ilość od 1 do 10 szt.")).not.toBeInTheDocument();
    const przycisk = screen.getByRole("button", { name: "Wydaj Towar (4 szt.)" });
    expect(przycisk).toBeEnabled();
    fireEvent.click(przycisk);

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync.mock.calls[0][0]).toMatchObject({ batchId: PARTIA.batch_id, quantity: 4 });
  });

  test("B-401: świeża partia: „Tak, wydaj mimo to” wydaje wpisaną ilość 3", async () => {
    stan.partie = [{ ...PARTIA, production_date: new Date(Date.now() - 2 * GODZINA_MS).toISOString() }];
    const pole = wypelnijFormularz();

    fireEvent.change(pole, { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Wydaj Towar (3 szt.)" }));
    fireEvent.click(await screen.findByRole("button", { name: "Tak, wydaj mimo to" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync.mock.calls[0][0]).toMatchObject({ quantity: 3 });
  });

  test("B-401: zmiana partii ustawia ilość od nowa na cały stan nowej partii", () => {
    stan.partie = [
      { ...PARTIA, production_date: new Date(Date.now() - 96 * GODZINA_MS).toISOString() },
      {
        ...PARTIA,
        batch_id: "ba000000-0000-4000-8000-000000000402",
        batch_number: "P-402",
        current_qty: 7,
        production_date: new Date(Date.now() - 72 * GODZINA_MS).toISOString(),
      },
    ];
    const pole = wypelnijFormularz();
    fireEvent.change(pole, { target: { value: "2" } });

    fireEvent.click(screen.getByRole("button", { name: /P-402/ }));

    expect(screen.getByRole("spinbutton", { name: "Ilość (szt.)" })).toHaveValue(7);
    expect(screen.getByRole("button", { name: "Wydaj Towar (7 szt.)" })).toBeEnabled();
  });
});
