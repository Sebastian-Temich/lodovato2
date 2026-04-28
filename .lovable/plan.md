## Cel
Zmienić wyświetlaną nazwę lokalizacji typu B2B z **„Magazyn B2B"** na **„Punkt B2B"** w całym interfejsie.

## Zakres zmian
Etykiety lokalizacji są zdefiniowane centralnie w `src/types/admin.ts` w mapie `LOCATION_TYPE_LABELS` — zmiana w jednym miejscu propaguje się na wszystkie widoki (lista lokalizacji w panelu admina, sekcje, badge'e itd.).

### Plik do edycji
- `src/types/admin.ts`
  - `b2b_virtual: 'Magazyn B2B'` → `b2b_virtual: 'Punkt B2B'`
  - `b2b: 'Magazyn B2B'` → `b2b: 'Punkt B2B'`

Dodatkowo w `src/components/admin/LocationsList.tsx` sekcja nazywa się obecnie **„Lokalizacje B2B"** — zostawiam bez zmian (jest to nazwa grupy, nie etykieta typu). Jeśli chcesz, też ją zmienię na „Punkty B2B".

## Co NIE jest zmieniane
- Wartości w bazie (`pos_locations.type` = `b2b` / `b2b_virtual`) — bez zmian, to tylko zmiana etykiety w UI.
- Logika, RLS, hooki — bez zmian.

## Uwaga
Sekcja w liście lokalizacji nadal będzie miała nagłówek „Lokalizacje B2B". Daj znać, jeśli zmienić również na „Punkty B2B".
