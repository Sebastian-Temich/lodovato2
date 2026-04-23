import { IceCream, Cookie, Cherry, Citrus, Leaf, LucideIcon } from 'lucide-react';

export interface IceCreamFlavor {
  id: string;
  name: string;
  color: string;
  icon: LucideIcon;
}

export interface ProductionBatch {
  id: string;
  batchNumber: string;
  flavorId: string;
  flavorName: string;
  quantity: number;
  productionDate: Date;
  status: 'ripening' | 'ok' | 'stale';
}

export interface WarehouseItem extends ProductionBatch {
  location?: string;
}

export interface TransferOrder {
  id: string;
  recipientId: string;
  recipientName: string;
  items: {
    batchId: string;
    flavorName: string;
    quantity: number;
  }[];
  createdAt: Date;
}

export interface Recipient {
  id: string;
  name: string;
  type: 'driver' | 'pos';
}

// Definicje smaków z kolorami
export const ICE_CREAM_FLAVORS: IceCreamFlavor[] = [
  { id: 'smietanka', name: 'Śmietanka', color: '#FEF3C7', icon: IceCream },
  { id: 'czekolada', name: 'Czekolada', color: '#92400E', icon: Cookie },
  { id: 'truskawka', name: 'Truskawka', color: '#FECACA', icon: Cherry },
  { id: 'mango', name: 'Mango', color: '#FDE68A', icon: Citrus },
  { id: 'pistacja', name: 'Pistacja', color: '#D1FAE5', icon: Leaf },
];

// Odbiorcy mock
export const RECIPIENTS: Recipient[] = [
  { id: 'driver-marek', name: 'Kierowca Marek', type: 'driver' },
  { id: 'driver-jacek', name: 'Kierowca Jacek', type: 'driver' },
  { id: 'pos-rynek', name: 'Punkt Rynek', type: 'pos' },
];

// Helper do generowania numeru partii
export function generateBatchNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `LOD-${year}-${random}`;
}

// Próg dojrzewania: <18h od produkcji = informacyjny alert (BRAK BLOKADY)
export const RIPENING_THRESHOLD_HOURS = 18;

// Helper: ile godzin minęło od produkcji (null jeśli brak daty)
export function getHoursSinceProduction(productionDate: Date | string | null | undefined): number | null {
  if (!productionDate) return null;
  const prod = productionDate instanceof Date ? productionDate : new Date(productionDate);
  if (isNaN(prod.getTime())) return null;
  const diffMs = Date.now() - prod.getTime();
  return Math.max(0, diffMs / (1000 * 60 * 60));
}

// Czy partia jest w fazie dojrzewania (<18h). Brak daty → false (nie alarmuj).
export function isRipening(productionDate: Date | string | null | undefined): boolean {
  const hours = getHoursSinceProduction(productionDate);
  if (hours === null) return false;
  return hours < RIPENING_THRESHOLD_HOURS;
}

// Helper do określania statusu partii (alert wizualny — NIE blokuje operacji)
export function getBatchStatus(productionDate: Date): 'ripening' | 'ok' | 'stale' {
  const hours = getHoursSinceProduction(productionDate);
  if (hours === null) return 'ok';

  if (hours < RIPENING_THRESHOLD_HOURS) {
    return 'ripening';
  }
  // stale: > 14 dni
  if (hours > 14 * 24) {
    return 'stale';
  }
  return 'ok';
}

// Generator mockowych danych
export function generateMockBatches(): ProductionBatch[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  return [
    {
      id: 'batch-001',
      batchNumber: 'LOD-2024-0142',
      flavorId: 'smietanka',
      flavorName: 'Śmietanka',
      quantity: 15,
      productionDate: today,
      status: 'ripening',
    },
    {
      id: 'batch-002',
      batchNumber: 'LOD-2024-0138',
      flavorId: 'czekolada',
      flavorName: 'Czekolada',
      quantity: 20,
      productionDate: new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000),
      status: 'ok',
    },
    {
      id: 'batch-003',
      batchNumber: 'LOD-2024-0125',
      flavorId: 'truskawka',
      flavorName: 'Truskawka',
      quantity: 8,
      productionDate: new Date(today.getTime() - 18 * 24 * 60 * 60 * 1000),
      status: 'stale',
    },
    {
      id: 'batch-004',
      batchNumber: 'LOD-2024-0130',
      flavorId: 'mango',
      flavorName: 'Mango',
      quantity: 12,
      productionDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000),
      status: 'ok',
    },
    {
      id: 'batch-005',
      batchNumber: 'LOD-2024-0115',
      flavorId: 'pistacja',
      flavorName: 'Pistacja',
      quantity: 5,
      productionDate: new Date(today.getTime() - 20 * 24 * 60 * 60 * 1000),
      status: 'stale',
    },
    {
      id: 'batch-006',
      batchNumber: 'LOD-2024-0141',
      flavorId: 'czekolada',
      flavorName: 'Czekolada',
      quantity: 10,
      productionDate: today,
      status: 'ripening',
    },
    {
      id: 'batch-007',
      batchNumber: 'LOD-2024-0135',
      flavorId: 'smietanka',
      flavorName: 'Śmietanka',
      quantity: 18,
      productionDate: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000),
      status: 'ok',
    },
  ];
}
