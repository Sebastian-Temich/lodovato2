// Teksty po polsku (issue #180, tryb S): strona 404, kalendarz daty dostawy, odmiana liczby aktywnych zamówień.
import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));

import NotFound from "@/pages/NotFound";
import { KoszykPanel } from "@/components/b2b/KoszykPanel";
import { StartKlienta } from "@/components/b2b/StartKlienta";
import { AKTYWNE_ZAMOWIENIE, odmiana } from "@/lib/odmiana";
import type { B2BOrder } from "@/types/admin";

afterEach(() => {
  vi.useRealTimers();
});

describe("#180 pkt 1: strona nieznanego adresu", () => {
  test("nieznany adres pokazuje „Nie znaleziono strony” i link „Wróć na stronę główną” do /", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={["/nie-ma-takiej-strony"]}>
        <Routes>
          <Route path="/" element={<p>start</p>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "404" })).toBeInTheDocument();
    expect(screen.getByText("Nie znaleziono strony")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Wróć na stronę główną" })).toHaveAttribute("href", "/");
    expect(screen.queryByText(/Page not found|Return to Home/)).not.toBeInTheDocument();
  });
});

describe("#180 pkt 2: kalendarz daty dostawy w koszyku B2B", () => {
  test("po otwarciu kalendarza miesiąc i dni tygodnia są po polsku, tydzień zaczyna się od poniedziałku", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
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

    fireEvent.click(screen.getByRole("button", { name: "Data dostawy Wybierz datę" }));

    const siatka = screen.getByRole("grid", { name: "grudzień 2026" });
    const dni = within(siatka)
      .getAllByRole("columnheader")
      .map((th) => [th.getAttribute("aria-label"), th.textContent]);
    expect(dni).toEqual([
      // Skróty z locale pl date-fns (format „cccccc”).
      ["poniedziałek", "pon"],
      ["wtorek", "wto"],
      ["środa", "śro"],
      ["czwartek", "czw"],
      ["piątek", "pią"],
      ["sobota", "sob"],
      ["niedziela", "nie"],
    ]);
  });
});

const zamowienie = (i: number): B2BOrder => ({
  id: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`,
  items: [{ flavorId: "f1", flavorName: "Śmietanka", quantity: 1 }],
  status: "submitted",
  deliveryDate: new Date(2026, 11, 12),
  createdAt: new Date(2026, 11, 10),
});

describe("#180 pkt 3: odmiana liczby aktywnych zamówień na Starcie klienta", () => {
  test.each([
    [1, "1 aktywne zamówienie"],
    [2, "2 aktywne zamówienia"],
    [4, "4 aktywne zamówienia"],
    [5, "5 aktywnych zamówień"],
    [12, "12 aktywnych zamówień"],
    [14, "14 aktywnych zamówień"],
    [22, "22 aktywne zamówienia"],
  ])("odmiana(%i, AKTYWNE_ZAMOWIENIE) → %s", (n, tekst) => {
    expect(`${n} ${odmiana(n, AKTYWNE_ZAMOWIENIE)}`).toBe(tekst);
  });

  test.each([
    [1, "Masz 1 aktywne zamówienie"],
    [2, "Masz 2 aktywne zamówienia"],
    [5, "Masz 5 aktywnych zamówień"],
    [12, "Masz 12 aktywnych zamówień"],
  ])("Start klienta z %i aktywnymi zamówieniami pokazuje „%s”", (n, tekst) => {
    render(
      <StartKlienta
        orders={Array.from({ length: n }, (_, i) => zamowienie(i + 1))}
        isLoading={false}
        onZamow={() => {}}
        onZamowienia={() => {}}
      />,
    );

    expect(screen.getByText((_, el) => el?.tagName === "P" && el.textContent === tekst)).toBeInTheDocument();
  });
});
