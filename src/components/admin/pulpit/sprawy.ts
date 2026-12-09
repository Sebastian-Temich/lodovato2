// Pulpit Administratora v2 (W-63/K2, K3, K5; issue #122, T33): wyliczenia z danych, które panel już
// pobiera (useAdminKPIs, useAdminAlerts, lista Zamówień B2B), bez nowych zapytań i RPC.
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { AlertCircle, AlertTriangle, ClipboardList, Info, ShoppingCart, type LucideIcon } from 'lucide-react';
import type { Ton } from '@/components/uklad';
import { B2B_STATUS_LABELS, type Alert, type B2BOrderStatus } from '@/types/admin';

/** Polska odmiana liczebnika: 1 → jeden, 2–4 (bez 12–14) → kilka, reszta → wiele. */
export function odmiana(n: number, [jeden, kilka, wiele]: readonly [string, string, string]): string {
  if (n === 1) return jeden;
  const jednosci = n % 10;
  const setki = n % 100;
  if (jednosci >= 2 && jednosci <= 4 && !(setki >= 12 && setki <= 14)) return kilka;
  return wiele;
}

export type RodzajSprawy = 'zamowienia_b2b' | 'zamowienia_pos' | 'alert';

/** Pozycja listy „Wymaga uwagi”. */
export interface Sprawa {
  id: string;
  rodzaj: RodzajSprawy;
  ton: Ton;
  ikona: LucideIcon;
  tytul: string;
  opis?: string;
  /** Typ alertu dla znacznika (Błąd, Ostrzeżenie, Informacja); tylko sprawy `alert`. */
  typAlertu?: Alert['type'];
  /** Klucz widoku, do którego prowadzi przycisk „Przejrzyj”. */
  cel?: string;
  /** Alert do odrzucenia przyciskiem z ptaszkiem (tylko sprawy `alert`). */
  alertId?: string;
}

export interface DaneSpraw {
  /** Zamówienia B2B złożone (`policzZlozoneB2B` z listy Zamówień B2B „Aktywne”, W-75 B11). */
  b2bZlozone: number;
  /** Aktywne zamówienia POS (`useAdminKPIs().posActive`). */
  posAktywne: number;
  /** Nierozwiązane alerty (`useAdminAlerts`). */
  alerty: Alert[];
  /** Klucze widoków dostępnych dla roli: sprawa prowadząca do niedostępnego widoku jest pomijana. */
  dostepneWidoki?: readonly string[];
}

const TON_ALERTU: Record<Alert['type'], Ton> = { error: 'red', warning: 'amber', info: 'blue' };
const IKONA_ALERTU: Record<Alert['type'], LucideIcon> = { error: AlertCircle, warning: AlertTriangle, info: Info };

/**
 * Lista „Wymaga uwagi” (W-63 Z3): zamówienia B2B złożone, aktywne zamówienia POS (liczby z kafli KPI)
 * i nierozwiązane alerty, bez nowych reguł alertów.
 */
export function sprawyDoDecyzji({ b2bZlozone, posAktywne, alerty, dostepneWidoki }: DaneSpraw): Sprawa[] {
  const sprawy: Sprawa[] = [];
  if (b2bZlozone > 0) {
    sprawy.push({
      id: 'zamowienia_b2b',
      rodzaj: 'zamowienia_b2b',
      ton: 'amber',
      ikona: ShoppingCart,
      tytul: `${b2bZlozone} ${odmiana(b2bZlozone, [
        'zamówienie B2B czeka',
        'zamówienia B2B czekają',
        'zamówień B2B czeka',
      ])} na akceptację`,
      opis: 'Zamówienia hurtowe ze statusem „Złożone”.',
      cel: 'admin.zamowienia_b2b',
    });
  }
  if (posAktywne > 0) {
    sprawy.push({
      id: 'zamowienia_pos',
      rodzaj: 'zamowienia_pos',
      ton: 'blue',
      ikona: ClipboardList,
      tytul: `${posAktywne} ${odmiana(posAktywne, [
        'aktywne zamówienie POS',
        'aktywne zamówienia POS',
        'aktywnych zamówień POS',
      ])}`,
      opis: 'Zapotrzebowania punktów złożone, przyjęte, spakowane albo w dostawie.',
      cel: 'admin.zamowienia_pos',
    });
  }
  const zDostepem = sprawy.filter((s) => !dostepneWidoki || !s.cel || dostepneWidoki.includes(s.cel));
  // Alerty są na Pulpicie: bez widoku Pulpitu nie ma listy, więc filtr ich nie dotyczy.
  return [
    ...zDostepem,
    ...alerty.map(
      (a): Sprawa => ({
        id: `alert:${a.id}`,
        rodzaj: 'alert',
        ton: TON_ALERTU[a.type] ?? 'blue',
        ikona: IKONA_ALERTU[a.type] ?? Info,
        tytul: a.message,
        // Jak dziś w AlertsList: miejsce i godzina zgłoszenia.
        opis: [a.location, format(a.timestamp, 'HH:mm, d MMM', { locale: pl })].filter(Boolean).join(' · '),
        typAlertu: a.type,
        alertId: a.id,
      }),
    ),
  ];
}

/** Opis liczby spraw w nagłówku Pulpitu (AdminV2.jsx PageHero). */
export function opisSpraw(n: number): string {
  if (n === 0) return 'brak spraw do decyzji';
  return `${n} ${odmiana(n, ['sprawa wymaga', 'sprawy wymagają', 'spraw wymaga'])} decyzji`;
}

/** Etapy paska zamówień B2B (W-63/K5): cztery aktywne statusy listy Zamówień B2B. */
export const ETAPY_B2B: readonly B2BOrderStatus[] = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route'];

export interface EtapB2B {
  status: B2BOrderStatus;
  /** Etykieta statusu z listy Zamówień B2B (B2B_STATUS_LABELS). */
  etykieta: string;
  liczba: number;
}

/**
 * Liczba złożonych zamówień B2B na pulpicie (W-75 B11, Z2): zamówienia w etapie „złożone” z listy
 * Zamówień B2B „Aktywne” (bez zarchiwizowanych; anulowane i przyjęte mają inny status), bez względu na
 * dzień złożenia. Ta sama liczba co etap „Złożone” w `policzEtapyB2B`.
 */
export function policzZlozoneB2B(zamowienia: readonly { status: B2BOrderStatus }[]): number {
  return zamowienia.filter((z) => z.status === 'submitted').length;
}

/**
 * Liczby etapów z tych samych danych co lista Zamówień B2B (useAdminB2BOrders({ view: 'active' }),
 * ten sam klucz zapytania co domyślny widok listy): po jednym wierszu listy na zamówienie.
 */
export function policzEtapyB2B(zamowienia: readonly { status: B2BOrderStatus }[]): EtapB2B[] {
  return ETAPY_B2B.map((status) => ({
    status,
    etykieta: B2B_STATUS_LABELS[status],
    liczba: status === 'submitted' ? policzZlozoneB2B(zamowienia) : zamowienia.filter((z) => z.status === status).length,
  }));
}
