export type DeliveryStatus = 'pending' | 'delivered';

export interface DeliveryItem {
  id: string;
  flavorId: string;
  flavorName: string;
  quantity: number;
  color: string;
  batchId?: string | null;
}

export interface DeliveryPoint {
  id: string;
  name: string;
  address: string;
  status: DeliveryStatus;
  deliveredAt?: string | null;
  deliveryDate: string;
  locationId?: string | null;
  lat?: number | null;
  lng?: number | null;
  /** Numer zamówienia B2B dostawy (zlecenie wydania typu b2b, N12); brak dla punktu sprzedaży i starej bazy. */
  orderNumber?: string | null;
  items: DeliveryItem[];
}

export interface TruckStockItem {
  flavorId: string;
  flavorName: string;
  flavorColor: string;
  totalQuantity: number;
}

// POS types moved to src/types/pos.ts
