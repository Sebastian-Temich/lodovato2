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
  items: DeliveryItem[];
}

export interface TruckStockItem {
  flavorId: string;
  flavorName: string;
  flavorColor: string;
  totalQuantity: number;
}

// POS types moved to src/types/pos.ts
