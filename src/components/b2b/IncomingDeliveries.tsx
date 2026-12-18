import { DostawyOdbiorcy } from '@/components/dostawy/DostawyOdbiorcy';

interface B2BIncomingDeliveriesProps {
  locationId: string;
}

/**
 * „Dostawy” klienta B2B (/b2b?widok=dostawy; W-85, ADR-039 pkt 7): zamówienia w drodze od chwili
 * załadunku z „Potwierdzam dostawę” i historia 30 dni, wspólny widok odbiorcy.
 */
export function B2BIncomingDeliveries({ locationId }: B2BIncomingDeliveriesProps) {
  return <DostawyOdbiorcy locationId={locationId} />;
}
