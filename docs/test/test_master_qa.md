# TEST MASTER QA — Lodowato CraftOS

**Data testu**: 2026-04-15  
**Wersja**: V1.2 MVP  
**Metoda**: Analiza statyczna kodu + weryfikacja danych w bazie  
**Tester**: Lovable AI

---

## 1. CELE TESTU

Zweryfikowano:

- ✅ Spójność danych (ledger INSERT-ONLY, stany magazynowe)
- ✅ Integralność stanów magazynowych (current_stock view vs rzeczywistość)
- ✅ Poprawność logiki biznesowej (flow produkcja → B2B/POS → logistyka → dostawa)
- ✅ Odporność na równoległe operacje (race conditions, overbooking)
- ✅ Jakość UX (intuicyjność, responsywność)
- ✅ Gotowość do wdrożenia

---

## 2. METRYKI

### Metryki systemowe

| Metryka | Wartość |
|---------|--------|
| Błędy CRITICAL | 3 |
| Błędy HIGH | 4 |
| Błędy MEDIUM | 4 |
| Błędy LOW | 2 |
| **Total** | **13** |

### Metryki operacyjne

| Metryka | Wartość |
|---------|--------|
| Operacje magazynowe (typy w enum) | 6 (production, transfer, sale, correction, loss, return) |
| Operacje bez wpisu w ledgerze | 0* |
| Operacje z błędnym typem w ledgerze | ~wszystkie dispatch/delivery (używają `transfer`) |
| Próby operacji nielegalnych (ujemne stany) | Brak walidacji — zawsze dozwolone |
| Dane w limbo (zaginione) | 10 szt. (Czarna Porzeczka) |

*\* Każda operacja tworzy wpis, ale typ `transfer` jest nadużywany*

### Metryki wydajności logicznej

| Metryka | Wartość |
|---------|--------|
| Potencjalne race conditions | 2 (BUG-017, BUG-021) |
| Duplikacja operacji | 1 (BUG-025 — podwójna inwentaryzacja POS) |
| Konflikty równoległe (zidentyfikowane) | 2 |

### Metryki UX

| Metryka | Wartość |
|---------|--------|
| Kroki: produkcja FULL batch | 3 (wybierz smak → ilość → zapisz) ✅ |
| Kroki: zamówienie B2B | 4 (katalog → koszyk → data → złóż) ✅ |
| Kroki: inwentaryzacja POS | 3 (sekcje → ilości → wyślij) ✅ |
| Kroki: kompletacja logistyka | 5 (wybierz → batch → ilość → załaduj → przypisz) ✅ |
| Miejsca nieintuicyjne | 2 (BUG-024: logistyk nie widzi smaków POS; BUG-027: brak batch_type) |
| Błędy UI prowadzące do błędów użytkownika | 1 (BUG-025: podwójna inwentaryzacja) |

---

## 3. TEST FLOW (END TO END)

### Produkcja

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Dodaj batch FULL | ✅ | Tworzy `production_batches` + `inventory_moves` (type=production, to_location=mroźnia) |
| Dodaj batch LEFTOVER | ✅ | batch_type='leftover' poprawnie zapisany |
| Sprawdź ledger | ✅ | INSERT-ONLY zachowany, move z poprawnym batch_type |
| Dojrzewanie (<24h) | ✅ | Filtr w B2B poprawnie ukrywa młode batche |

### Admin

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Ustaw B2B visibility | ✅ | `flavors.is_b2b_available` + `b2b_visible_qty` działają |
| Zarządzaj lokalizacjami | ✅ | CRUD na `pos_locations` |
| Zarządzaj użytkownikami | ✅ | Edge function `admin-users` |

### B2B

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Złóż zamówienie | ✅ | `b2b_orders` + `b2b_order_items` + `b2b_reservations` |
| Sprawdź rezerwację | ⚠️ | Rezerwacja działa, ale nie zwalnia się przy `in_route` (BUG-018) |
| Potwierdź odbiór | ⚠️ | Heurystyczne matching (BUG-026), RLS fix BUG-015 applied |

### POS

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Wykonaj inwentaryzację | ✅ | Tworzy `pos_inventories` + items + shortage_results |
| Generowanie braków | ✅ | `pos_request_shortage_items` poprawnie obliczone |
| Podwójna inwentaryzacja | ⚠️ | Brak walidacji (BUG-025) |

### Logistyka

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Kompletuj B2B | ✅ | `useDispatchToVehicle` tworzy moves mroźnia→truck |
| Kompletuj POS | ✅ | `POSOrderResolver` rozwiązuje shortage_items na konkretne smaki |
| Przypisz kierowcę | ⚠️ | Race condition przy transferze (BUG-021) |

### Transport

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Załaduj auto | ✅ | Stany truck poprawne |
| Dostarcz | ❌ | Towar → NULL (limbo) zamiast do lokalizacji (BUG-016) |

### Walidacja końcowa

| Krok | Wynik | Uwagi |
|------|-------|-------|
| Stany magazynowe spójne | ❌ | 10 szt. zaginęło (BUG-016) |
| Ledger kompletny | ⚠️ | Wszystkie moves istnieją, ale typy niedokładne (BUG-019, BUG-020) |

---

## 4. BUGI

### CRITICAL

---

#### BUG-016: Towary giną w limbo po dostawie kierowcy

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-016 |
| **SEVERITY** | CRITICAL |
| **MODULE** | Logistics / Delivery |
| **DESCRIPTION** | `useConfirmDelivery` tworzy `inventory_moves` z `to_location=NULL`. Towar znika z systemu do momentu potwierdzenia przez odbiorcę (`useConfirmReceipt`). Jeśli odbiorca nie potwierdzi, towar jest trwale stracony. |
| **EXPECTED** | Towar powinien być przeniesiony bezpośrednio do lokalizacji docelowej lub do tymczasowej lokalizacji "in-transit" z pełną audytowalnością. |
| **ACTUAL** | Move: `from_location=truckId, to_location=NULL, type='transfer'`. Towar znika z `current_stock`. |
| **STEPS** | 1. Logistyk kompletuje zamówienie B2B → załadunek na truck ✅ 2. Kierowca potwierdza dostawę → move truck→NULL 3. `current_stock` nie pokazuje towaru nigdzie 4. Odbiorca musi potwierdzić aby move NULL→destination został stworzony |
| **IMPACT** | 10 szt. Czarnej Porzeczki zaginęło w systemie. Każda dostawa bez potwierdzenia odbiorcy = trwała utrata towaru w ledgerze. |

---

#### BUG-017: Brak ochrony przed ujemnymi stanami magazynowymi (race condition)

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-017 |
| **SEVERITY** | CRITICAL |
| **MODULE** | Logistics / Inventory |
| **DESCRIPTION** | `current_stock` to widok SQL (VIEW), nie tabela — brak constraintów. Walidacja ilości odbywa się po stronie klienta (React Query cache, staleTime=30s). Dwa logistycy mogą jednocześnie załadować ten sam towar. |
| **EXPECTED** | Walidacja na poziomie bazy danych: trigger lub funkcja `SECURITY DEFINER` sprawdzająca dostępność przed INSERT do `inventory_moves`. |
| **ACTUAL** | Brak jakiejkolwiek walidacji server-side. Client-side sprawdza cache który może być nieaktualny. |
| **STEPS** | 1. Logistyk A otwiera widok kompletacji, widzi 10 szt. smaku X 2. Logistyk B otwiera ten sam widok, widzi te same 10 szt. 3. A kompletuje 10 szt. → move created 4. B kompletuje 10 szt. → move created (brak walidacji) 5. current_stock pokazuje -10 szt. |
| **IMPACT** | Ujemne stany magazynowe. Wydanie towaru którego fizycznie nie ma. Rozbieżność system vs rzeczywistość. |

---

#### BUG-018: Rezerwacje B2B nie zwalniają się przy statusie `in_route`

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-018 |
| **SEVERITY** | CRITICAL |
| **MODULE** | B2B / Reservations |
| **DESCRIPTION** | Trigger `deactivate_reservations_on_order_status` reaguje na statusy: `delivered, partial, rejected, cancelled`. Status `in_route` nie jest obsłużony. Towar jest fizycznie wydany z mroźni (move mroźnia→truck), ale rezerwacja nadal obciąża `b2b_visible_qty`. |
| **EXPECTED** | Rezerwacja powinna być dezaktywowana przy `in_route` — towar jest już fizycznie wydany. |
| **ACTUAL** | Rezerwacja aktywna od `submitted` aż do `delivered`. Przy transporcie trwającym godziny/dni: inni klienci B2B widzą mniej dostępnego towaru. |
| **STEPS** | 1. Klient B2B składa zamówienie na 10 szt. smaku X → rezerwacja active=true 2. Admin akceptuje 3. Logistyk kompletuje i ładuje na truck → status=in_route 4. Rezerwacja nadal active=true 5. Inny klient widzi b2b_visible_qty pomniejszone o 10 (choć towar jest już na truck) |
| **IMPACT** | Fałszywe ograniczenie dostępności B2B. Klienci nie mogą zamawiać towaru który jest de facto dostępny. |

---

### HIGH

---

#### BUG-019: Brak dedykowanych typów move w enum (dispatch/delivery)

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-019 |
| **SEVERITY** | HIGH |
| **MODULE** | Ledger / Inventory |
| **DESCRIPTION** | Enum `inventory_move_type` zawiera 6 typów: production, transfer, sale, correction, loss, return. System używa `transfer` dla: mroźnia→truck (dispatch), truck→NULL (delivery), NULL→POS (receipt). Brak możliwości audytu po typie operacji. |
| **EXPECTED** | Osobne typy: `dispatch` (mroźnia→truck), `delivery` (truck→destination). |
| **ACTUAL** | Wszystko = `transfer`. Rozróżnienie możliwe tylko po `notes` (tekst). |
| **STEPS** | 1. Skompletuj zamówienie B2B → move type='transfer' 2. Dostarcz → move type='transfer' 3. Próba audytu: SELECT * FROM inventory_moves WHERE type='transfer' → zwraca mix operacji |
| **IMPACT** | Utrudniony audyt. Brak możliwości automatycznego raportowania per typ operacji. |

---

#### BUG-020: POS kompletacja zapisuje błędny batch_type w ledgerze

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-020 |
| **SEVERITY** | HIGH |
| **MODULE** | Logistics / POS |
| **DESCRIPTION** | `useDispatchToVehicle` nie ustawia `batch_type` w INSERT do `inventory_moves`. Kolumna ma DEFAULT 'full'. Jeśli kompletowane są resztki (LEFTOVER), ledger zapisuje 'full'. |
| **EXPECTED** | `batch_type` w move powinien odpowiadać typowi batcha (`full` lub `leftover`). |
| **ACTUAL** | Zawsze `full` (DEFAULT). Widok `current_stock` poprawnie bierze batch_type z produkcyjnego move, ale sam ledger jest niedokładny. |
| **STEPS** | 1. Wyprodukuj batch LEFTOVER 2. Skompletuj go na truck 3. Sprawdź `inventory_moves` → batch_type='full' zamiast 'leftover' |
| **IMPACT** | Niedokładne dane w ledgerze. Problemy przy audycie i raportowaniu. |

---

#### BUG-021: Race condition w useAssignToDriver — transfer + lookup

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-021 |
| **SEVERITY** | HIGH |
| **MODULE** | Logistics |
| **DESCRIPTION** | `useAssignToDriver` (linie 564-591) tworzy `inventory_moves` logistyk→kierowca, a następnie (linie 624-658) szuka batche na trucku kierowcy. Widok `current_stock` jest materializowany w momencie zapytania — nowo wstawione moves mogą nie być jeszcze widoczne. |
| **EXPECTED** | Operacja powinna być atomowa: transfer + lookup w jednej transakcji lub z explicit refresh. |
| **ACTUAL** | Sekwencyjne operacje bez gwarancji spójności. Delivery_items mogą nie znaleźć batchy. |
| **STEPS** | 1. Logistyk przypisuje zamówienie do innego kierowcy 2. System tworzy moves logistyk_truck→driver_truck 3. System szuka batchy na driver_truck → `current_stock` jeszcze nie odświeżony 4. delivery_items mogą mieć brakujące batch_id |
| **IMPACT** | Niekompletne delivery_items. Kierowca widzi dostawę bez przypisanych batch. |

---

#### BUG-022: Admin edit B2B order — DELETE+INSERT bez transakcji

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-022 |
| **SEVERITY** | HIGH |
| **MODULE** | Admin / B2B |
| **DESCRIPTION** | `useUpdateB2BOrderItems` wykonuje DELETE na `b2b_order_items` i `b2b_reservations`, a następnie INSERT nowych. Brak transakcji — jeśli INSERT się nie powiedzie po DELETE, zamówienie traci pozycje. |
| **EXPECTED** | Operacja w transakcji (RPC/edge function) lub UPDATE zamiast DELETE+INSERT. |
| **ACTUAL** | Sekwencyjne DELETE → INSERT. Brak rollback przy błędzie. |
| **STEPS** | 1. Admin edytuje zamówienie B2B 2. DELETE all items → sukces 3. INSERT new items → błąd (np. sieciowy) 4. Zamówienie bez pozycji |
| **IMPACT** | Utrata danych zamówienia. Klient widzi puste zamówienie. |

---

### MEDIUM

---

#### BUG-023: Zakładka "Moja Trasa" pokazuje tylko dostawy przypisane do zalogowanego

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-023 |
| **SEVERITY** | MEDIUM |
| **MODULE** | Logistics / UI |
| **DESCRIPTION** | Po merge ról logistyka+kierowca, `useDriverDeliveries` filtruje po `driver_id = auth.uid()`. Logistyk widzi tylko swoje dostawy, nie dostawy podległych kierowców. |
| **EXPECTED** | Logistyk powinien widzieć wszystkie aktywne dostawy (swoich kierowców). |
| **ACTUAL** | Widzi tylko dostawy gdzie `driver_id = swój uid`. |
| **STEPS** | 1. Logistyk A przypisuje dostawę kierowcy B 2. Logistyk A otwiera "Moja Trasa" 3. Nie widzi dostawy kierowcy B |
| **IMPACT** | Logistyk nie ma pełnego obrazu tras. Musi logować się jako kierowca aby zobaczyć jego dostawy. |

---

#### BUG-024: POS inwentaryzacja nie tworzy pos_request_items

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-024 |
| **SEVERITY** | MEDIUM |
| **MODULE** | POS / Logistics |
| **DESCRIPTION** | `useSubmitInventory` tworzy `pos_request_shortage_items` (typ braku + ilość) ale nie `pos_request_items` (konkretne smaki). Logistyk w widoku zamówień POS nie widzi jakie smaki są potrzebne — musi je wybrać ręcznie w `POSOrderResolver`. |
| **EXPECTED** | Braki powinny być przetłumaczone na konkretne smaki już przy inwentaryzacji, lub logistyk powinien mieć jasny widok. |
| **ACTUAL** | Logistyk widzi: "Owocowe: 5 szt.", "cream: 3 szt." — ale nie wie jakie konkretne smaki. |
| **STEPS** | 1. POS leader wykonuje inwentaryzację 2. System generuje shortage_items: {shortage_type: 'category', reference_key: 'Owocowe', quantity: 5} 3. Logistyk otwiera zamówienia POS 4. Widzi tylko kategorie, nie smaki |
| **IMPACT** | Dodatkowy krok dla logistyka. Możliwość błędnego wyboru smaków. |

---

#### BUG-025: Brak walidacji podwójnej inwentaryzacji POS w tym samym dniu

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-025 |
| **SEVERITY** | MEDIUM |
| **MODULE** | POS |
| **DESCRIPTION** | POS leader może wykonać nieograniczoną liczbę inwentaryzacji dziennie. Każda tworzy nowy `pos_request` z brakami. |
| **EXPECTED** | Walidacja: max 1 inwentaryzacja dziennie, lub nadpisanie poprzedniej, lub ostrzeżenie. |
| **ACTUAL** | Brak limitu. Duplikacja zapotrzebowań. |
| **STEPS** | 1. POS leader wykonuje inwentaryzację o 10:00 → request #1 2. POS leader wykonuje inwentaryzację o 14:00 → request #2 3. Logistyk widzi 2 zapotrzebowania z tego samego POS |
| **IMPACT** | Podwójne kompletowanie. Nadmiar towaru na POS. |

---

#### BUG-026: Confirm receipt matching heurystyczne

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-026 |
| **SEVERITY** | MEDIUM |
| **MODULE** | B2B / Delivery |
| **DESCRIPTION** | `useConfirmReceipt` szuka "most recent b2b_order with status in_route by client_id". Przy wielu zamówieniach od tego samego klienta — zły order może być oznaczony jako delivered. |
| **EXPECTED** | Confirm receipt powinien być powiązany z konkretnym `delivery_point` → `transfer_order` → `b2b_order`. |
| **ACTUAL** | Heurystyczne matching po client_id + status. |
| **STEPS** | 1. Klient B2B ma 2 zamówienia in_route 2. Kierowca dostarcza zamówienie #1 3. Klient potwierdza odbiór 4. System oznacza zamówienie #2 jako delivered (nowsze `updated_at`) |
| **IMPACT** | Błędne statusy zamówień. Klient widzi "dostarczone" dla zamówienia które jeszcze nie dotarło. |

---

### LOW

---

#### BUG-027: Brak informacji o batch_type w widoku dispatchu B2B

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-027 |
| **SEVERITY** | LOW |
| **MODULE** | Logistics / UI |
| **DESCRIPTION** | Logistyk nie widzi czy batch jest FULL czy LEFTOVER w widoku kompletacji B2B. Informacja dostępna dopiero w `POSOrderResolver`. |
| **EXPECTED** | Badge "FULL" / "RESZTKA" przy każdym batchu. |
| **ACTUAL** | Brak oznaczenia. |
| **STEPS** | 1. Otwórz widok kompletacji B2B 2. Wybierz smak → lista batch 3. Brak info o typie |
| **IMPACT** | Kosmetyczny. Logistyk może nieświadomie wydać resztki zamiast pełnych. |

---

#### BUG-028: Anulowane zamówienia B2B ukrywane po 10 minutach

| Pole | Wartość |
|------|---------|
| **BUG_ID** | BUG-028 |
| **SEVERITY** | LOW |
| **MODULE** | B2B / UI |
| **DESCRIPTION** | `useB2BOrders` filtruje `cancelled` starsze niż 10 min. Klient traci dostęp do historii anulowanych zamówień. |
| **EXPECTED** | Ukrywanie z aktywnej listy, ale dostępne w sekcji "Historia". |
| **ACTUAL** | Całkowite ukrycie po 10 min. |
| **STEPS** | 1. Klient składa zamówienie 2. Klient anuluje 3. Po 10 min zamówienie znika z listy 4. Brak sekcji "Historia" |
| **IMPACT** | Utrata widoczności historii. Klient nie może sprawdzić co anulował. |

---

## 5. SYMULACJA RUCHU I KONFLIKTÓW

### Scenariusz 1: Równoległe zamówienia B2B (5 klientów)

| Aspekt | Wynik |
|--------|-------|
| Rezerwacje | ✅ Każdy klient tworzy osobną rezerwację |
| Overbooking | ⚠️ Możliwy — `b2b_visible_qty` aktualizowany z opóźnieniem (React Query cache) |
| Race condition | ⚠️ BUG-017 — brak server-side validation |

### Scenariusz 2: Edycja i anulowanie zamówień

| Aspekt | Wynik |
|--------|-------|
| Anulowanie | ✅ Trigger zwalnia rezerwację |
| Edycja (admin) | ⚠️ BUG-022 — DELETE+INSERT bez transakcji |
| Jednoczesne anulowanie + kompletacja | ❌ Brak blokady — logistyk może kompletować anulowane zamówienie |

### Scenariusz 3: Produkcja w trakcie zamówień

| Aspekt | Wynik |
|--------|-------|
| Nowy batch pojawia się w mroźni | ✅ `current_stock` odświeża się |
| Dojrzewanie blokuje B2B | ✅ Filtr <24h działa |
| Równoległa produkcja + kompletacja | ✅ Niezależne operacje |

### Scenariusz 4: Równoległa kompletacja (2 logistyków)

| Aspekt | Wynik |
|--------|-------|
| Ten sam batch | ❌ BUG-017 — obaj mogą załadować |
| Różne batche | ✅ Brak konfliktu |
| current_stock po obu operacjach | ❌ Może być ujemny |

### Scenariusz 5: Równoległe dostawy (2 kierowców)

| Aspekt | Wynik |
|--------|-------|
| Osobne delivery_points | ✅ Niezależne |
| Potwierdzenie odbioru | ⚠️ BUG-026 — heurystyczne matching |

---

## 6. EDGE CASES

| Edge Case | Wynik | Bug |
|-----------|-------|-----|
| Podwójne kliknięcie zamówienia B2B | ⚠️ React Query deduplikacja chroni, ale brak debounce na UI | — |
| Jednoczesne anulowanie + kompletacja | ❌ Brak blokady | BUG-017 |
| Podwójna dostawa do tego samego klienta | ⚠️ Heurystyczne matching | BUG-026 |
| Podwójny zwrot tego samego towaru | ⚠️ Brak walidacji — logistyk może zwrócić więcej niż ma | BUG-017 |
| Podwójna inwentaryzacja POS | ❌ Duplikacja zapotrzebowań | BUG-025 |
| Batch zablokowany (QC) w trakcie kompletacji | ✅ current_stock filtruje batch_status=active |
| Zamówienie na smak bez batchy | ✅ Logistyk nie widzi batchy do wydania |

---

## 7. RAPORT KOŃCOWY

### 7.1 Summary

System Lodowato CraftOS V1.2 MVP implementuje kompletny flow operacyjny: produkcja → magazyn → B2B/POS zamówienia → logistyka → dostawa. Architektura ledger INSERT-ONLY jest poprawnie zaimplementowana. Jednakże wykryto **3 błędy krytyczne** które uniemożliwiają bezpieczne wdrożenie produkcyjne.

### 7.2 Metrics Summary

| Kategoria | Wartość |
|-----------|--------|
| **Błędy Total** | 13 |
| CRITICAL | 3 |
| HIGH | 4 |
| MEDIUM | 4 |
| LOW | 2 |
| Race conditions | 2 |
| Dane w limbo | 10 szt. |
| Operacje bez ledger entry | 0 |
| Operacje z błędnym typem | ~wszystkie dispatch/delivery |

### 7.3 Critical Bugs

1. **BUG-016**: Towary giną w limbo po dostawie (to_location=NULL)
2. **BUG-017**: Brak ochrony przed ujemnymi stanami (race condition)
3. **BUG-018**: Rezerwacje B2B nie zwalniają się przy in_route

### 7.4 High Bugs

1. **BUG-019**: Brak dedykowanych typów move (dispatch/delivery)
2. **BUG-020**: Błędny batch_type w ledgerze przy kompletacji POS
3. **BUG-021**: Race condition w useAssignToDriver
4. **BUG-022**: DELETE+INSERT bez transakcji w edycji B2B

### 7.5 Medium Bugs

1. **BUG-023**: Logistyk nie widzi dostaw podległych kierowców
2. **BUG-024**: POS inwentaryzacja nie tworzy pos_request_items
3. **BUG-025**: Brak walidacji podwójnej inwentaryzacji POS
4. **BUG-026**: Heurystyczne matching przy confirm receipt

### 7.6 Low Bugs

1. **BUG-027**: Brak batch_type w widoku dispatchu B2B
2. **BUG-028**: Anulowane zamówienia B2B ukrywane po 10 min

### 7.7 Flow Issues

- Delivery flow: towar przechodzi przez "limbo" (NULL location) — wymagany redesign
- POS shortage → logistics: brak tłumaczenia kategorii na smaki przed kompletacją
- B2B receipt confirmation: brak powiązania delivery_point → b2b_order

### 7.8 Concurrency Issues

- **Brak mechanizmu blokady** na poziomie bazy danych dla operacji magazynowych
- **current_stock** jest VIEW, nie tabela — nie może mieć constraintów
- Rozwiązanie: trigger walidacyjny na INSERT do `inventory_moves` lub RPC z `SELECT FOR UPDATE`

### 7.9 UX Issues

- Logistyk nie widzi batch_type (FULL/LEFTOVER) przy kompletacji B2B
- POS leader może tworzyć duplikaty inwentaryzacji
- Anulowane zamówienia znikają z widoku klienta B2B

### 7.10 Recommendations

#### Priorytet 1 (przed wdrożeniem)

1. **FIX BUG-016**: Zmienić delivery flow — move truck→destination bezpośrednio, z osobnym statusem "oczekuje potwierdzenia" na delivery_point (nie na inventory)
2. **FIX BUG-017**: Dodać trigger walidacyjny na `inventory_moves` sprawdzający dostępność przed INSERT, lub RPC z `SELECT FOR UPDATE`
3. **FIX BUG-018**: Dodać `in_route` do listy statusów w trigger `deactivate_reservations_on_order_status`

#### Priorytet 2 (przed pełnym rollout)

4. **FIX BUG-019**: Rozszerzyć enum `inventory_move_type` o `dispatch` i `delivery`
5. **FIX BUG-020**: Przekazywać `batch_type` z batcha do move przy kompletacji
6. **FIX BUG-021**: Refaktor `useAssignToDriver` na RPC/edge function z transakcją
7. **FIX BUG-022**: Refaktor edycji B2B na RPC z transakcją

#### Priorytet 3 (ulepszenia)

8. **FIX BUG-023**: Dodać widok "wszystkie trasy" dla logistyka
9. **FIX BUG-024**: Tłumaczyć shortage_items na request_items przy inwentaryzacji
10. **FIX BUG-025**: Walidacja max 1 inwentaryzacja POS dziennie
11. **FIX BUG-026**: Powiązać confirm receipt z delivery_point zamiast heurystycznego matching
12. **FIX BUG-027**: Dodać badge batch_type w UI
13. **FIX BUG-028**: Sekcja "Historia" dla anulowanych zamówień B2B

---

## 8. FINALNA OCENA

### Czy system nadaje się do wdrożenia produkcyjnego?

# ❌ NIE

### Uzasadnienie

1. **Towary mogą znikać z systemu** (BUG-016) — każda dostawa bez potwierdzenia odbiorcy = trwała utrata towaru w ledgerze. Dla firmy produkującej lody to bezpośrednia strata finansowa i brak możliwości śledzenia produktu.

2. **Brak ochrony przed równoległymi operacjami** (BUG-017) — dwa logistycy mogą jednocześnie wydać ten sam towar. System może pokazywać ujemne stany magazynowe. W środowisku produkcyjnym z wieloma użytkownikami to gwarantowany problem.

3. **Rezerwacje blokują dostępność podczas transportu** (BUG-018) — klienci B2B widzą fałszywie zaniżoną dostępność. Prowadzi do utraty zamówień i niezadowolenia klientów.

### Warunki dopuszczenia do wdrożenia

Po naprawie BUG-016, BUG-017 i BUG-018 system może być wdrożony w trybie **pilotażowym** (1 logistyk, 1-2 POS, 2-3 klientów B2B) z monitoringiem. Pełny rollout wymaga dodatkowo naprawy bugów HIGH (BUG-019 do BUG-022).

---

*Koniec raportu*
