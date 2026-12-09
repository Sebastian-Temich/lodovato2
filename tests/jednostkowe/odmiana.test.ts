// W-75/K3 (B7, issue #146): odmiana liczebnika „brak” zamiast stałego „braków”.
import { describe, expect, test } from "vitest";
import { BRAK, liczbaBrakow, odmiana } from "@/lib/odmiana";

describe("W-75/K3: odmiana „brak”", () => {
  test.each([
    [1, "brak"],
    [2, "braki"],
    [5, "braków"],
    [12, "braków"],
    [22, "braki"],
  ])("%i → %s", (n, forma) => {
    expect(odmiana(n, BRAK)).toBe(forma);
  });

  test.each([
    [0, "braków"],
    [3, "braki"],
    [4, "braki"],
    [11, "braków"],
    [13, "braków"],
    [14, "braków"],
    [21, "braków"],
    [24, "braki"],
    [25, "braków"],
    [104, "braki"],
    [112, "braków"],
  ])("przypadki brzegowe: %i → %s", (n, forma) => {
    expect(odmiana(n, BRAK)).toBe(forma);
  });

  test("liczbaBrakow łączy liczbę z formą: „1 brak”, „2 braki”, „5 braków”", () => {
    expect(liczbaBrakow(1)).toBe("1 brak");
    expect(liczbaBrakow(2)).toBe("2 braki");
    expect(liczbaBrakow(5)).toBe("5 braków");
  });
});
