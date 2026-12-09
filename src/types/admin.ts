import { UserRole } from './auth';

export interface Alert {
  id: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  location: string;
  timestamp: Date;
}

export interface SystemUser {
  email: string;
  name: string;
  role: UserRole;
  isSystemUser: boolean;
}

export interface FlavorProduct {
  id: string;
  name: string;
  category: string;
  color: string;
  isActive: boolean;
  isB2BAvailable: boolean;
  price: number;
  defaultNetWeight?: number | null;
  isReturnablePackaging: boolean;
}

export type LocationType = 'warehouse' | 'dry_storage' | 'pos' | 'b2b_virtual' | 'b2b' | 'truck';

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  warehouse: 'Mroźnia',
  dry_storage: 'Magazyn Suchy',
  pos: 'Punkt Sprzedaży',
  b2b_virtual: 'Punkt B2B',
  b2b: 'Punkt B2B',
  truck: 'Auto',
};

export interface POSLocation {
  id: string;
  name: string;
  address: string;
  leader: string;
  currentStock: number;
  type: LocationType;
}

export interface LocationStock {
  locationId: string;
  locationName: string;
  stocks: Record<string, number>; // flavorId -> quantity
}

export type B2BOrderStatus = 
  | 'submitted' 
  | 'accepted' 
  | 'ready_for_dispatch' 
  | 'in_route' 
  | 'delivered' 
  | 'partial' 
  | 'cancelled' 
  | 'rejected';

export const B2B_STATUS_LABELS: Record<B2BOrderStatus, string> = {
  submitted: 'Złożone',
  accepted: 'Przyjęte do realizacji',
  ready_for_dispatch: 'Spakowane',
  in_route: 'W dostawie',
  delivered: 'Dostarczone',
  partial: 'Dostarczone częściowo',
  cancelled: 'Anulowane',
  rejected: 'Odrzucone',
};

export const B2B_STATUS_COLORS: Record<B2BOrderStatus, string> = {
  submitted: 'bg-amber-500 text-white',
  accepted: 'bg-blue-500 text-white',
  ready_for_dispatch: 'bg-indigo-500 text-white',
  in_route: 'bg-violet-500 text-white',
  delivered: 'bg-emerald-500 text-white',
  partial: 'bg-orange-500 text-white',
  cancelled: 'bg-muted text-muted-foreground',
  rejected: 'bg-destructive text-destructive-foreground',
};

export const B2B_STATUS_ICONS = {
  submitted: 'Clock',
  accepted: 'CheckCircle',
  ready_for_dispatch: 'Package',
  in_route: 'Truck',
  delivered: 'CheckCircle',
  partial: 'AlertTriangle',
  cancelled: 'XCircle',
  rejected: 'XCircle',
} as const;

export const B2B_ACTIVE_STATUSES: B2BOrderStatus[] = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route'];
export const B2B_COMPLETED_STATUSES: B2BOrderStatus[] = ['delivered', 'partial', 'cancelled', 'rejected'];

export interface B2BOrder {
  id: string;
  /** Numer zamówienia z bazy (N12, ADR-030); brak na starej bazie bez kolumny. */
  order_number?: string | null;
  items: { flavorId: string; flavorName: string; quantity: number; price?: number }[];
  status: B2BOrderStatus;
  deliveryDate: Date;
  notes?: string;
  createdAt: Date;
}

export interface CartItem {
  flavorId: string;
  flavorName: string;
  quantity: number;
  price: number;
}

