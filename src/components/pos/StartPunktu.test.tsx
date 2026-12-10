// Start punktu sprzedaży v2 (issue #121, T39; W-67/K2). Zadania dnia z danych, które panel już pobiera
// (ostatnia inwentaryzacja z useLatestShortages, dostawy z useIncomingDeliveries, niski stan z
// usePOSStock); komponent nie wykonuje zapytań. Dane testowe, bez seeda.
import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { StartPunktu } from "./StartPunktu";

// 2026-12-09 10:30 czasu polskiego (zima, UTC+1).
const TERAZ = new Date("2026-12-09T09:30:00Z");

function zadanie(nazwa: RegExp) {
  return screen.getByRole("button", { name: nazwa });
}

describe("W-67/K2: Start punktu z zadaniami dnia", () => {
  test("nierobiona inwentaryzacja i 1 dostawa w drodze → „Inwentaryzacja” do zrobienia i „Dostawy: 1 do potwierdzenia”", () => {
    render(
      <StartPunktu
        ostatniaInwentaryzacja="2026-12-08T07:12:00Z"
        dostawyDoPotwierdzenia={1}
        niskiStan={0}
        onPrzejdz={() => {}}
        teraz={TERAZ}
      />,
    );

    const inwentaryzacja = zadanie(/^Inwentaryzacja:/);
    expect(inwentaryzacja).toHaveAttribute("data-stan", "do-zrobienia");
    expect(inwentaryzacja).toHaveAccessibleName("Inwentaryzacja: Poranna — jeszcze nie zrobiona");

    const dostawy = zadanie(/^Dostawy:/);
    expect(dostawy).toHaveAccessibleName("Dostawy: 1 do potwierdzenia");
    expect(dostawy).toHaveAttribute("data-stan", "do-zrobienia");
  });

  test("punkt bez żadnej inwentaryzacji: „Inwentaryzacja” do zrobienia", () => {
    render(
      <StartPunktu ostatniaInwentaryzacja={null} dostawyDoPotwierdzenia={0} niskiStan={0} onPrzejdz={() => {}} teraz={TERAZ} />,
    );

    expect(zadanie(/^Inwentaryzacja:/)).toHaveAttribute("data-stan", "do-zrobienia");
  });

  test("dzisiejsza inwentaryzacja (czas polski) → zadanie zrobione z godziną", () => {
    render(
      <StartPunktu
        ostatniaInwentaryzacja="2026-12-09T08:12:00Z"
        dostawyDoPotwierdzenia={0}
        niskiStan={0}
        onPrzejdz={() => {}}
        teraz={TERAZ}
      />,
    );

    const inwentaryzacja = zadanie(/^Inwentaryzacja:/);
    expect(inwentaryzacja).toHaveAttribute("data-stan", "zrobione");
    expect(inwentaryzacja).toHaveAccessibleName("Inwentaryzacja: Zrobione o 09:12");
  });

  test("inwentaryzacja z wczoraj tuż przed północą czasu polskiego (dziś w UTC) nie jest dzisiejsza", () => {
    // 2026-12-08 23:30 w Polsce = 2026-12-08T22:30Z; „teraz” 2026-12-09 00:30 w Polsce.
    render(
      <StartPunktu
        ostatniaInwentaryzacja="2026-12-08T22:30:00Z"
        dostawyDoPotwierdzenia={0}
        niskiStan={0}
        onPrzejdz={() => {}}
        teraz={new Date("2026-12-08T23:30:00Z")}
      />,
    );

    expect(zadanie(/^Inwentaryzacja:/)).toHaveAttribute("data-stan", "do-zrobienia");
  });

  test("brak dostaw do potwierdzenia → „Dostawy: Wszystko przyjęte” jako zrobione (stan Pusty z karty)", () => {
    render(
      <StartPunktu ostatniaInwentaryzacja={null} dostawyDoPotwierdzenia={0} niskiStan={0} onPrzejdz={() => {}} teraz={TERAZ} />,
    );

    const dostawy = zadanie(/^Dostawy:/);
    expect(dostawy).toHaveAccessibleName("Dostawy: Wszystko przyjęte");
    expect(dostawy).toHaveAttribute("data-stan", "zrobione");
  });

  test.each([
    [0, "Braki: 0 smaków z niskim stanem"],
    [1, "Braki: 1 smak z niskim stanem"],
    [2, "Braki: 2 smaki z niskim stanem"],
    [5, "Braki: 5 smaków z niskim stanem"],
    [22, "Braki: 22 smaki z niskim stanem"],
  ])("niski stan %i → %s", (liczba, nazwa) => {
    render(
      <StartPunktu ostatniaInwentaryzacja={null} dostawyDoPotwierdzenia={0} niskiStan={liczba} onPrzejdz={() => {}} teraz={TERAZ} />,
    );

    expect(zadanie(/^Braki:/)).toHaveAccessibleName(nazwa);
  });

  // #179 pkt 5: „Braki” otwiera „Zgłoś brak” (pos.braki), nie „Stan” (pos.stan).
  test("zadania prowadzą do widoków: Inwentaryzacja, Dostawy, Zgłoś brak (Braki)", () => {
    const onPrzejdz = vi.fn();
    render(
      <StartPunktu ostatniaInwentaryzacja={null} dostawyDoPotwierdzenia={1} niskiStan={2} onPrzejdz={onPrzejdz} teraz={TERAZ} />,
    );

    fireEvent.click(zadanie(/^Inwentaryzacja:/));
    fireEvent.click(zadanie(/^Dostawy:/));
    fireEvent.click(zadanie(/^Braki:/));

    expect(onPrzejdz.mock.calls.map(([klucz]) => klucz)).toEqual(["pos.inwentaryzacja", "pos.dostawy", "pos.braki"]);
  });

  test("tylko trzy zadania z karty i treść „Stan punktu” z rodzica", () => {
    render(
      <StartPunktu ostatniaInwentaryzacja={null} dostawyDoPotwierdzenia={0} niskiStan={0} onPrzejdz={() => {}} teraz={TERAZ}>
        <p>atrapa: kuwety</p>
      </StartPunktu>,
    );

    expect(document.querySelectorAll("[data-zadanie]")).toHaveLength(3);
    expect(screen.getByText("Dziś do zrobienia")).toBeInTheDocument();
    expect(screen.getByText("atrapa: kuwety")).toBeInTheDocument();
  });
});
