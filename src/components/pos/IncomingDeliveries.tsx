import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DostawyOdbiorcy } from '@/components/dostawy/DostawyOdbiorcy';

interface IncomingDeliveriesProps {
  locationId: string;
  onBack: () => void;
}

/**
 * „Dostawy” punktu sprzedaży (/pos?widok=dostawy; W-85, ADR-039 pkt 7): dostawy w drodze z „Potwierdzam
 * dostawę” i historia 30 dni, wspólny widok odbiorcy. „Wróć” prowadzi na Start punktu jak dotąd.
 */
export function IncomingDeliveries({ locationId, onBack }: IncomingDeliveriesProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" className="min-h-11 gap-2" onClick={onBack}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Wróć
        </Button>
      </div>
      <DostawyOdbiorcy locationId={locationId} />
    </div>
  );
}
