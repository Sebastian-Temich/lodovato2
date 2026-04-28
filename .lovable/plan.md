Dodam dwuwarstwową weryfikację, że nowo dodane partie produkcyjne zawsze zapisują ruch `inventory_moves` do „Mroźnia Centralna" z poprawnym ID, oraz wyświetlę to w UI.

**1. Migracja DB — twarda walidacja po stronie bazy (BEFORE INSERT trigger)**

Trigger `validate_production_move_to_warehouse` na `public.inventory_moves`:

- Dla każdego nowego ruchu typu `production` sprawdza, że `to_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'` (kanoniczne ID Mroźni Centralnej, używane w całym kodzie i funkcjach SQL).
- Sprawdza też, że ten rekord istnieje w `pos_locations` jako `type = 'warehouse'`.
- W razie niezgodności rzuca jednoznaczny wyjątek:
  - `PRODUCTION_TARGET_MUST_BE_MROZNIA_CENTRALNA`
  - `MROZNIA_CENTRALNA_MISSING`
- Dzięki temu nawet w razie błędu w nowym kodzie aplikacja nie zapisze partii do złej lokalizacji.

**2. Hook `useAddBatch` — pre-flight + post-flight check**

W `src/hooks/useBatches.ts`:

- Przed insertem partii: pobranie `pos_locations` po kanonicznym ID i sprawdzenie, że istnieje i ma `type='warehouse'`. Jeśli nie — przerwanie z czytelnym komunikatem PL.
- Po insercie ruchu: ponowne odczytanie `inventory_moves` dla tej partii i potwierdzenie, że `to_location` = kanoniczne ID. Jeśli nie — błąd „Partia zapisana, ale ruch do Mroźni nie potwierdzony".
- Mutacja zwraca `{ batch, verified: true, mrozniaId }`.

**3. UI — status w `ProductionModal`**

W `src/components/production/ProductionModal.tsx`:

- Po sukcesie zapisu toast pokazuje dodatkową linię potwierdzającą:
  ```
  ✅ Zapisano w Mroźni Centralnej
  ```
- W razie błędu komunikat z `error.message` (czytelny tekst PL z hooka/triggera).

**4. UI — odznaka w „Dziś Wyprodukowano"**

W `src/components/production/TodayProduction.tsx`:

- Hook `useTodayBatches` już dociąga ruch produkcyjny dla każdej partii. Dodam pole `to_location` do selecta i w karcie partii pokażę:
  - Zielony badge `MROŹNIA OK`, gdy `to_location` = kanoniczne ID,
  - Czerwony badge `BRAK W MROŹNI`, gdy ruchu nie ma lub trafił gdzie indziej (po wdrożeniu triggera nie powinno się to zdarzyć dla nowych wpisów, ale daje kontrolę wzrokową dla starych danych).

**Plik migracji**

```sql
CREATE OR REPLACE FUNCTION public.validate_production_move_to_warehouse()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _canonical uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
BEGIN
  IF NEW.type = 'production' THEN
    IF NEW.to_location IS NULL OR NEW.to_location <> _canonical THEN
      RAISE EXCEPTION 'PRODUCTION_TARGET_MUST_BE_MROZNIA_CENTRALNA: oczekiwano % a otrzymano %',
        _canonical, NEW.to_location;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.pos_locations
      WHERE id = _canonical AND type = 'warehouse'
    ) THEN
      RAISE EXCEPTION 'MROZNIA_CENTRALNA_MISSING: brak systemowej lokalizacji Mroźnia Centralna (%)', _canonical;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_production_move ON public.inventory_moves;
CREATE TRIGGER trg_validate_production_move
BEFORE INSERT ON public.inventory_moves
FOR EACH ROW
EXECUTE FUNCTION public.validate_production_move_to_warehouse();
```

**Zmieniane pliki**

- `supabase/migrations/...` — nowy trigger walidacyjny
- `src/hooks/useBatches.ts` — pre/post-flight check + zwracanie statusu
- `src/components/production/ProductionModal.tsx` — toast z potwierdzeniem mroźni
- `src/components/production/TodayProduction.tsx` — badge statusu MROŹNIA OK / BRAK

**Efekt**

```text
Dodaj partię
  → kontrola, że Mroźnia Centralna istnieje (ID 4e26573c…)
  → INSERT batch
  → INSERT inventory_moves (trigger blokuje błędne to_location)
  → re-read potwierdza ruch w mroźni
  → toast: „Zapisano w Mroźni Centralnej"
  → na liście „Dziś wyprodukowano" zielony badge MROŹNIA OK
```