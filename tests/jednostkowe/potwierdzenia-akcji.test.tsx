// Potwierdzenia przed nieodwracalnymi akcjami i statusy dostaw po polsku (issue #181, pkt 1 i 3).
// Akcje a–e: okno „Czy na pewno?” pojawia się po kliknięciu, operacja nie jest wołana przed
// potwierdzeniem, „Anuluj” nic nie zmienia, potwierdzenie woła operację raz. Hooki danych są atrapami,
// bez sieci; Select z shadcn/ui jako natywny <select> (jsdom nie obsługuje wskaźnika Radix).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

const baza = vi.hoisted(() => ({
  toast: vi.fn(),
  invoke: vi.fn(),
  potwierdzDostawe: vi.fn(),
  zmienStatusB2B: vi.fn(),
  usunAlokacje: vi.fn(),
  odblokujPartie: vi.fn(),
  dostawy: [] as unknown[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const zapytanie = () => {
    const q: Record<string, unknown> = {};
    for (const m of ["select", "eq", "in", "order", "gt", "maybeSingle"]) q[m] = () => q;
    q.then = (r: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(r);
    return q;
  };
  return {
    supabase: {
      from: zapytanie,
      auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) },
      functions: { invoke: baza.invoke },
    },
  };
});
vi.mock("@/hooks/use-toast", () => ({ toast: baza.toast, useToast: () => ({ toast: baza.toast }) }));
vi.mock("sonner", () => ({ toast: Object.assign(baza.toast, { success: baza.toast, error: baza.toast }) }));
vi.mock("@/components/ui/select", () => {
  const SelectTrigger = (_: { "aria-label"?: string; children?: ReactNode }) => null;
  const Select = ({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange: (v: string) => void;
    children: ReactNode;
  }) => {
    const elementy = Children.toArray(children).filter(isValidElement) as ReactElement[];
    const wyzwalacz = elementy.find((e) => e.type === SelectTrigger);
    return (
      <select
        aria-label={(wyzwalacz?.props as { "aria-label"?: string } | undefined)?.["aria-label"]}
        value={value ?? ""}
        onChange={(e) => onValueChange(e.target.value)}
      >
        <option value="">—</option>
        {elementy.filter((e) => e !== wyzwalacz)}
      </select>
    );
  };
  return {
    Select,
    SelectTrigger,
    SelectValue: () => null,
    SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
    SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
  };
});

// a. Logistyka/Kierowca › Auto
vi.mock("@/components/driver/SignatureCanvas", () => ({ SignatureCanvas: () => null }));
vi.mock("@/hooks/useLogistics", () => ({
  useLogisticsTruckId: () => ({ data: "auto-1" }),
  useLogisticsTruckStock: () => ({ data: [], isLoading: false }),
  useLogisticsDeliveries: () => ({ data: baza.dostawy, isLoading: false }),
  useConfirmLogisticsDelivery: () => ({ mutateAsync: baza.potwierdzDostawe, isPending: false }),
}));
// b. Administrator › Zamówienia B2B
vi.mock("@/hooks/useAdminB2BOrders", () => ({
  useAdminB2BOrders: () => ({
    data: [
      {
        id: "b2b-1",
        order_number: "20261210_kawiarnia",
        clientId: "k-1",
        clientName: "Kawiarnia Testowa",
        clientEmail: "kawiarnia@example.com",
        deliveryDate: "2026-12-11",
        status: "submitted",
        notes: null,
        createdAt: "2026-12-10T08:00:00Z",
        archivedAt: null,
        archiveReason: null,
        items: [{ flavorId: "s-1", flavorName: "Śmietanka", quantity: 2, price: 10 }],
      },
    ],
    isLoading: false,
  }),
  useUpdateB2BOrderStatus: () => ({ mutateAsync: baza.zmienStatusB2B, mutate: baza.zmienStatusB2B, isPending: false }),
}));
vi.mock("@/components/admin/EditB2BOrderModal", () => ({ EditB2BOrderModal: () => null }));
vi.mock("@/components/common/ArchiveActionMenu", () => ({ ArchiveActionMenu: () => null }));
vi.mock("@/components/common/LifecycleFilter", () => ({ LifecycleFilter: () => null }));
// c. Administrator › Alokacje
vi.mock("@/hooks/useB2B", () => ({
  useAdminAllocations: () => ({
    data: [
      {
        id: "al-1",
        clientId: "k-1",
        clientName: "Kawiarnia Testowa",
        flavorId: "s-1",
        flavorName: "Śmietanka",
        maxQuantity: 10,
        period: "weekly",
      },
    ],
    isLoading: false,
  }),
  useAddAllocation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateAllocation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteAllocation: () => ({ mutateAsync: baza.usunAlokacje, isPending: false }),
}));
vi.mock("@/hooks/useAdmin", () => ({ useAdminFlavors: () => ({ data: [] }) }));
// d. Administrator › zablokowane partie
vi.mock("@/hooks/useBatchSafety", () => ({
  useBlockedBatches: () => ({
    data: [
      {
        id: "partia-1",
        batch_number: "P-0007",
        flavor_name: "Pistacja",
        flavor_color: "#00aa00",
        blocked_by_name: "Administrator",
        blocked_at: "2026-12-09T10:00:00Z",
      },
    ],
    isLoading: false,
  }),
  useUnblockBatch: () => ({ mutateAsync: baza.odblokujPartie, isPending: false }),
}));

import { LogisticsVehicle } from "@/components/logistics/LogisticsVehicle";
import { AdminB2BOrders } from "@/components/admin/AdminB2BOrders";
import { AllocationsPanel } from "@/components/admin/AllocationsPanel";
import { BlockedBatchesList } from "@/components/admin/BlockedBatchesList";
import { UsersList } from "@/components/admin/UsersList";

function renderuj(ui: ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>,
  );
}

const okno = () => screen.getByRole("alertdialog");

const DOSTAWA_OCZEKUJACA = {
  id: "punkt-1",
  name: "Punkt Rynek",
  address: "ul. Rynek 1",
  status: "pending",
  delivery_date: "2026-12-10",
  location_id: "lok-1",
  delivered_at: null,
  items: [{ id: "poz-1", flavor_id: "s-1", flavor_name: "Śmietanka", quantity: 4, batch_id: "partia-1" }],
};

beforeEach(() => {
  baza.toast.mockReset();
  baza.potwierdzDostawe.mockReset().mockResolvedValue(undefined);
  baza.zmienStatusB2B.mockReset().mockResolvedValue(undefined);
  baza.usunAlokacje.mockReset().mockResolvedValue(undefined);
  baza.odblokujPartie.mockReset().mockResolvedValue(undefined);
  baza.invoke.mockReset().mockImplementation(async (_f: string, { body }: { body: { action: string } }) =>
    body.action === "list_users"
      ? {
          data: {
            users: [
              { userId: "u-1", email: "anna@example.com", name: "Anna Testowa", role: "warehouse", createdAt: "2026-12-01" },
            ],
          },
          error: null,
        }
      : { data: { success: true }, error: null },
  );
  baza.dostawy = [DOSTAWA_OCZEKUJACA];
});
afterEach(cleanup);

describe("a. Auto: „Nie dostarczono” (#181)", () => {
  function otworzDostawe() {
    renderuj(<LogisticsVehicle />);
    fireEvent.click(screen.getByRole("button", { name: /Punkt Rynek/ }));
  }

  test("kliknięcie pokazuje okno z opisem skutku, a dostawa nie jest zapisana przed potwierdzeniem", () => {
    otworzDostawe();
    fireEvent.click(screen.getByRole("button", { name: "Nie dostarczono" }));

    expect(within(okno()).getByRole("heading", { name: "Oznaczyć dostawę jako niedostarczoną?" })).toBeInTheDocument();
    expect(okno()).toHaveTextContent("Towar zostanie na aucie.");
    expect(baza.potwierdzDostawe).not.toHaveBeenCalled();
  });

  test("„Anuluj” zamyka okno bez zapisu", () => {
    otworzDostawe();
    fireEvent.click(screen.getByRole("button", { name: "Nie dostarczono" }));
    fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(baza.potwierdzDostawe).not.toHaveBeenCalled();
  });

  test("potwierdzenie zapisuje dostawę jako failed raz", async () => {
    otworzDostawe();
    fireEvent.click(screen.getByRole("button", { name: "Nie dostarczono" }));
    await act(async () => {
      fireEvent.click(within(okno()).getByRole("button", { name: "Nie dostarczono" }));
    });

    expect(baza.potwierdzDostawe).toHaveBeenCalledTimes(1);
    expect(baza.potwierdzDostawe.mock.calls[0][0]).toMatchObject({ pointId: "punkt-1", status: "failed" });
  });
});

describe("b. Zamówienia B2B administratora: „Anuluj” (#181)", () => {
  test("kliknięcie pokazuje okno, a status nie zmienia się przed potwierdzeniem", () => {
    renderuj(<AdminB2BOrders />);
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));

    expect(within(okno()).getByRole("heading", { name: "Anulować zamówienie?" })).toBeInTheDocument();
    expect(okno()).toHaveTextContent("20261210_kawiarnia");
    expect(okno()).toHaveTextContent("Kawiarnia Testowa");
    expect(baza.zmienStatusB2B).not.toHaveBeenCalled();
  });

  test("„Anuluj” w oknie nic nie zmienia", () => {
    renderuj(<AdminB2BOrders />);
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(baza.zmienStatusB2B).not.toHaveBeenCalled();
  });

  test("potwierdzenie anuluje zamówienie raz", async () => {
    renderuj(<AdminB2BOrders />);
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    await act(async () => {
      fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj zamówienie" }));
    });

    expect(baza.zmienStatusB2B).toHaveBeenCalledTimes(1);
    expect(baza.zmienStatusB2B.mock.calls[0][0]).toEqual({ orderId: "b2b-1", status: "cancelled" });
  });
});

describe("c. Alokacje: usunięcie (#181)", () => {
  const kosz = () => screen.getByRole("button", { name: "Usuń alokację: Kawiarnia Testowa, Śmietanka" });

  test("kliknięcie kosza pokazuje okno, a alokacja nie jest usunięta przed potwierdzeniem", () => {
    renderuj(<AllocationsPanel />);
    fireEvent.click(kosz());

    expect(within(okno()).getByRole("heading", { name: "Usunąć alokację?" })).toBeInTheDocument();
    expect(okno()).toHaveTextContent("Śmietanka");
    expect(okno()).toHaveTextContent("Kawiarnia Testowa");
    expect(baza.usunAlokacje).not.toHaveBeenCalled();
  });

  test("„Anuluj” nic nie usuwa", () => {
    renderuj(<AllocationsPanel />);
    fireEvent.click(kosz());
    fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(baza.usunAlokacje).not.toHaveBeenCalled();
  });

  test("potwierdzenie usuwa alokację raz", async () => {
    renderuj(<AllocationsPanel />);
    fireEvent.click(kosz());
    await act(async () => {
      fireEvent.click(within(okno()).getByRole("button", { name: "Usuń" }));
    });

    expect(baza.usunAlokacje).toHaveBeenCalledTimes(1);
    expect(baza.usunAlokacje).toHaveBeenCalledWith("al-1");
  });
});

describe("d. Zablokowane partie: „Odblokuj” (#181)", () => {
  test("kliknięcie pokazuje okno, a partia nie jest odblokowana przed potwierdzeniem", () => {
    renderuj(<BlockedBatchesList />);
    fireEvent.click(screen.getByRole("button", { name: "Odblokuj" }));

    expect(within(okno()).getByRole("heading", { name: "Odblokować partię?" })).toBeInTheDocument();
    expect(okno()).toHaveTextContent("#P-0007");
    expect(baza.odblokujPartie).not.toHaveBeenCalled();
  });

  test("„Anuluj” nic nie zmienia", () => {
    renderuj(<BlockedBatchesList />);
    fireEvent.click(screen.getByRole("button", { name: "Odblokuj" }));
    fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(baza.odblokujPartie).not.toHaveBeenCalled();
  });

  test("potwierdzenie odblokowuje partię raz", async () => {
    renderuj(<BlockedBatchesList />);
    fireEvent.click(screen.getByRole("button", { name: "Odblokuj" }));
    await act(async () => {
      fireEvent.click(within(okno()).getByRole("button", { name: "Odblokuj" }));
    });

    expect(baza.odblokujPartie).toHaveBeenCalledTimes(1);
    expect(baza.odblokujPartie).toHaveBeenCalledWith("partia-1");
  });
});

describe("e. Użytkownicy: zmiana roli (#181)", () => {
  const wywolaniaZmianyRoli = () =>
    baza.invoke.mock.calls.filter(([, { body }]) => (body as { action: string }).action === "update_role");

  async function wybierzRole(rola: string) {
    renderuj(<UsersList />);
    const [lista] = await screen.findAllByRole("combobox", { name: "Rola: Anna Testowa" });
    fireEvent.change(lista, { target: { value: rola } });
  }

  test("wybór nowej roli pokazuje okno z obecną i nową rolą, bez zapisu przed potwierdzeniem", async () => {
    await wybierzRole("driver");

    expect(within(okno()).getByRole("heading", { name: "Zmienić rolę użytkownika?" })).toBeInTheDocument();
    expect(okno()).toHaveTextContent("Anna Testowa");
    expect(okno()).toHaveTextContent("MAGAZYN");
    expect(okno()).toHaveTextContent("KIEROWCA");
    expect(wywolaniaZmianyRoli()).toHaveLength(0);
  });

  test("„Anuluj” nie zmienia roli, a lista pokazuje dotychczasową rolę", async () => {
    await wybierzRole("driver");
    fireEvent.click(within(okno()).getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(wywolaniaZmianyRoli()).toHaveLength(0);
    expect(screen.getAllByRole("combobox", { name: "Rola: Anna Testowa" })[0]).toHaveValue("warehouse");
  });

  test("potwierdzenie zmienia rolę raz", async () => {
    await wybierzRole("driver");
    await act(async () => {
      fireEvent.click(within(okno()).getByRole("button", { name: "Zmień rolę" }));
    });

    expect(wywolaniaZmianyRoli()).toHaveLength(1);
    expect(wywolaniaZmianyRoli()[0][1]).toEqual({ body: { action: "update_role", userId: "u-1", newRole: "driver" } });
  });
});

describe("Auto: statusy zakończonych dostaw po polsku (#181, pkt 3)", () => {
  test("delivered, partial i failed mają polskie nazwy", () => {
    baza.dostawy = [
      { ...DOSTAWA_OCZEKUJACA, id: "d-1", name: "Punkt A", status: "delivered" },
      { ...DOSTAWA_OCZEKUJACA, id: "d-2", name: "Punkt B", status: "partial" },
      { ...DOSTAWA_OCZEKUJACA, id: "d-3", name: "Punkt C", status: "failed" },
    ];
    renderuj(<LogisticsVehicle />);

    expect(screen.getByText("Punkt A").parentElement).toHaveTextContent("Dostarczono");
    expect(screen.getByText("Punkt B").parentElement).toHaveTextContent("Dostarczono częściowo");
    expect(screen.getByText("Punkt C").parentElement).toHaveTextContent("Nie dostarczono");
    for (const angielski of ["delivered", "partial", "failed"]) {
      expect(screen.queryByText(angielski)).not.toBeInTheDocument();
    }
  });
});
