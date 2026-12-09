// Inwentaryzacja krok po kroku v2 (issue #121, T39; W-67/K4). Hooki danych to atrapy z danymi testowymi:
// test sprawdza przejście smak po smaku (DuzyLicznik, pola gramów), Podsumowanie i to, że zapis wysyła do
// useSubmitInventory te same pozycje co dzisiejszy formularz. Przejście w przeglądarce z zapisem w bazie:
// e2e/pos-b2b/F-21-inwentaryzacja.spec.ts (CI).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

const mutateAsync = vi.fn();
const toast = vi.fn();

const SMAKI = [
  { id: "f-smietanka", name: "Śmietanka", color: "#FEF3C7", category: "mleczne" },
  { id: "f-pistacja", name: "Pistacja", color: "#D1FAE5", category: "mleczne" },
  { id: "f-mango", name: "Mango", color: "#6EE7B7", category: "sorbety" },
];
const SUCHE = [
  { id: "d-wafle", name: "Wafle", optimal_qty: 10 },
  { id: "d-kubki", name: "Kubki", optimal_qty: 5 },
];

let ostatnia: {
  flavors: Record<string, { top: number; bottom: number; freezer: number }>;
  dry: Record<string, number>;
  emptyContainers: number;
  inventoryId: string | null;
};
let optimumKlasykow: { classic_type: string; optimal_qty: number }[];

vi.mock("@/hooks/useFlavors", () => ({ useFlavors: () => ({ data: SMAKI, isLoading: false }) }));
vi.mock("@/hooks/useDryStorage", () => ({ useDryProducts: () => ({ data: SUCHE, isLoading: false }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("@/hooks/usePOSInventory", () => ({
  useIceClassics: () => ({ data: [{ flavor_id: "f-smietanka", classic_type: "cream" }] }),
  usePOSIceOptimalLevels: () => ({ data: [] }),
  usePOSClassicOptimalLevels: () => ({ data: optimumKlasykow }),
  usePOSDryOptimalLevels: () => ({ data: [] }),
  useLastInventoryValues: () => ({ data: ostatnia, isLoading: false }),
  useSubmitInventory: () => ({ mutateAsync, isPending: false }),
}));

// W-75 B9 (#146): sprawdzenie dzisiejszego zapotrzebowania przed zapisem; tu bez otwartego zapotrzebowania.
vi.mock("@/integrations/supabase/client", () => {
  const zapytanie = {
    select: () => zapytanie,
    eq: () => zapytanie,
    in: () => zapytanie,
    gte: () => zapytanie,
    lt: () => zapytanie,
    limit: () => Promise.resolve({ data: [], error: null }),
  };
  return { supabase: { from: () => zapytanie } };
});

import { InventoryForm } from "./InventoryForm";

function krok() {
  return document.querySelector("[data-krok]") as HTMLElement;
}

function dalej() {
  fireEvent.click(screen.getByRole("button", { name: /Dalej/ }));
}

beforeEach(() => {
  mutateAsync.mockReset();
  mutateAsync.mockResolvedValue({ inventoryId: "i", hasShortages: false, idempotent: false });
  toast.mockReset();
  ostatnia = {
    flavors: {
      "f-smietanka": { top: 1200, bottom: 800, freezer: 2 },
      "f-pistacja": { top: 0, bottom: 500, freezer: 1 },
    },
    dry: { "d-wafle": 4 },
    emptyContainers: 3,
    inventoryId: "poprzednia",
  };
  optimumKlasykow = [];
});

describe("W-67/K4: inwentaryzacja smak po smaku", () => {
  test("przechodzi smaki z ostatniej inwentaryzacji krok po kroku i zapisuje te same pozycje co dzisiejszy formularz", async () => {
    const onBack = vi.fn();
    render(<InventoryForm locationId="punkt-1" onBack={onBack} />);

    // Krok 1: Śmietanka, szafa +1 przez DuzyLicznik, witryna góra wpisana.
    expect(krok()).toHaveAttribute("data-krok", "f-smietanka");
    expect(within(krok()).getByText("Smak 1 z 2")).toBeInTheDocument();
    expect(within(krok()).getByRole("heading", { name: "Śmietanka" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zwiększ: Śmietanka — szafa (kuwety)" }));
    fireEvent.change(screen.getByLabelText("Witryna góra"), { target: { value: "1500" } });
    dalej();

    // Krok 2: Pistacja, szafa -1 → 0, witryna dół zostaje 500.
    expect(krok()).toHaveAttribute("data-krok", "f-pistacja");
    fireEvent.click(screen.getByRole("button", { name: "Zmniejsz: Pistacja — szafa (kuwety)" }));
    dalej();

    // Podsumowanie: puste kuwety +1, produkt suchy Kubki 5.
    expect(krok()).toHaveAttribute("data-krok", "podsumowanie");
    fireEvent.click(screen.getByRole("button", { name: "Zwiększ: Puste kuwety (szt)" }));
    fireEvent.change(screen.getByLabelText("Kubki"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: /Zapisz inwentaryzację/ }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    const zapis = mutateAsync.mock.calls[0][0];
    expect(zapis).toMatchObject({
      locationId: "punkt-1",
      iceItems: [
        { flavorId: "f-smietanka", displayTopGrams: 1500, displayBottomGrams: 800, freezerUnits: 3 },
        { flavorId: "f-pistacja", displayTopGrams: 0, displayBottomGrams: 500, freezerUnits: 0 },
      ],
      dryItems: [
        { dryProductId: "d-wafle", quantity: 4 },
        { dryProductId: "d-kubki", quantity: 5 },
      ],
      emptyContainers: 4,
      shortages: [{ shortage_type: "dry", reference_key: "d-wafle", optimal_qty: 10, current_qty: 4, shortage_qty: 6 }],
    });
    expect(typeof zapis.clientRequestId).toBe("string");
    await waitFor(() => expect(onBack).toHaveBeenCalled());
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Inwentaryzacja zapisana!" }));
  });

  test("bez poprzedniej inwentaryzacji od razu Podsumowanie z podpowiedzią, „Wstecz” wyłączone", () => {
    ostatnia = { flavors: {}, dry: {}, emptyContainers: 0, inventoryId: null };
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);

    // Bez poprzedniej inwentaryzacji od razu Podsumowanie z podpowiedzią.
    expect(krok()).toHaveAttribute("data-krok", "podsumowanie");
    expect(screen.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Wstecz/ })).toBeDisabled();
  });

  test("pusta inwentaryzacja: „Pusta inwentaryzacja” i brak zapisu (F-21/K4)", () => {
    ostatnia = { flavors: {}, dry: { "d-wafle": 3 }, emptyContainers: 0, inventoryId: "poprzednia" };
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: /Zapisz inwentaryzację/ }));

    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Pusta inwentaryzacja" }));
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  test("usunięcie jedynego smaku prowadzi do Podsumowania z podpowiedzią (B-501)", () => {
    ostatnia = { flavors: { "f-smietanka": { top: 0, bottom: 0, freezer: 2 } }, dry: {}, emptyContainers: 0, inventoryId: "p" };
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Usuń Śmietanka" }));

    expect(krok()).toHaveAttribute("data-krok", "podsumowanie");
    expect(screen.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeInTheDocument();
  });

  test("pusty smak: „Pozycja pusta”, brak zapisu i powrót do kroku tego smaku", () => {
    ostatnia = {
      flavors: { "f-smietanka": { top: 0, bottom: 0, freezer: 1 }, "f-pistacja": { top: 0, bottom: 0, freezer: 1 } },
      dry: {},
      emptyContainers: 0,
      inventoryId: "p",
    };
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    dalej();
    fireEvent.click(screen.getByRole("button", { name: "Zmniejsz: Pistacja — szafa (kuwety)" }));
    dalej();

    fireEvent.click(screen.getByRole("button", { name: /Zapisz inwentaryzację/ }));

    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Pozycja pusta" }));
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(krok()).toHaveAttribute("data-krok", "f-pistacja");
  });

  test("podgląd braków klasyka w Podsumowaniu jak dziś: „Śmietanka: brak 3 (stan: 1/4)”", () => {
    optimumKlasykow = [{ classic_type: "cream", optimal_qty: 4 }];
    ostatnia = { flavors: { "f-smietanka": { top: 0, bottom: 0, freezer: 1 } }, dry: {}, emptyContainers: 0, inventoryId: "p" };
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    dalej();

    expect(screen.getByText("Klasyki")).toBeInTheDocument();
    expect(screen.getByText("Śmietanka: brak 3 (stan: 1/4)")).toBeInTheDocument();
  });

  test("pola gramów przyjmują tylko cyfry, najwyżej 5", () => {
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    const gora = screen.getByLabelText("Witryna góra") as HTMLInputElement;

    fireEvent.change(gora, { target: { value: "12a3456789" } });

    expect(gora.value).toBe("12345");
  });
});
