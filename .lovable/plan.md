
## Plan: admin — usuwanie lokalizacji, pełne szczegóły lokalizacji, poprawa KPI „POS Aktywne”

### Diagnoza obecnego stanu

1. **Brak usuwania lokalizacji**
   - `LocationsList.tsx` ma tylko dodawanie i edycję lidera.
   - W hookach admina nie ma mutacji usuwania lokalizacji.
   - Tabela `pos_locations` ma politykę `DELETE` dla admina, więc backend to dopuszcza, ale UI tego nie obsługuje.

2. **„Szczegóły lokalizacji” nie pokazują właściwych danych**
   - Kliknięcie `Szczegóły lokalizacji` w `AdminDashboard.tsx` uruchamia tylko `toast`.
   - `useAdminLocationDetails.ts` zwraca dziś jedynie:
     - pracowników,
     - `totalSold`,
     - `totalOrdered`,
     - `currentStock`.
   - Nie ma:
     - sumy zamówień od początku roku,
     - sprzedaży lodów per kategoria od początku roku,
     - pełnej aktualnej konfiguracji lokalizacji.

3. **KPI „POS Aktywne” jest niespójne z realnym stanem**
   - `useAdminKPIs()` liczy `posActive` ręcznie jako statusy:
     - `submitted`, `ready_for_dispatch`, `in_route`
   - Pomija `accepted`, mimo że w projekcie aktywne statusy POS są zdefiniowane centralnie w `recordLifecycle.ts` jako:
     - `submitted`, `accepted`, `ready_for_dispatch`, `in_route`
   - Dodatkowo KPI nie filtruje po lifecycle tak samo jak widok admina, więc może rozjeżdżać się z listą zamówień.

---

## Co wdrożyć

### 1. Dodać adminowi możliwość usuwania lokalizacji
Wdrożę akcję `Usuń` przy lokalizacji w panelu admina.

#### Zachowanie
- akcja dostępna tylko dla admina,
- przed usunięciem pojawi się dialog potwierdzenia,
- usunięcie będzie **bezpieczne**:
  - jeśli lokalizacja jest używana operacyjnie, system zablokuje usunięcie i pokaże czytelny powód,
  - jeśli nie ma zależności, lokalizacja zostanie usunięta.

#### Kontrola bezpieczeństwa
Przed usunięciem trzeba sprawdzić powiązania z danymi operacyjnymi, np.:
- `pos_requests`
- `pos_inventories`
- `delivery_points`
- `inventory_moves` jako `from_location` / `to_location`
- `transfer_orders`
- `point_employees`
- ewentualne inne rekordy powiązane po `location_id`

Jeśli lokalizacja była już używana, plan wdrożenia będzie:
- **blokować hard delete**
- zwracać komunikat typu: „Nie można usunąć lokalizacji, ponieważ ma historię operacyjną”.

To jest bezpieczniejsze niż fizyczne kasowanie miejsca, które już występuje w ledgerze i historii dostaw.

### 2. Zamienić „Szczegóły lokalizacji” z toastu na pełny widok szczegółowy
Zamiast krótkiego toastu dodam pełny widok szczegółów lokalizacji w sheet/modal.

#### Ten widok pokaże:
- nazwę, typ, adres,
- lidera i pracowników,
- aktualny stan,
- aktualną konfigurację lokalizacji,
- metryki od początku roku.

#### Sekcje szczegółów
1. **Podsumowanie**
   - typ lokalizacji,
   - stan bieżący,
   - lider,
   - liczba pracowników.

2. **Zamówienia od początku roku**
   - łączna liczba zamówień od 1 stycznia bieżącego roku,
   - dla POS: liczba zapotrzebowań POS,
   - dla B2B: liczba zamówień B2B przypisanych do tej lokalizacji,
   - ewentualnie rozdzielenie na „liczba zamówień” i „łączna liczba sztuk”.

3. **Sprzedaż lodów per kategoria od początku roku**
   - agregacja sprzedaży na podstawie `inventory_moves` typu `sale`,
   - zmapowanie partii do smaku, a smaku do kategorii,
   - pokazanie tabeli/listy:
     - `Klasyczne`
     - inne kategorie obecne w katalogu
     - suma sztuk sprzedanych od początku roku.

4. **Aktualna konfiguracja**
   - typ lokalizacji,
   - adres,
   - leader / owner,
   - dla POS:
     - `display_capacity`
     - `freezer_capacity`
     - `has_display_case`
     - `has_pos_freezer`
   - dla B2B:
     - powiązany klient / leader,
   - dla innych typów:
     - najważniejsze pola konfiguracyjne dostępne obecnie w `pos_locations`.

### 3. Rozszerzyć hook danych lokalizacji
Przebuduję `useAdminLocationDetails()` albo dodam osobny hook detailowy, żeby zwracał dane gotowe do widoku szczegółowego.

#### Nowe agregaty
- `ordersCountYtd`
- `orderedUnitsYtd`
- `soldUnitsYtd`
- `soldByCategoryYtd`
- `configuration`

#### Zakres czasowy
„Od początku roku” będzie liczony dynamicznie:
- od `1 stycznia` bieżącego roku
- do `teraz`

### 4. Uporządkować definicję „POS Aktywne” w KPI
Naprawię `useAdminKPIs()` tak, aby `POS Aktywne` było liczone zgodnie z tą samą logiką co reszta systemu.

#### Zmiana
Zamiast ręcznej listy statusów:
- wykorzystać centralne `ACTIVE_POS_STATUSES` z `src/lib/recordLifecycle.ts`
- liczyć tylko rekordy operacyjne, czyli niearchiwalne:
  - `archived_at IS NULL`
  - `status IN ACTIVE_POS_STATUSES`

Dzięki temu licznik na pulpicie będzie zgodny z:
- zakładką `Zapotrzebowania POS`,
- filtrem `Aktywne`,
- rzeczywistą liczbą aktywnych zamówień POS.

### 5. Zsynchronizować odświeżanie danych admina
Po zmianach danych lokalizacji i zamówień trzeba odświeżać:
- `admin-locations`
- `admin-location-details`
- `admin-kpis`
- `admin-pos-orders`
- ewentualnie `admin-pos-overview`

Tak, żeby panel zarządzania nie pokazywał starych wartości po operacjach.

---

## Pliki do zmiany

### Frontend
- `src/pages/AdminDashboard.tsx`
- `src/components/admin/LocationsList.tsx`
- nowy komponent szczegółów lokalizacji, np.:
  - `src/components/admin/AdminLocationDetailSheet.tsx`
- `src/hooks/useAdmin.ts`
- `src/hooks/useAdminLocationDetails.ts`
- opcjonalnie:
  - `src/types/admin.ts`
  - `src/lib/recordLifecycle.ts`

### Backend / baza
Jeśli okaże się potrzebne lepsze i bezpieczniejsze sprawdzenie zależności przy usuwaniu:
- migracja z funkcją RPC typu:
  - `delete_location_if_unused(_location_id uuid)`
albo
  - `can_delete_location(_location_id uuid)`

To pozwoli wymusić reguły bezpieczeństwa po stronie bazy, a nie tylko w UI.

---

## Acceptance criteria

- admin widzi przy lokalizacji akcję `Usuń`
- usunięcie lokalizacji działa tylko wtedy, gdy lokalizacja nie ma historii operacyjnej
- jeśli lokalizacja ma powiązane dane, system blokuje usunięcie i wyjaśnia dlaczego
- kliknięcie `Szczegóły lokalizacji` otwiera pełny widok szczegółów, a nie toast
- szczegóły lokalizacji pokazują:
  - łączną ilość zamówień od początku roku
  - łączną ilość sprzedanych lodów z każdej kategorii od początku roku
  - aktualną konfigurację lokalizacji
- KPI `POS Aktywne` pokazuje bieżącą liczbę aktywnych zamówień POS i zgadza się z listą w zakładce POS
- dane admina odświeżają się spójnie po zmianach

---

## Po wdrożeniu — efekt biznesowy

- admin będzie mógł porządkować lokalizacje bez ryzyka usunięcia miejsca, które ma już historię operacyjną,
- szczegóły lokalizacji staną się realnym narzędziem analitycznym, a nie tylko krótkim podglądem,
- pulpit zarządzania będzie pokazywał aktualne wartości, szczególnie dla aktywnych zamówień POS.

---

## Szczegóły techniczne

```text
Problem KPI dziś:
POS Aktywne = submitted + ready_for_dispatch + in_route

Powinno być:
POS Aktywne = archived_at IS NULL + status IN ACTIVE_POS_STATUSES
ACTIVE_POS_STATUSES = [submitted, accepted, ready_for_dispatch, in_route]
```

```text
Szczegóły lokalizacji — źródła danych:
- zamówienia YTD:
  - POS: pos_requests
  - B2B: b2b_orders / b2b_order_items mapowane do lokalizacji
- sprzedaż YTD per kategoria:
  - inventory_moves(type='sale')
  - production_batches -> flavors(category)
- konfiguracja:
  - pos_locations + leader/profile
```

```text
Usuwanie lokalizacji:
1. klik "Usuń"
2. preflight check zależności
3a. brak zależności -> delete
3b. są zależności -> blokada + komunikat
```
