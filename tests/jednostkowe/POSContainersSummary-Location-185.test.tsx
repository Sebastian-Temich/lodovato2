// Poprawki po teście lokalnym właściciela 2026-12-14 (issue #185, tryb S).
// b) Podsumowanie kuwet punktu bez pojemności: polski komunikat z nazwą z menu („Konfig. POS”).
// c) Wybór lidera przy dodawaniu i edycji lokalizacji: tylko konta z rolą (bez np. „Seed Bez Roli”).
// a) Mapa na żywo (pos_locations → admin-pos-locations): tests/jednostkowe/naZywo-konfig-pos.test.ts.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const stan = vi.hoisted(() => ({
  /** Wynik zapytania `from(tabela)` (lista albo wiersz dla maybeSingle). */
  tabele: {} as Record<string, unknown>,
  /** Odpowiedź `functions.invoke('admin-users', { action: 'list_users' })`. */
  uzytkownicy: [] as unknown[],
  /** Wynik `usePOSLocationSummary`. */
  podsumowanie: null as unknown,
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const wynik = () => ({ data: stan.tabele[tabela] ?? null, error: null });
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "in", "eq", "is", "order", "limit"]) q[metoda] = () => q;
    q.maybeSingle = async () => wynik();
    q.single = async () => wynik();
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wynik()).then(ok, blad);
    return q;
  }
  return {
    supabase: {
      from: zapytanie,
      functions: { invoke: async () => ({ data: { users: stan.uzytkownicy }, error: null }) },
    },
  };
});
vi.mock("@/hooks/usePOSSummary", () => ({
  usePOSLocationSummary: () => ({ data: stan.podsumowanie, isLoading: false }),
}));
// Natywny <select>: Select zbiera SelectItem jako <option>, SelectTrigger i SelectValue pomija.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value?: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="lista" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

import { POSContainersSummary } from "@/components/pos/POSContainersSummary";
import { AddLocationModal } from "@/components/admin/AddLocationModal";
import { EditLocationModal } from "@/components/admin/EditLocationModal";

const PODSUMOWANIE_BEZ_POJEMNOSCI = {
  full_units: 2,
  leftover_units: 1,
  empty_containers: 0,
  total_with_ice: 3,
  total_capacity: 0,
  occupied_capacity: 3,
  free_capacity: 0,
  over_capacity: false,
  inventory_id: null,
  display_capacity: 0,
  freezer_capacity: 0,
  display_occupied: 0,
  display_free: 0,
  freezer_occupied: 0,
  freezer_free: 0,
};

const KIEROWNIK = { userId: "u-kierownik", name: "Kierownik Testowy", email: "kierownik@example.com", role: "pos_leader" };
const KLIENT = { userId: "u-klient", name: "Klient Testowy", email: "klient@example.com", role: "b2b_client" };
const BEZ_ROLI = { userId: "u-bez-roli", name: "Konto Bez Roli", email: "bez-roli@example.com", role: null };

beforeEach(() => {
  stan.tabele = {};
  stan.uzytkownicy = [];
  stan.podsumowanie = null;
});

describe("#185 b: podsumowanie kuwet punktu bez ustawionej pojemności", () => {
  test("komunikat „Pojemność nieustawiona — skontaktuj się z administratorem (menu „Konfig. POS”).”, bez słowa „Capacity”", () => {
    stan.podsumowanie = PODSUMOWANIE_BEZ_POJEMNOSCI;
    const { container } = render(<POSContainersSummary locationId="lok-1" />);

    expect(
      screen.getByText("Pojemność nieustawiona — skontaktuj się z administratorem (menu „Konfig. POS”)."),
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Capacity/i);
    expect(container.textContent).not.toContain("Konfiguracja POS");
  });

  test("widok skrócony (logistyka) też bez słowa „Capacity”", () => {
    stan.podsumowanie = PODSUMOWANIE_BEZ_POJEMNOSCI;
    const { container } = render(<POSContainersSummary locationId="lok-1" compact />);

    expect(container.innerHTML).not.toMatch(/Capacity/i);
  });
});

describe("#185 c: wybór lidera pokazuje tylko konta z rolą", () => {
  const opcje = () => screen.getAllByRole("option").map((o) => o.textContent ?? "");

  test("edycja lokalizacji: konto bez roli nie jest na liście, konto z rolą jest", async () => {
    stan.uzytkownicy = [KIEROWNIK, BEZ_ROLI];
    stan.tabele.pos_locations = { leader_id: null };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Punkt Testowy"
        locationType="pos"
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    await waitFor(() => expect(opcje().some((t) => t.includes(KIEROWNIK.name))).toBe(true));
    expect(opcje().some((t) => t.includes(BEZ_ROLI.name))).toBe(false);
  });

  test("edycja lokalizacji, której liderem jest konto bez roli: tego konta nie ma na liście do wyboru", async () => {
    stan.uzytkownicy = [KIEROWNIK, BEZ_ROLI];
    stan.tabele.pos_locations = { leader_id: BEZ_ROLI.userId };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Punkt Testowy"
        locationType="pos"
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    await waitFor(() => expect(opcje().some((t) => t.includes(KIEROWNIK.name))).toBe(true));
    expect(opcje().some((t) => t.includes(BEZ_ROLI.name))).toBe(false);
  });

  test("edycja lokalizacji bez typu (wszystkie role): konto bez roli nie jest na liście", async () => {
    stan.uzytkownicy = [KIEROWNIK, BEZ_ROLI];
    stan.tabele.pos_locations = { leader_id: null };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Lokalizacja Testowa"
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    await waitFor(() => expect(opcje().some((t) => t.includes(KIEROWNIK.name))).toBe(true));
    expect(opcje().some((t) => t.includes(BEZ_ROLI.name))).toBe(false);
  });

  test("dodawanie lokalizacji (klient B2B jako lider): konto bez roli nie jest na liście, konto z rolą jest", async () => {
    stan.tabele.user_roles = [{ user_id: KLIENT.userId }];
    stan.tabele.profiles = [
      { user_id: KLIENT.userId, name: KLIENT.name, email: KLIENT.email },
      { user_id: BEZ_ROLI.userId, name: BEZ_ROLI.name, email: BEZ_ROLI.email },
    ];
    render(<AddLocationModal open onOpenChange={() => {}} onAdd={() => {}} />);

    const [typ] = screen.getAllByRole("combobox", { name: "lista" });
    fireEvent.change(typ, { target: { value: "b2b_virtual" } });

    await waitFor(() => expect(opcje().some((t) => t.includes(KLIENT.name))).toBe(true));
    expect(opcje().some((t) => t.includes(BEZ_ROLI.name))).toBe(false);
  });
});
