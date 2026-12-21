// W-89/K3 (issue #242, T69; ADR-041 pkt 7): listy ról bez dawnej roli prezesa.
// - „Nowy Użytkownik” (AddUserModal): 7 ról aplikacji do wyboru, bez „Prezes”/„PREZES”;
// - okno edycji lokalizacji (EditLocationModal): lista osób i podpowiedź o rolach bez „CEO” i „ceo”, dawne
//   konto prezesa (po migracji N17 z rolą admin) jest na liście jako „Admin”.
// Select z shadcn/ui zastąpiony natywnym <select> (jak w POSContainersSummary-Location-185.test.tsx).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const stan = vi.hoisted(() => ({
  /** Odpowiedź `functions.invoke('admin-users', { action: 'list_users' })`. */
  uzytkownicy: [] as unknown[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const q: Record<string, unknown> = {};
  for (const metoda of ["select", "eq"]) q[metoda] = () => q;
  q.maybeSingle = async () => ({ data: { leader_id: null }, error: null });
  return {
    supabase: {
      from: () => q,
      functions: { invoke: async () => ({ data: { users: stan.uzytkownicy }, error: null }) },
    },
  };
});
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
// Mapa okna lokalizacji (W-79) nie dotyczy list ról.
vi.mock("@/components/mapa/WyborMiejscaPunktu", () => ({ WyborMiejscaPunktu: () => null }));

import { AddUserModal } from "@/components/admin/AddUserModal";
import { EditLocationModal } from "@/components/admin/EditLocationModal";

const opcje = () => screen.getAllByRole("option").map((o) => o.textContent ?? "");
const BEZ_PREZESA = /prezes|ceo/i;

const ADMIN = { userId: "u-admin", name: "Seed Administrator", email: "admin@example.com", role: "admin" };
const DAWNY_PREZES = { userId: "u-dawny", name: "Seed Prezes", email: "drugi@example.com", role: "admin" };
const KIEROWNIK = { userId: "u-kierownik", name: "Kierownik Testowy", email: "kierownik@example.com", role: "pos_leader" };
const KIEROWCA = { userId: "u-kierowca", name: "Kierowca Testowy", email: "kierowca@example.com", role: "driver" };
const MAGAZYN = { userId: "u-magazyn", name: "Magazyn Testowy", email: "magazyn@example.com", role: "warehouse" };

beforeEach(() => {
  stan.uzytkownicy = [ADMIN, DAWNY_PREZES, KIEROWNIK, KIEROWCA, MAGAZYN];
});

describe("W-89/K3: „Nowy Użytkownik” bez roli Prezes", () => {
  test("lista ról to 7 ról aplikacji, bez „PREZES”", () => {
    render(<AddUserModal open onOpenChange={() => {}} onAdd={() => {}} />);

    expect(opcje().slice(1)).toEqual([
      "ADMINISTRATOR",
      "PRODUKCJA",
      "MAGAZYN",
      "KIEROWCA",
      "LOGISTYKA",
      "PUNKT SPRZEDAŻY",
      "KLIENT B2B",
    ]);
    expect(opcje().some((t) => BEZ_PREZESA.test(t))).toBe(false);
  });
});

describe("W-89/K3: okno edycji lokalizacji bez roli Prezes", () => {
  test.each([
    ["pos", [ADMIN, DAWNY_PREZES, KIEROWNIK]],
    ["truck", [ADMIN, DAWNY_PREZES, KIEROWCA]],
    ["warehouse", [ADMIN, DAWNY_PREZES, MAGAZYN]],
    [undefined, [ADMIN, DAWNY_PREZES, KIEROWNIK, KIEROWCA, MAGAZYN]],
  ] as const)("typ %s: osoby z pasującą rolą, dawny prezes jako „Admin”, bez „CEO”", async (typ, oczekiwane) => {
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Lokalizacja Testowa"
        locationType={typ}
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    await waitFor(() => expect(opcje().some((t) => t.includes(ADMIN.name))).toBe(true));
    const lista = opcje();
    for (const osoba of oczekiwane) expect(lista.some((t) => t.includes(osoba.name))).toBe(true);
    expect(lista.find((t) => t.includes(DAWNY_PREZES.email))).toBe(`${DAWNY_PREZES.name} · Admin (${DAWNY_PREZES.email})`);
    expect(lista.some((t) => /· (CEO|Prezes)/.test(t))).toBe(false);
  });

  test("brak pasujących osób: podpowiedź z listą ról bez „ceo”", async () => {
    stan.uzytkownicy = [KIEROWCA];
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

    expect(await screen.findByText("Brak użytkowników o pasujących rolach (pos_leader, admin).")).toBeInTheDocument();
  });
});
