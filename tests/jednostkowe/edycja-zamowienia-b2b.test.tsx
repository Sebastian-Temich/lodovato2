// Okno „Edycja zamówienia B2B” (issue #93, T23; W-54/K2, K3, O-5).
// Błąd: B-322 (EditB2BOrderModal trzymał w stanie te same obiekty pozycji co cache React Query i
// zmieniał je w miejscu: po zapisie lista nie odświeżała ilości, a porzucone zmiany zostawały).
//
// Okno renderowane z atrapą useUpdateB2BOrderItems (mutacja to vi.fn()) i toastów sonner.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mutateAsync = vi.fn();

vi.mock("@/hooks/useAdminB2BOrders", () => ({
  useUpdateB2BOrderItems: () => ({ mutateAsync, isPending: false }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { EditB2BOrderModal } from "@/components/admin/EditB2BOrderModal";
import type { AdminB2BOrder } from "@/hooks/useAdminB2BOrders";

function zamowienie(): AdminB2BOrder {
  return {
    id: "e0000000-0000-4000-8000-000000000322",
    order_number: null,
    clientId: "a0000000-0000-4000-8000-000000000322",
    clientName: "Klient testowy",
    clientEmail: "klient@example.com",
    deliveryDate: null,
    status: "submitted",
    notes: null,
    createdAt: "2026-12-01T10:00:00Z",
    archivedAt: null,
    archiveReason: null,
    items: [{ flavorId: "f0000000-0000-4000-8000-000000000322", flavorName: "Smak testowy", quantity: 5, price: 40 }],
  };
}

function otworz() {
  fireEvent.click(screen.getByRole("button", { name: /Edytuj/ }));
  return screen.getByRole("dialog", { name: "Edycja zamówienia B2B" });
}

function zamknijBezZapisu() {
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
}

describe("EditB2BOrderModal: kopia pozycji przy otwarciu (B-322, W-54)", () => {
  beforeEach(() => {
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue({});
  });

  test("B-322: zmiana na 2 i zamknięcie bez zapisu → po ponownym otwarciu 5 (W-54/K2)", async () => {
    const order = zamowienie();
    render(<EditB2BOrderModal order={order} />);

    otworz();
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
    expect(screen.getByRole("spinbutton")).toHaveValue(2);
    zamknijBezZapisu();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    otworz();
    expect(screen.getByRole("spinbutton")).toHaveValue(5);
    expect(mutateAsync).not.toHaveBeenCalled();
    // Lista zamówień czyta order.items: nadal 5.
    expect(order.items[0].quantity).toBe(5);
  });

  test("B-322: handleChange nie zmienia obiektów wejścia order.items (W-54/K3)", () => {
    const order = zamowienie();
    const pozycja = order.items[0];
    const tablica = order.items;
    render(<EditB2BOrderModal order={order} />);

    otworz();
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "3" } });

    expect(screen.getByRole("spinbutton")).toHaveValue(3);
    expect(order.items).toBe(tablica);
    expect(order.items[0]).toBe(pozycja);
    expect(pozycja).toEqual({ flavorId: "f0000000-0000-4000-8000-000000000322", flavorName: "Smak testowy", quantity: 5, price: 40 });
  });

  test("B-322: zapis wysyła zmienioną ilość 3, a obiekty order.items zostają z ilością 5", async () => {
    const order = zamowienie();
    render(<EditB2BOrderModal order={order} />);

    otworz();
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Zapisz Zmiany" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync.mock.calls[0][0]).toMatchObject({
      orderId: order.id,
      clientId: order.clientId,
      items: [{ flavorId: "f0000000-0000-4000-8000-000000000322", quantity: 3 }],
    });
    expect(mutateAsync.mock.calls[0][0].items[0]).not.toBe(order.items[0]);
    expect(order.items[0].quantity).toBe(5);
  });

  test("B-322: otwarcie po odświeżeniu danych pokazuje nową ilość z bazy", () => {
    const { rerender } = render(<EditB2BOrderModal order={zamowienie()} />);
    const poZapisie = zamowienie();
    poZapisie.items = [{ ...poZapisie.items[0], quantity: 3 }];
    rerender(<EditB2BOrderModal order={poZapisie} />);

    otworz();
    expect(screen.getByRole("spinbutton")).toHaveValue(3);
  });
});
