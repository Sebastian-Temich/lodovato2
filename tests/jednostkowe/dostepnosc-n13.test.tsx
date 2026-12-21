// Nazwy dostępne na ekranach z W-77 pkt 3 (issue #152, T50; W-77/K3). Bez zmiany wyglądu: etykiety
// przycisków z ikoną, powiązanie etykiet z polami (htmlFor), „Więcej” z aria-haspopup/aria-expanded,
// polskie „Zamknij” w Sheet, opis okna edycji zamówienia i poziom nagłówków smaków w Stanie magazynu.
// Pozycje backlogu: 35, 123, 148, 151, 157, 194 (i 34: pola Konfig. POS).
//
// Każdy ekran renderowany z atrapami hooków; poza zapytaniami o konkretną nazwę (getByRole/getByLabelText)
// sprawdzamy, że każdy przycisk i pole na ekranie ma niepustą nazwę dostępną (`wszystkieMajaNazwe`).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

const atrapy = vi.hoisted(() => ({
  toast: vi.fn(),
  /** Wiersze tabel zwracane przez atrapę `supabase.from(tabela)`. */
  tabele: {} as Record<string, unknown[]>,
  uzytkownicy: [] as unknown[],
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "eq", "in", "order", "update", "insert", "delete", "limit", "not", "is"]) {
      q[metoda] = () => q;
    }
    q.maybeSingle = async () => ({ data: null, error: null });
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) =>
      Promise.resolve({ data: atrapy.tabele[tabela] ?? [], error: null }).then(ok, blad);
    return q;
  }
  return {
    supabase: {
      from: zapytanie,
      auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) },
      functions: { invoke: async () => ({ data: { users: atrapy.uzytkownicy }, error: null }) },
    },
  };
});
vi.mock("@/hooks/use-toast", () => ({ toast: atrapy.toast, useToast: () => ({ toast: atrapy.toast }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: "pos_leader" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));

const mutacja = vi.hoisted(() => () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }));

vi.mock("@/hooks/useAdmin", () => ({
  useAddLocation: mutacja,
  useDeleteLocation: mutacja,
  useAdminFlavors: () => ({ data: [] }),
}));
vi.mock("@/hooks/useAdminLocationDetails", () => ({ useAdminLocationDetails: () => ({ data: {} }) }));
vi.mock("@/components/admin/AddLocationModal", () => ({ AddLocationModal: () => null }));
vi.mock("@/components/admin/EditLocationModal", () => ({ EditLocationModal: () => null }));
vi.mock("@/components/admin/AdminLocationDetailSheet", () => ({ AdminLocationDetailSheet: () => null }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/hooks/useB2B", () => ({
  useAdminAllocations: () => ({
    data: [
      {
        id: "a1",
        clientId: "k1",
        clientName: "Kawiarnia Testowa",
        flavorId: "f1",
        flavorName: "Śmietanka",
        maxQuantity: 10,
        period: "weekly",
      },
    ],
    isLoading: false,
  }),
  useAddAllocation: mutacja,
  useUpdateAllocation: mutacja,
  useDeleteAllocation: mutacja,
}));
vi.mock("@/hooks/useArchive", () => ({ useArchiveRecord: mutacja, useUnarchiveRecord: mutacja }));
vi.mock("@/hooks/useAdminB2BOrders", () => ({ useUpdateB2BOrderItems: mutacja }));
vi.mock("@/hooks/useFlavors", () => ({
  useFlavors: () => ({ data: [{ id: "f1", name: "Śmietanka", category: "Klasyczne" }] }),
}));
vi.mock("@/hooks/useDryStorage", () => ({
  useDryProducts: () => ({ data: [{ id: "d1", name: "Wafle", optimal_qty: 5 }] }),
}));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));

import { UsersList } from "@/components/admin/UsersList";
import { LocationsList } from "@/components/admin/LocationsList";
import { AllocationsPanel } from "@/components/admin/AllocationsPanel";
import { POSConfigPanel } from "@/components/admin/POSConfigPanel";
import { EditB2BOrderModal } from "@/components/admin/EditB2BOrderModal";
import { ArchiveActionMenu } from "@/components/common/ArchiveActionMenu";
import { KoszykPanel } from "@/components/b2b/KoszykPanel";
import { StanWedlugSmaku } from "@/components/warehouse/StanWedlugSmaku";
import { UkladDotykowy } from "@/components/uklad/UkladDotykowy";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { widokiPanelu } from "@/lib/widoki";
import type { AdminB2BOrder } from "@/hooks/useAdminB2BOrders";

const ROLE_Z_NAZWA = ["button", "combobox", "textbox", "spinbutton", "searchbox", "checkbox", "switch", "tab"] as const;

/** Każdy widoczny przycisk i pole w dokumencie (także w oknach w portalu) ma niepustą nazwę dostępną. */
function wszystkieMajaNazwe() {
  for (const rola of ROLE_Z_NAZWA) {
    for (const element of screen.queryAllByRole(rola)) {
      expect(element, `${rola}: ${element.outerHTML.slice(0, 160)}`).toHaveAccessibleName();
    }
  }
}

function zKlientem(ui: ReactNode) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={klient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Radix Tabs przełącza kartę na mousedown lewym przyciskiem. */
function otworzKarte(nazwa: string) {
  fireEvent.mouseDown(screen.getByRole("tab", { name: nazwa }), { button: 0 });
}

beforeEach(() => {
  atrapy.tabele = {};
  atrapy.uzytkownicy = [];
});

describe("W-77/K3: panel administratora (backlog 34, 35)", () => {
  test("Użytkownicy: kosz, reset hasła i lista ról mają nazwy z nazwą użytkownika", async () => {
    atrapy.uzytkownicy = [
      { userId: "u1", email: "anna@example.com", name: "Anna Testowa", role: "warehouse", createdAt: "2026-12-01" },
    ];
    zKlientem(<UsersList />);

    // Tabela (komputer) i karty (telefon) są w DOM obie; każda ma swoje przyciski.
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Usuń użytkownika: Anna Testowa" })).toHaveLength(2));
    expect(screen.getAllByRole("button", { name: /^Resetuj hasło: Anna Testowa$|^Resetuj$/ })).toHaveLength(2);
    expect(screen.getAllByRole("combobox", { name: "Rola: Anna Testowa" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Odśwież listę użytkowników" })).toBeInTheDocument();
    wszystkieMajaNazwe();
  });

  test("Lokalizacje: ołówek i kosz na karcie lokalizacji mają nazwy z nazwą lokalizacji", () => {
    zKlientem(
      <LocationsList
        locations={[{ id: "l1", name: "Punkt Rynek", address: "ul. Testowa 1", leader: "", currentStock: 0, type: "pos" }]}
        onSelectLocation={() => {}}
      />,
    );

    expect(screen.getByRole("button", { name: "Edytuj lokalizację: Punkt Rynek" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuń lokalizację: Punkt Rynek" })).toBeInTheDocument();
    wszystkieMajaNazwe();
  });

  test("Alokacje: przyciski wiersza i pola okien dodawania i edycji mają nazwy (listy wyboru z etykietami)", async () => {
    zKlientem(<AllocationsPanel />);

    expect(screen.getByRole("button", { name: "Edytuj alokację: Kawiarnia Testowa, Śmietanka" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuń alokację: Kawiarnia Testowa, Śmietanka" })).toBeInTheDocument();
    wszystkieMajaNazwe();

    fireEvent.click(screen.getByRole("button", { name: "Dodaj" }));
    const dodawanie = await screen.findByRole("dialog", { name: "Dodaj alokację" });
    expect(within(dodawanie).getByLabelText("Klient B2B")).toHaveAttribute("role", "combobox");
    expect(within(dodawanie).getByLabelText("Smak")).toHaveAttribute("role", "combobox");
    expect(within(dodawanie).getByLabelText("Okres")).toHaveAttribute("role", "combobox");
    expect(within(dodawanie).getByLabelText("Limit (kuwety)")).toHaveAttribute("type", "number");
    wszystkieMajaNazwe();
    fireEvent.keyDown(dodawanie, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Edytuj alokację: Kawiarnia Testowa, Śmietanka" }));
    const edycja = await screen.findByRole("dialog", { name: "Edytuj alokację" });
    expect(within(edycja).getByLabelText("Limit (kuwety)")).toHaveValue(10);
    expect(within(edycja).getByLabelText("Okres")).toHaveAttribute("role", "combobox");
    wszystkieMajaNazwe();
  });

  test("Menu archiwizacji: przycisk otwierający menu ma nazwę z rekordem", () => {
    zKlientem(<ArchiveActionMenu table="delivery_points" id="d1" isArchived={false} recordLabel="Dostawa" />);

    const menu = screen.getByRole("button", { name: "Akcje: Dostawa" });
    expect(menu).toHaveAttribute("aria-haspopup", "menu");
    wszystkieMajaNazwe();
  });

  test("Konfig. POS: lista punktów, pola pojemności i poziomów oraz lista i kosz klasyków mają nazwy", async () => {
    atrapy.tabele = {
      pos_locations: [
        {
          id: "p1",
          name: "Punkt Rynek",
          type: "pos",
          has_display_case: true,
          has_pos_freezer: true,
          display_capacity: 4,
          freezer_capacity: 6,
        },
      ],
      ice_classics: [{ id: "c1", flavor_id: "f1", classic_type: "cream" }],
    };
    zKlientem(<POSConfigPanel />);

    expect(await screen.findByRole("combobox", { name: "Punkt POS" })).toBeInTheDocument();
    expect(await screen.findByLabelText("Witryna (miejsca)")).toHaveValue(4);
    expect(screen.getByLabelText("Szafa (miejsca)")).toHaveValue(6);
    wszystkieMajaNazwe();

    otworzKarte("Klasyki");
    expect(await screen.findByRole("button", { name: "Usuń Śmietanka z klasyku Śmietanka" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Dodaj smak do klasyku Czekolada" })).toBeInTheDocument();
    wszystkieMajaNazwe();

    otworzKarte("Kategorie");
    expect(await screen.findByRole("spinbutton", { name: "Poziom optymalny: Klasyczne" })).toBeInTheDocument();
    wszystkieMajaNazwe();

    otworzKarte("Opt. klasyków");
    expect(await screen.findByRole("spinbutton", { name: "Poziom optymalny: Truskawka" })).toBeInTheDocument();
    wszystkieMajaNazwe();

    otworzKarte("Opt. suche");
    expect(await screen.findByRole("spinbutton", { name: "Poziom optymalny: Wafle" })).toBeInTheDocument();
    wszystkieMajaNazwe();
  });
});

describe("W-77/K3: okno edycji zamówienia B2B (backlog 123)", () => {
  const zamowienie: AdminB2BOrder = {
    id: "e1",
    order_number: "B2B/2026/0001",
    clientId: "k1",
    clientName: "Kawiarnia Testowa",
    clientEmail: "kawiarnia@example.com",
    deliveryDate: null,
    status: "submitted",
    notes: null,
    createdAt: "2026-12-01T10:00:00Z",
    archivedAt: null,
    archiveReason: null,
    items: [{ flavorId: "f1", flavorName: "Śmietanka", quantity: 5, price: 40 }],
  };

  test("okno ma opis dla czytnika ekranu, a pole ilości ma nazwę ze smakiem", async () => {
    zKlientem(<EditB2BOrderModal order={zamowienie} />);

    fireEvent.click(screen.getByRole("button", { name: /Edytuj/ }));
    const okno = await screen.findByRole("dialog", { name: "Edycja zamówienia B2B" });
    expect(okno).toHaveAccessibleDescription("Zmień ilości pozycji i zapisz zmiany.");
    expect(within(okno).getByRole("spinbutton", { name: "Ilość: Śmietanka" })).toHaveValue(5);
    wszystkieMajaNazwe();
  });
});

describe("W-77/K3: Sheet i „Więcej” układu dotykowego (backlog 148, 151)", () => {
  test("przycisk zamknięcia Sheet ma polską nazwę „Zamknij”", () => {
    render(
      <Sheet open>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle>Arkusz</SheetTitle>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByRole("button", { name: "Zamknij" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  // Mechanizm „Więcej” przy domyślnym limicie 5; panel punktu od T74 (#255) podaje limit 8 i nie ma „Więcej”.
  test("„Więcej” ma aria-haspopup=dialog i aria-expanded zgodne z otwarciem listy", async () => {
    render(
      <MemoryRouter>
        <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}}>
          <p>Treść</p>
        </UkladDotykowy>
      </MemoryRouter>,
    );

    const wiecej = screen.getByRole("button", { name: "Więcej" });
    expect(wiecej).toHaveAttribute("aria-haspopup", "dialog");
    expect(wiecej).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(wiecej);
    const lista = await screen.findByRole("dialog", { name: "Więcej" });
    expect(within(lista).getByRole("button", { name: "Zamknij" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Więcej", hidden: true })).toHaveAttribute("aria-expanded", "true");
    wszystkieMajaNazwe();
  });
});

describe("W-77/K3: formularz koszyka B2B (backlog 194)", () => {
  test("etykieta „Data dostawy” nazywa przycisk kalendarza, a uwagi mają etykietę", () => {
    render(
      <KoszykPanel
        items={[{ flavorId: "f1", flavorName: "Śmietanka", quantity: 2, price: 40 }]}
        onRemoveItem={() => {}}
        onClearCart={() => {}}
        onSubmitOrder={async () => {}}
        deliveryDate={undefined}
        onDeliveryDateChange={() => {}}
        notes=""
        onNotesChange={() => {}}
      />,
    );

    expect(screen.getByRole("button", { name: "Data dostawy Wybierz datę" })).toBeInTheDocument();
    expect(screen.getByLabelText("Uwagi do zamówienia")).toHaveAttribute("placeholder", "Opcjonalne uwagi...");
    wszystkieMajaNazwe();
  });
});

describe("W-77/K3: kolejność nagłówków w Stanie magazynu (backlog 157)", () => {
  test("nazwy smaków są nagłówkami h4, komponent nie dodaje własnego h3 (tytuł karty daje InventoryList), a elementy interaktywne mają nazwy", () => {
    render(
      <StanWedlugSmaku
        stock={[
          {
            location_id: "m1",
            batch_id: "b1",
            batch_number: "P-1",
            batch_status: "active",
            flavor_id: "f1",
            flavor_name: "Śmietanka",
            flavor_color: "#fff",
            current_qty: 3,
            production_date: "2026-12-01",
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { level: 4, name: "Śmietanka" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    wszystkieMajaNazwe();
  });
});
