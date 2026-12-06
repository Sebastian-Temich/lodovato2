import type { LucideIcon } from 'lucide-react';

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

// Numer partii nadaje baza (N7, ADR-023); generateBatchNumber i dane demonstracyjne martwego
// ProductionContext usunięte (W-34 Z4).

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
