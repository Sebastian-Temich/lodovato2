import type { B2BOrderStatus } from '@/types/admin';

/** Etapy zamówienia w kolejności dzisiejszej osi czasu (B2BOrderList, F-26). */
export const ETAPY_ZAMOWIENIA: B2BOrderStatus[] = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered'];

/** Liczba ukończonych etapów; `null` dla zamówień bez osi czasu (anulowane, odrzucone). */
export function ukonczoneEtapy(status: B2BOrderStatus): number | null {
  if (status === 'cancelled' || status === 'rejected') return null;
  // Jak dzisiejsza oś czasu: dostarczone częściowo liczy się jak dostarczone.
  return ETAPY_ZAMOWIENIA.indexOf(status === 'partial' ? 'delivered' : status) + 1;
}
