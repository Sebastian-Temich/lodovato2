// Błędne dane na ekranach (issue #179, tryb S; T-175 „Drobne uwagi”). Każdy blok `describe` to jedna
// pozycja „było → ma być” z issue. Komponenty renderowane z prawdziwymi hookami danych i atrapą klienta
// Supabase (bez sieci). Zadanie „Braki” na Starcie punktu: src/components/pos/StartPunktu.test.tsx i
// PanelPunktu.test.tsx; numer partii w komunikacie po zapisie: src/components/production/PanelProdukcji.test.tsx.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const stan = vi.hoisted(() => ({
  /** Wynik zapytania `from(tabela)` (lista albo wiersz dla maybeSingle/single). */
  tabele: {} as Record<string, unknown>,
  /** Odpowiedź `functions.invoke('admin-users', { action: 'list_users' })`. */
  uzytkownicy: [] as unknown[],
  zapytania: [] as { tabela: string; operacje: [string, unknown[]][] }[],
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const z = { tabela, operacje: [] as [string, unknown[]][] };
    stan.zapytania.push(z);
    const wynik = () => ({ data: stan.tabele[tabela] ?? null, error: null });
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "in", "eq", "is", "gte", "lte", "order", "limit"]) {
      q[metoda] = (...args: unknown[]) => {
        z.operacje.push([metoda, args]);
        return q;
      };
    }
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
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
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

import { ProductionHistory } from "@/components/production/ProductionHistory";
import { AddUserModal } from "@/components/admin/AddUserModal";
import { EditLocationModal } from "@/components/admin/EditLocationModal";
import { B2BIncomingDeliveries } from "@/components/b2b/IncomingDeliveries";

function zZapytaniami(element: ReactNode) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={klient}>{element}</QueryClientProvider>);
}

beforeEach(() => {
  stan.tabele = {};
  stan.uzytkownicy = [];
  stan.zapytania.length = 0;
});

describe("#179 pkt 1: Produkcja › Historia partii, „Waga netto” w kg", () => {
  function ruch(id: string, wagaGramy: number | null) {
    return {
      id,
      created_at: "2026-12-10T08:00:00Z",
      created_by: null,
      quantity: 3,
      batch_type: "full",
      weight_net_total: wagaGramy,
      production_batches: { flavor_id: "s", batch_number: "20261210-pistacja-01", flavors: { name: "Pistacja", color: "#D1FAE5" } },
    };
  }

  test("partia 12000 g pokazuje „12,00 kg”, a nie „12000 kg”", async () => {
    stan.tabele.inventory_moves = [ruch("r1", 12000)];
    zZapytaniami(<ProductionHistory />);

    expect(await screen.findByText("12,00 kg")).toBeInTheDocument();
    expect(screen.queryByText("12000 kg")).toBeNull();
  });

  test("resztka 3456 g to „3,46 kg” (do 2 miejsc, przecinek dziesiętny); bez wagi „—”", async () => {
    stan.tabele.inventory_moves = [ruch("r1", 3456), ruch("r2", null)];
    zZapytaniami(<ProductionHistory />);

    expect(await screen.findByText("3,46 kg")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("#179 pkt 2: Administrator › Użytkownicy › „Nowy Użytkownik”, rola LOGISTYKA", () => {
  test("lista ról ma LOGISTYKA, a zapis konta z tą rolą przekazuje rolę logistics", () => {
    const onAdd = vi.fn();
    render(<AddUserModal open onOpenChange={() => {}} onAdd={onAdd} />);

    const rola = screen.getByRole("combobox", { name: "lista" });
    const logistyka = screen.getByRole("option", { name: "LOGISTYKA" }) as HTMLOptionElement;
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "logistyk@example.com" } });
    fireEvent.change(screen.getByLabelText("Imię i nazwisko"), { target: { value: "Logistyk Testowy" } });
    fireEvent.change(screen.getByLabelText("Hasło tymczasowe"), { target: { value: "haslo123" } });
    fireEvent.change(rola, { target: { value: logistyka.value } });
    fireEvent.click(screen.getByRole("button", { name: "Dodaj" }));

    expect(onAdd).toHaveBeenCalledWith("logistyk@example.com", "haslo123", "Logistyk Testowy", "logistics");
  });
});

describe("#179 pkt 3: Administrator › Lokalizacje › edycja, obecny lider", () => {
  const KIEROWNIK = { userId: "u-kierownik", name: "Kierownik Testowy", email: "kierownik@example.com", role: "pos_leader" };
  const INNY = { userId: "u-inny", name: "Inny Kierownik", email: "inny@example.com", role: "pos_leader" };

  test("lokalizacja z liderem: pole lidera pokazuje tego lidera, nie „— Brak —” (lista Lokalizacji nie podaje lidera)", async () => {
    stan.uzytkownicy = [INNY, KIEROWNIK];
    stan.tabele.pos_locations = { leader_id: KIEROWNIK.userId };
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

    const lider = await screen.findByRole("combobox", { name: "lista" });
    await waitFor(() => expect(lider).toHaveValue(KIEROWNIK.userId));
    expect(lider).toHaveDisplayValue(`${KIEROWNIK.name} · Lider POS (${KIEROWNIK.email})`);
    const zapytanieLokalizacji = stan.zapytania.find((z) => z.tabela === "pos_locations");
    expect(zapytanieLokalizacji?.operacje).toContainEqual(["eq", ["id", "lok-1"]]);
  });

  test("zapis bez zmiany zostawia obecnego lidera (nie zeruje go)", async () => {
    stan.uzytkownicy = [KIEROWNIK];
    stan.tabele.pos_locations = { leader_id: KIEROWNIK.userId };
    const onSave = vi.fn();
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Punkt Testowy"
        locationType="pos"
        currentLeaderId={null}
        onSave={onSave}
      />,
    );

    await waitFor(() => expect(screen.getByRole("combobox", { name: "lista" })).toHaveValue(KIEROWNIK.userId));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    expect(onSave).toHaveBeenCalledWith("lok-1", KIEROWNIK.userId);
  });

  test("lider o roli spoza listy typu (klient B2B punktu hurtowego) też jest pokazany", async () => {
    const KLIENT = { userId: "u-klient", name: "Klient Testowy", email: "klient@example.com", role: "b2b_client" };
    stan.uzytkownicy = [KIEROWNIK, KLIENT];
    stan.tabele.pos_locations = { leader_id: KLIENT.userId };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-2"
        locationName="Hurtownia Testowa"
        locationType="b2b_virtual"
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    const lider = await screen.findByRole("combobox", { name: "lista" });
    await waitFor(() => expect(lider).toHaveValue(KLIENT.userId));
    expect(lider).toHaveDisplayValue(`${KLIENT.name} · Klient B2B (${KLIENT.email})`);
  });

  test("lokalizacja bez lidera: „— Brak —”", async () => {
    stan.uzytkownicy = [KIEROWNIK];
    stan.tabele.pos_locations = { leader_id: null };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-3"
        locationName="Punkt Bez Lidera"
        locationType="pos"
        currentLeaderId={null}
        onSave={() => {}}
      />,
    );

    const lider = await screen.findByRole("combobox", { name: "lista" });
    expect(lider).toHaveValue("__none__");
    expect(lider).toHaveDisplayValue("— Brak —");
  });
});

describe("#179 pkt 4: Klient B2B › dostawy przychodzące, „Dostawa od:” to nadawca", () => {
  const KIEROWCA = "u-kierowca";

  function punktDostawy(id: string, kierowca: string | null) {
    return {
      id,
      // delivery_points.name to nazwa odbiorcy (punkt klienta), nie nadawcy.
      name: "Hurtownia Testowa",
      address: "ul. Testowa 1, 00-001 Testowo",
      delivered_at: "2026-12-10T09:00:00Z",
      driver_id: kierowca,
    };
  }

  test("dostawa z mroźni autem kierowcy: „Dostawa od:” pokazuje auto (nadawcę), nie lokalizację klienta", async () => {
    stan.tabele.delivery_points = [punktDostawy("d1", KIEROWCA)];
    stan.tabele.delivery_items = [{ delivery_point_id: "d1", quantity: 2, flavors: { name: "Pistacja" }, production_batches: null }];
    stan.tabele.pos_locations = [{ id: "auto-1", name: "Auto Testowe 1", leader_id: KIEROWCA }];
    zZapytaniami(<B2BIncomingDeliveries locationId="hurtownia" />);

    expect(await screen.findByText("Dostawa od: Auto Testowe 1")).toBeInTheDocument();
    expect(screen.queryByText("Dostawa od: Hurtownia Testowa")).toBeNull();
    const zapytanieAut = stan.zapytania.find((z) => z.tabela === "pos_locations");
    expect(zapytanieAut?.operacje).toContainEqual(["eq", ["type", "truck"]]);
    expect(zapytanieAut?.operacje).toContainEqual(["in", ["leader_id", [KIEROWCA]]]);
  });

  test("dostawa bez danych nadawcy (bez kierowcy albo auta): „Dostawa od: —”", async () => {
    stan.tabele.delivery_points = [punktDostawy("d1", null), punktDostawy("d2", "u-bez-auta")];
    stan.tabele.delivery_items = [];
    stan.tabele.pos_locations = [];
    zZapytaniami(<B2BIncomingDeliveries locationId="hurtownia" />);

    await waitFor(() => expect(screen.getAllByText("Dostawa od: —")).toHaveLength(2));
  });
});
