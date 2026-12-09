import type { CartItem } from '@/types/admin';
import { kuwety, podsumujKoszyk } from './koszyk';

interface PasekKoszykaProps {
  pozycje: CartItem[];
  onPrzejdz: () => void;
}

/**
 * Pasek „Przejdź do koszyka” pod katalogiem (W-68/K2; `cartBar` z B2BV2.jsx): liczba kuwet i suma
 * liczona jak dzisiejszy koszyk. Przy pustym koszyku ukryty.
 */
export function PasekKoszyka({ pozycje, onPrzejdz }: PasekKoszykaProps) {
  const { sztuki, suma } = podsumujKoszyk(pozycje);
  if (sztuki === 0) return null;

  return (
    <button
      type="button"
      onClick={onPrzejdz}
      aria-label={`Przejdź do koszyka: ${kuwety(sztuki)}, ${suma} zł`}
      className="flex min-h-14 w-full items-center gap-3 rounded-[14px] bg-brand-black px-4 text-left text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <span
        aria-hidden="true"
        data-liczba
        className="flex h-7 min-w-7 items-center justify-center rounded-full bg-brand-peach px-1.5 text-sm font-black text-brand-black"
      >
        {sztuki}
      </span>
      <span aria-hidden="true" className="flex-1 text-sm font-bold uppercase tracking-[.05em]">
        Przejdź do koszyka
      </span>
      <span aria-hidden="true" data-suma className="font-black">
        {suma} zł
      </span>
    </button>
  );
}
