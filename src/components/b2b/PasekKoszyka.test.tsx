// W-68/K2 (issue #124, T40): pasek „Przejdź do koszyka” pod katalogiem z liczbą kuwet i sumą liczoną
// jak dzisiejszy koszyk (ilość × cena, `N zł`). Dane testowe, bez bazy.
import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { CartItem } from "@/types/admin";
import { PasekKoszyka } from "./PasekKoszyka";
import { podsumujKoszyk } from "./koszyk";

const TRZY_KUWETY: CartItem[] = [
  { flavorId: "s1", flavorName: "Śmietanka testowa", quantity: 2, price: 95 },
  { flavorId: "s2", flavorName: "Truskawka testowa", quantity: 1, price: 98 },
];

describe("W-68/K2: pasek „Przejdź do koszyka”", () => {
  test("3 kuwety w koszyku → pasek z liczbą 3 i sumą 288 zł (2 × 95 + 1 × 98)", () => {
    render(<PasekKoszyka pozycje={TRZY_KUWETY} onPrzejdz={() => {}} />);

    const pasek = screen.getByRole("button", { name: /Przejdź do koszyka/ });
    expect(pasek).toHaveTextContent("Przejdź do koszyka");
    expect(pasek.querySelector("[data-liczba]")?.textContent).toBe("3");
    expect(pasek.querySelector("[data-suma]")?.textContent).toBe("288 zł");
    expect(pasek).toHaveAccessibleName("Przejdź do koszyka: 3 kuwety, 288 zł");
  });

  test("suma paska równa sumie dzisiejszego koszyka (ta sama funkcja podsumowania)", () => {
    expect(podsumujKoszyk(TRZY_KUWETY)).toEqual({ sztuki: 3, suma: 288 });
    expect(podsumujKoszyk([])).toEqual({ sztuki: 0, suma: 0 });
  });

  test("dotknięcie paska przechodzi do koszyka", () => {
    const onPrzejdz = vi.fn();
    render(<PasekKoszyka pozycje={TRZY_KUWETY} onPrzejdz={onPrzejdz} />);

    fireEvent.click(screen.getByRole("button", { name: /Przejdź do koszyka/ }));
    expect(onPrzejdz).toHaveBeenCalledTimes(1);
  });

  test("pusty koszyk → pasek ukryty (karta W-68, stan „Pusty”)", () => {
    const { container } = render(<PasekKoszyka pozycje={[]} onPrzejdz={() => {}} />);

    expect(container).toBeEmptyDOMElement();
  });

  test.each([
    [1, "1 kuweta"],
    [4, "4 kuwety"],
    [5, "5 kuwet"],
    [12, "12 kuwet"],
    [22, "22 kuwety"],
  ])("odmiana w etykiecie: %i → %s", (ilosc, tekst) => {
    render(
      <PasekKoszyka pozycje={[{ flavorId: "s1", flavorName: "Smak", quantity: ilosc, price: 10 }]} onPrzejdz={() => {}} />,
    );

    expect(screen.getByRole("button")).toHaveAccessibleName(`Przejdź do koszyka: ${tekst}, ${ilosc * 10} zł`);
  });
});
