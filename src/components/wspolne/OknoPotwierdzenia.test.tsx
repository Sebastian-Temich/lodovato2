// Wspólne okno „Czy na pewno?” przed nieodwracalną akcją (issue #181, pkt 1): operacja dopiero po
// potwierdzeniu, „Anuluj” nic nie woła, przycisk potwierdzenia zablokowany w trakcie zapisu.
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { OknoPotwierdzenia } from "./OknoPotwierdzenia";

afterEach(cleanup);

function Przyklad({ onPotwierdz }: { onPotwierdz: () => unknown }) {
  const [otwarte, ustawOtwarte] = useState(false);
  return (
    <>
      <button type="button" onClick={() => ustawOtwarte(true)}>
        Usuń
      </button>
      <OknoPotwierdzenia
        otwarte={otwarte}
        onZmianaOtwarcia={ustawOtwarte}
        tytul="Usunąć rekord?"
        opis="Rekord zniknie z listy."
        etykietaPotwierdzenia="Usuń rekord"
        onPotwierdz={onPotwierdz}
      />
    </>
  );
}

describe("OknoPotwierdzenia (#181)", () => {
  test("okno pokazuje tytuł, opis skutku i przyciski „Anuluj” oraz nazwę akcji, bez wołania operacji", () => {
    const operacja = vi.fn();
    render(<Przyklad onPotwierdz={operacja} />);
    fireEvent.click(screen.getByRole("button", { name: "Usuń" }));

    const okno = screen.getByRole("alertdialog", { name: "Usunąć rekord?" });
    expect(okno).toHaveTextContent("Rekord zniknie z listy.");
    expect(screen.getByRole("button", { name: "Anuluj" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuń rekord" })).toBeInTheDocument();
    expect(operacja).not.toHaveBeenCalled();
  });

  test("„Anuluj” zamyka okno i nie woła operacji", () => {
    const operacja = vi.fn();
    render(<Przyklad onPotwierdz={operacja} />);
    fireEvent.click(screen.getByRole("button", { name: "Usuń" }));
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(operacja).not.toHaveBeenCalled();
  });

  test("potwierdzenie woła operację raz, blokuje przycisk w trakcie zapisu i zamyka okno po zapisie", async () => {
    let zakoncz: () => void = () => {};
    const operacja = vi.fn(() => new Promise<void>((r) => (zakoncz = r)));
    render(<Przyklad onPotwierdz={operacja} />);
    fireEvent.click(screen.getByRole("button", { name: "Usuń" }));

    const potwierdz = screen.getByRole("button", { name: "Usuń rekord" });
    fireEvent.click(potwierdz);
    fireEvent.click(potwierdz);

    expect(operacja).toHaveBeenCalledTimes(1);
    expect(potwierdz).toBeDisabled();
    expect(screen.getByRole("button", { name: "Anuluj" })).toBeDisabled();

    await act(async () => zakoncz());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(operacja).toHaveBeenCalledTimes(1);
  });

  test("odrzucona operacja też zamyka okno (komunikat błędu pokazuje wołający)", async () => {
    const operacja = vi.fn(() => Promise.reject(new Error("x")));
    render(<Przyklad onPotwierdz={operacja} />);
    fireEvent.click(screen.getByRole("button", { name: "Usuń" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Usuń rekord" }));
    });

    expect(operacja).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
