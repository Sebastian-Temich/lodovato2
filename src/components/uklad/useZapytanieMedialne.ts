import { useEffect, useState } from "react";

function pasuje(zapytanie: string): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(zapytanie).matches;
}

/** Czy okno spełnia zapytanie CSS (np. `(min-width: 1024px)`); aktualizuje się przy zmianie rozmiaru. */
export function useZapytanieMedialne(zapytanie: string): boolean {
  const [wynik, ustawWynik] = useState(() => pasuje(zapytanie));

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const lista = window.matchMedia(zapytanie);
    const przyZmianie = () => ustawWynik(lista.matches);
    przyZmianie();
    lista.addEventListener("change", przyZmianie);
    return () => lista.removeEventListener("change", przyZmianie);
  }, [zapytanie]);

  return wynik;
}

/** Progi układów (tailwind.config.ts: md 768 px, lg 1024 px; ADR-032 pkt 6). */
export const OD_TABLETU = "(min-width: 768px)";
export const DO_TELEFONU = "(max-width: 767px)";
export const OD_BIURKA = "(min-width: 1024px)";
