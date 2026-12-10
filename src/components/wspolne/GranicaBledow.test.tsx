// Granica błędów (issue #181, pkt 2): awaria komponentu daje ekran „Coś poszło nie tak” z „Odśwież
// stronę” zamiast pustego ekranu, bez danych technicznych na ekranie i bez treści błędu w naszym logu.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GranicaBledow } from "./GranicaBledow";

const TRESC_BLEDU = "Cannot read properties of undefined (reading 'email') jan.kowalski@example.com";

function Wybuch(): never {
  throw new Error(TRESC_BLEDU);
}

describe("GranicaBledow (#181)", () => {
  beforeEach(() => {
    // React i jsdom same logują przechwycony błąd; wyciszamy, żeby sprawdzić tylko nasz wpis.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("komponent rzucający błąd przy renderze daje ekran „Coś poszło nie tak” z przyciskiem „Odśwież stronę”", () => {
    render(
      <GranicaBledow>
        <Wybuch />
      </GranicaBledow>,
    );

    expect(screen.getByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Odśwież stronę" })).toBeInTheDocument();
  });

  test("ekran awarii nie pokazuje treści błędu ani stosu", () => {
    const { container } = render(
      <GranicaBledow>
        <Wybuch />
      </GranicaBledow>,
    );

    expect(container).not.toHaveTextContent("Cannot read");
    expect(container).not.toHaveTextContent("example.com");
    expect(container).not.toHaveTextContent("Wybuch");
  });

  test("wpis granicy w konsoli ma tylko rodzaj błędu, bez treści (bez danych osobowych)", () => {
    render(
      <GranicaBledow>
        <Wybuch />
      </GranicaBledow>,
    );

    const wpisy = vi.mocked(console.error).mock.calls.filter((args) => args[0] === "[GranicaBledow] Błąd renderowania widoku");
    expect(wpisy).toEqual([["[GranicaBledow] Błąd renderowania widoku", "Error"]]);
  });

  test("„Odśwież stronę” przeładowuje stronę", () => {
    const odswiez = vi.fn();
    render(
      <GranicaBledow onOdswiez={odswiez}>
        <Wybuch />
      </GranicaBledow>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Odśwież stronę" }));
    expect(odswiez).toHaveBeenCalledTimes(1);
  });

  test("zmiana klucza resetu (inny widok) zdejmuje ekran awarii", () => {
    const { rerender } = render(
      <GranicaBledow kluczResetu="a">
        <Wybuch />
      </GranicaBledow>,
    );
    expect(screen.getByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();

    rerender(
      <GranicaBledow kluczResetu="b">
        <p>Inny widok</p>
      </GranicaBledow>,
    );
    expect(screen.getByText("Inny widok")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Coś poszło nie tak" })).not.toBeInTheDocument();
  });

  test("bez błędu granica renderuje dzieci", () => {
    render(
      <GranicaBledow>
        <p>Treść widoku</p>
      </GranicaBledow>,
    );
    expect(screen.getByText("Treść widoku")).toBeInTheDocument();
  });
});
