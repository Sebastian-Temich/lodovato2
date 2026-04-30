## Cel
Umożliwić przypisanie do pojazdu (`pos_locations.type = 'truck'`) zarówno użytkownika z rolą `driver`, jak i `logistics` (logistyk może sam jeździć autem). Usunąć ślepy zaułek w panelu admina, gdzie lista kandydatów na "lidera" pojazdu była pusta.

## Diagnoza
- Plik `src/components/admin/EditLocationModal.tsx` (linia 55-57) filtruje kandydatów tylko po: `pos_leader, warehouse, admin, ceo`. Brakuje `driver` i `logistics` — dlatego dla pojazdów lista jest pusta.
- Hook `src/hooks/useDrivers.ts` (`useDriversWithTrucks`) jest neutralny rolowo — zwraca każdego użytkownika ustawionego jako `pos_locations.leader_id` dla auta. Po samej zmianie filtra w modalu logistyk od razu pojawi się w sekcji "Przypisz kierowcę" w module Logistyki.
- `LocationsList.tsx` w sekcji "Pojazdy" pokazuje aktualnie etykiety "Lider"/"Brak lidera" — dla pojazdu mylące. Warto pokazywać "Kierowca".

## Zmiany

### 1. `src/components/admin/EditLocationModal.tsx`
- Dodać do propsów `locationType?: string` (przekazywane z `LocationsList`).
- Filtr kandydatów uzależnić od typu lokalizacji:
  - `truck` → role: `driver`, `logistics`, `admin`, `ceo`
  - `pos` / `b2b_virtual` → role: `pos_leader`, `admin`, `ceo`
  - `warehouse` / `dry_storage` → role: `warehouse`, `admin`, `ceo`
  - fallback (brak typu) → szeroka lista jak dziś + `driver` + `logistics`
- Dynamiczna etykieta pola: dla `truck` → **"Przypisany kierowca"**, w pozostałych → **"Lider / Odpowiedzialny"**.
- Placeholder selecta i tytuł modala dostosować analogicznie ("Przypisz kierowcę do pojazdu" vs "Edytuj lokalizację").
- Pokazywać przy nazwie kandydata jego rolę (np. `Logistyk · logistics`), żeby admin świadomie wybierał.

### 2. `src/components/admin/LocationsList.tsx`
- W miejscu otwarcia modala (`setEditModal(...)`) dorzucić `locationType: location.type` do payloadu.
- W `EditLocationModal` przekazać nowy prop.
- W karcie pojazdu (sekcja "Pojazdy") zmienić etykietę "Lider"/"Brak lidera" → "Kierowca: …" / "Brak przypisanego kierowcy".

### 3. (opcjonalne, zalecane) `src/hooks/useDrivers.ts`
- Bez zmian funkcjonalnych. Dodać tylko komentarz, że pole `name` może pochodzić od logistyka pełniącego funkcję kierowcy.

## Test po wdrożeniu
1. Admin → Lokalizacje → sekcja **Pojazdy** → ołówek przy "Samochód główny – VW".
2. Modal pokazuje "Przypisany kierowca" + dropdown z użytkownikiem **Logistyk** (rola `logistics`).
3. Wybór i zapis → odśwież → karta pojazdu pokazuje "Kierowca: Logistyk".
4. Logistyka → po dispatchu zamówienia "Przypisz kierowcę" → na liście pojawia się "Logistyk — Samochód główny – VW".
5. Pełen flow: Logistyk ładuje auto → przypisuje sobie/innemu trasę → kierowca/logistyk loguje się i widzi punkty dostawy.

## Bez zmian
- Schemat bazy, RLS, edge functions, polityki — wszystko pozostaje.
- Hook `useDriversWithTrucks` nie wymaga zmian.

## Pliki do edycji
- `src/components/admin/EditLocationModal.tsx`
- `src/components/admin/LocationsList.tsx`
