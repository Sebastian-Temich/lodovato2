// W-68/K4 (issue #124, T40): karta zamówienia na liście „Zamówienia” z numerem (numerZamowienia, W-61)
// i paskiem etapów (złożone, przyjęte, spakowane, w trasie, dostarczone) widocznym bez rozwijania;
// etykieta statusu jak dziś (B2B_STATUS_LABELS). Dane testowe, bez bazy.
import { describe, expect, test } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { B2BOrder, B2BOrderStatus } from "@/types/admin";
import { B2BOrderList } from "./B2BOrderList";

function zamowienie(status: B2BOrderStatus, nadpisz: Partial<B2BOrder> = {}): B2BOrder {
  return {
    id: "0f1e2d3c-0000-4000-8000-00000000a3f1",
    order_number: "20261209_kawiarnia_testowa",
    items: [
      { flavorId: "s1", flavorName: "Śmietanka testowa", quantity: 5, price: 95 },
      { flavorId: "s2", flavorName: "Truskawka testowa", quantity: 3, price: 98 },
    ],
    status,
    deliveryDate: new Date(2026, 11, 10),
    createdAt: new Date(2026, 11, 9),
    ...nadpisz,
  };
}

function kartaZamowienia(numer: string): HTMLElement {
  return screen.getByText(numer, { exact: true }).closest("[data-zamowienie]") as HTMLElement;
}

function etapy(karta: HTMLElement) {
  const lista = within(karta).getByRole("list", { name: /^Etap \d z 5$/ });
  const kroki = [...lista.querySelectorAll("[data-etap]")];
  return {
    lista,
    kroki: kroki.map((k) => k.getAttribute("data-etap")),
    ukonczone: kroki.filter((k) => k.getAttribute("data-ukonczony") === "true").length,
  };
}

describe("W-68/K4: pasek etapów zamówienia", () => {
  test("zamówienie w statusie „w trasie” → 4 ukończone kroki z 5, etykieta „W dostawie” i numer zamówienia", () => {
    render(<B2BOrderList orders={[zamowienie("in_route")]} />);

    const karta = kartaZamowienia("20261209_kawiarnia_testowa");
    const { lista, kroki, ukonczone } = etapy(karta);
    expect(kroki).toEqual(["submitted", "accepted", "ready_for_dispatch", "in_route", "delivered"]);
    expect(ukonczone).toBe(4);
    expect(lista).toHaveAccessibleName("Etap 4 z 5");
    // Etykieta statusu jak dziś: B2B_STATUS_LABELS.in_route.
    expect(within(karta).getByText("W dostawie", { exact: true })).toBeInTheDocument();
  });

  test("pasek etapów widoczny bez rozwijania karty; pozycje dopiero po rozwinięciu (jak dziś)", () => {
    render(<B2BOrderList orders={[zamowienie("accepted")]} />);

    const karta = kartaZamowienia("20261209_kawiarnia_testowa");
    expect(etapy(karta).ukonczone).toBe(2);
    expect(within(karta).queryByText("Pozycje")).toBeNull();
    fireEvent.click(within(karta).getByText("20261209_kawiarnia_testowa", { exact: true }));
    expect(within(karta).getByText("Pozycje")).toBeInTheDocument();
  });

  test.each<[B2BOrderStatus, number]>([
    ["submitted", 1],
    ["ready_for_dispatch", 3],
  ])("status %s → %i ukończone kroki", (status, liczba) => {
    render(<B2BOrderList orders={[zamowienie(status)]} />);

    expect(etapy(kartaZamowienia("20261209_kawiarnia_testowa")).ukonczone).toBe(liczba);
  });

  test("dostarczone częściowo (historia) → 5 z 5 jak dzisiejsza oś czasu", () => {
    render(<B2BOrderList orders={[zamowienie("partial")]} />);
    fireEvent.click(screen.getByRole("button", { name: "Historia" }));

    expect(etapy(kartaZamowienia("20261209_kawiarnia_testowa")).ukonczone).toBe(5);
  });

  test("anulowane → bez paska etapów (jak dzisiejsza oś czasu)", () => {
    render(<B2BOrderList orders={[zamowienie("cancelled")]} />);
    fireEvent.click(screen.getByRole("button", { name: "Historia" }));

    const karta = kartaZamowienia("20261209_kawiarnia_testowa");
    expect(within(karta).queryByRole("list")).toBeNull();
    // Dzisiejsza plakietka ma wersję szeroką i wąską (jedno słowo), stąd dwa elementy.
    expect(within(karta).getAllByText("Anulowane", { exact: true }).length).toBeGreaterThan(0);
  });

  test("karta pokazuje dzień dostawy, liczbę kuwet i kwotę (5 × 95 + 3 × 98 = 769 zł)", () => {
    render(<B2BOrderList orders={[zamowienie("in_route")]} />);

    const karta = kartaZamowienia("20261209_kawiarnia_testowa");
    expect(within(karta).getByText("Dostawa: 10 gru 2026")).toBeInTheDocument();
    expect(within(karta).getByText("8 kuwet")).toBeInTheDocument();
    expect(within(karta).getByText("769 zł")).toBeInTheDocument();
  });

  test("stara baza bez numeru → dzisiejszy skrót #XXXX z końca id", () => {
    render(<B2BOrderList orders={[zamowienie("in_route", { order_number: null })]} />);

    expect(kartaZamowienia("#A3F1")).not.toBeNull();
  });
});
