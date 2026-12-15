// prefers-reduced-motion dla map (sh-kat-frontend pkt 8; review iteracji 1 #191): przy „reduce” mapa
// nie animuje przybliżania, zanikania kafelków, pinezek, bezwładności ani przejść setView.
import { useEffect, useState } from 'react';

const ZAPYTANIE = '(prefers-reduced-motion: reduce)';

function czyOgraniczonyRuch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(ZAPYTANIE).matches;
}

/** `true`, gdy użytkownik prosi o ograniczenie ruchu; śledzi zmianę ustawienia. */
export function useOgraniczonyRuch(): boolean {
  const [ograniczony, setOgraniczony] = useState(czyOgraniczonyRuch);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const zapytanie = window.matchMedia(ZAPYTANIE);
    const naZmiane = () => setOgraniczony(zapytanie.matches);
    zapytanie.addEventListener?.('change', naZmiane);
    return () => zapytanie.removeEventListener?.('change', naZmiane);
  }, []);
  return ograniczony;
}
