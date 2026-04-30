## Cel

Dojrzewanie (<18h od produkcji) **nigdy nie blokuje** zamówienia ani wydania. Jest to wyłącznie informacja:

- **Klient B2B**: składa zamówienie bez żadnej blokady (alert ostrzegawczy w koszyku już istnieje — zostaje).
- **Logistyk** (kolejka kompletacji): widzi badge `DOJRZEWA` i AlertDialog "Załaduj mimo to" — **już działa**, zostaje.
- **Kierowca** (NOWE): przy otwarciu punktu dostawy z partią <18h dostaje pop-up: *"Produkt jest w fazie dojrzewania (X h od produkcji). Potwierdź, aby kontynuować kompletację."* Klik "Potwierdzam" → przechodzi dalej do widoku kompletacji.

## Zmiany

### 1. Backend — usunąć twardą blokadę ripening w `submit_b2b_order` (migracja SQL)

Plik: nowa migracja `supabase/migrations/<timestamp>_remove_ripening_block_b2b.sql`.

Aktualna funkcja (BUG-031, mig. 20260428221117) odrzuca zamówienie z błędem `RIPENING:...` jeśli `_ripe_qty < _item.qty`. To sprzeczne z core rule projektu (*"Ripening NEVER a hard block"*).

Naprawiamy `submit_b2b_order`:
- Usuwamy obliczanie `_ripe_qty` i gałąź `RAISE EXCEPTION 'RIPENING:...'`.
- `_available` liczone tylko jako `LEAST(b2b_visible_qty, _full_qty) - _reserved` (bez filtra 24h).
- Pozostaje walidacja `OVERBOOK` i `INACTIVE`/`NOT_B2B`.

### 2. Frontend — pop-up u kierowcy

Plik: `src/components/driver/DeliveryDetail.tsx` (zmiana) + nowy hook lub inline query do partii.

- Po wejściu w `DeliveryDetail` (jeden punkt dostawy) sprawdzamy każdy `item.batchId` — pobieramy `production_date` z `production_batches` i liczymy `getHoursSinceProduction()`.
- Jeśli **którykolwiek** item ma partię z `<18h`, pokazujemy `AlertDialog` (shadcn) **zanim** kierowca może edytować ilości / podpisać:
  - Tytuł: "Produkt w fazie dojrzewania"
  - Opis: lista smaków + wiek najmłodszej partii (`<18h od produkcji`).
  - Akcje: "Anuluj" (wraca do listy punktów via `onBack()`) / "Potwierdzam — kontynuuj".
- Po potwierdzeniu — `useState ripeningAcknowledged=true` odblokowuje resztę widoku.
- Stan resetuje się przy zmianie punktu (przez `key` lub useEffect na `point.id`).

### 3. Aktualizacja dokumentacji / pamięci

- `mem://core`: zmienić linijkę "Ripening: 'DOJRZEWANIE' (<24h old) batches cannot be sold to B2B" → "Ripening (<18h) NEVER blocks. Informational alert only at every operational stage (B2B cart, logistics dispatch, driver delivery)."
- `docs/db.md` / `mem://features/production` — już opisuje 18h i brak blokady, sprawdzić spójność.

## Co zostaje bez zmian

- `useRipeningFlavors.ts`, badge `DOJRZEWA`, alert w `CartDrawer.tsx`, alert w `LogisticsPickingQueue.tsx` — działają poprawnie.
- `get_b2b_availability` RPC — już teraz zwraca `LEAST(visible_qty, freezer_qty) - reserved` bez filtra dojrzewania, więc po naprawie `submit_b2b_order` UI i submit będą spójne.
- Próg 18h (`RIPENING_THRESHOLD_HOURS`) — bez zmian.

## Weryfikacja po wdrożeniu

1. Klient B2B `klient@lodowato.pl` zamawia 5 szt Śmietanki → zamówienie utworzone, status `submitted`.
2. Logistyk widzi zamówienie → kliknięcie "Załaduj" → AlertDialog "Towar w fazie dojrzewania" → "Załaduj mimo to" → towar trafia do auta, alert zalogowany.
3. Logistyk przypisuje kierowcę → kierowca otwiera punkt dostawy → **NOWY** pop-up "Produkt w fazie dojrzewania" → "Potwierdzam" → widzi normalny ekran kompletacji → potwierdza ilości i podpis.
