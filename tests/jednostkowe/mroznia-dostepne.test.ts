// „Dostępne” w podglądzie Mroźni (issue #93, T23; W-52/K1..K3, O-5).
// Błąd: B-320 (useAdminFreezerData liczył Dostępne = B2B Widoczne − rezerwacje, bez min(…, PEŁNE),
// więc pokazywał więcej niż katalog klienta: get_b2b_availability liczy
// greatest(0, least(b2b_visible_qty, total_full_qty) − rezerwacje)).
import { describe, expect, test, vi } from "vitest";

// Czysta funkcja bez sieci: klient Supabase modułu hooka zastąpiony pustą atrapą.
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { dostepneWMrozni } from "@/hooks/useAdminFreezer";

describe("dostepneWMrozni: max(0, min(B2B Widoczne, PEŁNE) − rezerwacje) (B-320, W-52)", () => {
  test("B-320: PEŁNE 3, Widoczne 6, rezerwacje 2 → 1 (W-52/K1)", () => {
    expect(dostepneWMrozni(6, 3, 2)).toBe(1);
  });

  test("B-320: PEŁNE 10, Widoczne 6, rezerwacje 2 → 4 (W-52/K2, stan obecny bez zmian)", () => {
    expect(dostepneWMrozni(6, 10, 2)).toBe(4);
  });

  test.each([
    [6, 3, 5],
    [2, 10, 3],
    [6, 0, 1],
  ])("B-320: Widoczne %i, PEŁNE %i, rezerwacje %i większe od mniejszej z wartości → 0 (W-52/K3)", (widoczne, pelne, rez) => {
    expect(dostepneWMrozni(widoczne, pelne, rez)).toBe(0);
  });

  test("B-320: rezerwacje równe mniejszej z wartości → 0", () => {
    expect(dostepneWMrozni(6, 3, 3)).toBe(0);
  });
});
