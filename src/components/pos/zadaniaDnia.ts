import { dzisWarszawa } from '@/lib/dataLokalna';

// Zadania dnia punktu sprzedaży (W-67/K2): wspólne dla Startu i licznika pozycji „Inwentaryzacja” w pasku.

/** Czy inwentaryzacja z chwili `createdAt` jest z dzisiejszego dnia w Polsce (ADR-025). */
export function inwentaryzacjaZDzisiaj(createdAt: string | null | undefined, teraz: Date = new Date()): boolean {
  if (!createdAt) return false;
  return dzisWarszawa(new Date(createdAt)) === dzisWarszawa(teraz);
}
