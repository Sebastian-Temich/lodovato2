// Baza produkcyjna dla buildów Lovable (#274). Lovable podaje VITE_SUPABASE_* swojej bazy (Lovable
// Cloud), więc adres i klucz publiczny własnego projektu Supabase muszą być w kodzie.
// Przełączenie i cofnięcie: docs/techniczna/wdrozenie-i-przekazanie.md.

const URL_BAZY = "https://kkbwwpmlfpbfcozshria.supabase.co";

/** Wyłącznie klucz publiczny (publishable/anon), nigdy `service_role`. Pusty = zostają wartości VITE_. */
const KLUCZ_PUBLICZNY = "sb_publishable_snDbVZCVLXdTIeBXO1wqfw_GCp1i8fv";

/** Własne domeny aplikacji, dokładne nazwy hostów (bez subdomen). */
const DOMENY_WLASNE: string[] = [];

/** Domeny Lovable: opublikowana aplikacja i podgląd, także subdomeny. */
const DOMENY_LOVABLE = ["lovable.app", "lovableproject.com"];

export interface Baza {
  url: string;
  klucz: string;
}

export interface BazaProdukcyjna extends Baza {
  domenyWlasne: string[];
}

export const BAZA_PRODUKCYJNA: BazaProdukcyjna = {
  url: URL_BAZY,
  klucz: KLUCZ_PUBLICZNY,
  domenyWlasne: DOMENY_WLASNE,
};

/** Baza produkcyjna tylko przy niepustym kluczu i na hoście produkcyjnym; inaczej wartości z env. */
export function wybierzBaze(host: string, env: Baza, produkcja: BazaProdukcyjna = BAZA_PRODUKCYJNA): Baza {
  const hostProdukcyjny =
    DOMENY_LOVABLE.some((domena) => host === domena || host.endsWith(`.${domena}`)) ||
    produkcja.domenyWlasne.includes(host);
  return produkcja.klucz !== "" && hostProdukcyjny ? { url: produkcja.url, klucz: produkcja.klucz } : env;
}
