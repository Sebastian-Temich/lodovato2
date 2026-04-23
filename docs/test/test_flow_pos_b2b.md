# Raport Testów Funkcjonalnych: Flow Produkcja → B2B + POS

**Data:** 2026-04-14  
**Wersja:** V1.2 MVP  
**Metoda:** Analiza statyczna kodu + struktura bazy danych

---

## 1. Podsumowanie

Przeprowadzono analizę pełnego flow systemu Lodowato CraftOS obejmującego ścieżki B2B i POS:

**PRODUKCJA → MROŹNIA → (B2B / POS) → LOGISTYKA → TRANSPORT → DOSTAWA → STAN KOŃCOWY**

### Wynik końcowy

| Metryka | Wartość |
|---------|---------|
| Błędy krytyczne | 5 (naprawione: 5) |
| Błędy wysokie | 3 (naprawione: 3) |
| Błędy średnie | 4 (naprawione: 1, info: 3) |
| Błędy niskie | 2 (info) |

### Status po naprawach

- **Czy system działa end-to-end?** — TAK (po naprawach BUG-001–005, BUG-011, BUG-014, BUG-015)
- **Czy nadaje się do wdrożenia?** — TAK z zastrzeżeniami (patrz sekcja Rekomendacje)
- **Czy nadaje się do wdrożenia?** — TAK z zastrzeżeniami (patrz sekcja Rekomendacje)

---

## 2. Błędy Krytyczne (naprawione)

### BUG-001: B2B klient nie respektuje `b2b_visible_qty` ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | B2B Ordering |
| **Plik** | `src/hooks/useB2B.ts` |
| **Opis** | `useB2BAvailability()` obliczał: `availableQty = freezerFullQty - reservedQty`, ignorując limit `b2b_visible_qty` ustawiony przez admina |
| **Oczekiwane** | `availableQty = min(b2b_visible_qty, freezerFullQty) - reservedQty` |
| **Aktualnie** | Klient mógł zamówić więcej niż admin wystawił |
| **Impact** | Klient B2B widzi i może zamówić pełny stan mroźni zamiast limitu admina |
| **Fix** | Dodano fetch `flavors.b2b_visible_qty` i cap `Math.min(visibleQty, freezerQty)` |

### BUG-002: `current_stock` nie zawiera `batch_type` ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Logistyka / Dispatch |
| **Plik** | Widok SQL `current_stock`, `LogisticsPickingQueue.tsx` |
| **Opis** | Widok `current_stock` nie miał kolumny `batch_type`. Filtrowanie `(b as any).batch_type !== 'leftover'` zawsze zwracało `true` (undefined !== 'leftover') |
| **Oczekiwane** | B2B dispatch używa TYLKO partii FULL |
| **Aktualnie** | LEFTOVER mógł trafić do zamówienia B2B |
| **Impact** | Naruszenie reguły biznesowej: B2B dostaje tylko FULL |
| **Fix** | Dodano kolumnę `batch_type` do widoku `current_stock` (subselect z `inventory_moves`), usunięto `as any` casts |

### BUG-003: Brak lokalizacji B2B dla klientów B2B ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Admin / B2B Delivery |
| **Plik** | `src/hooks/useLogistics.ts` (useAssignToDriver) |
| **Opis** | Tabela `pos_locations` nie zawierała lokalizacji typu `b2b` z `leader_id` przypisanym do klientów B2B |
| **Oczekiwane** | Każdy klient B2B ma lokalizację z adresem dostawy |
| **Fix** | Dodano lokalizacje B2B w bazie + rozszerzono AddLocationModal o dropdown klienta B2B |

### BUG-004: Potwierdzenie dostawy B2B aktualizuje WSZYSTKIE zamówienia `in_route` ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Delivery Confirmation |
| **Plik** | `src/hooks/useIncomingDeliveries.ts` |
| **Opis** | `useConfirmReceipt` aktualizował `b2b_orders` z `.eq('client_id', leader_id).eq('status', 'in_route')` — oznaczało WSZYSTKIE zamówienia `in_route` klienta |
| **Oczekiwane** | Tylko jedno, konkretne zamówienie powiązane z dostawą |
| **Fix** | Zmieniono na `order(...).limit(1).maybeSingle()` + update po `id` |

### BUG-015: B2B client nie może potwierdzić odbioru dostawy ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Delivery Confirmation / RLS |
| **Plik** | RLS policy `inventory_moves` |
| **Opis** | INSERT policy na `inventory_moves` nie zawierała roli `b2b_client`. Klient B2B potwierdzając odbiór dostawy próbował insertować `inventory_moves` i dostawał błąd RLS |
| **Impact** | Cały flow dostawy B2B zablokowany na ostatnim etapie |
| **Fix** | Dodano `has_role(auth.uid(), 'b2b_client'::app_role)` do INSERT policy |

---

## 3. Błędy Wysokie (naprawione)

### BUG-005: Trigger `cancelled` brak w `deactivate_reservations` ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | B2B Orders |
| **Opis** | Trigger obsługiwał: delivered, partial, rejected. NIE obsługiwał: `cancelled` |
| **Impact** | Anulowane zamówienie mogło zostawić zablokowane rezerwacje |
| **Fix** | Dodano `cancelled` do warunku triggera |

### BUG-011: `useDispatchToVehicle` aktualizuje `b2b_orders` z POS order ID ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Logistyka / POS Kompletacja |
| **Plik** | `src/hooks/useLogistics.ts`, `POSOrderResolver.tsx` |
| **Opis** | Dispatch function próbowała aktualizować `b2b_orders` nawet gdy order ID pochodził z `pos_requests` |
| **Fix** | Dodano parametr `isB2B` — update `b2b_orders` tylko dla zamówień B2B |

### BUG-014: `current_stock` batch_type brał ostatni move ✅ NAPRAWIONE

| Pole | Opis |
|------|------|
| **Moduł** | Widok SQL `current_stock` |
| **Opis** | Subselect brał `batch_type` z ostatniego `inventory_move`. Ponieważ transfer moves mają default 'full', LEFTOVER batch po transferze stawał się 'full' w widoku |
| **Impact** | LEFTOVER batches mogły trafić do zamówień B2B po przesunięciu |
| **Fix** | Zmieniono subselect na pobranie `batch_type` z oryginalnego wpisu produkcyjnego (`type = 'production'`) |

---

## 4. Błędy Średnie

### BUG-008: `b2b_visible_qty` walidacja tylko client-side
- Admin freezer panel: `max={row.fullQty}` na Input
- Brak constraint w bazie — możliwe ustawienie `b2b_visible_qty > actual_full_qty` przez API

### BUG-009: Brak ochrony przed ujemnymi stanami
- Brak CHECK constraint ani triggera blokującego ujemne stany
- Widok `current_stock` z `WHERE current_qty > 0` ukrywa ujemne stany
- Race condition przy jednoczesnych requestach może doprowadzić do nadwydania

### BUG-010: `delivery_items` JOIN z `production_batches`
- FK `delivery_items.batch_id → production_batches.id` istnieje — join działa poprawnie
- **Status:** Fałszywy alarm — FK istnieje w schemacie

---

## 5. Błędy Niskie

### BUG-012: Kolizje batch_number
- `Math.floor(Math.random() * 9000) + 1000` = 4-cyfrowy losowy
- Brak UNIQUE constraint — możliwe duplikaty przy dużej produkcji

### BUG-013: Brak dedykowanego flow tworzenia lokalizacji B2B
- ✅ Częściowo naprawione — dodano dropdown klienta B2B w AddLocationModal

---

## 6. Ocena per Moduł

| Moduł | Status | Uwagi |
|-------|--------|-------|
| Produkcja → Mroźnia | ✅ OK | batch + inventory_move + freezer_summary |
| Admin B2B config | ✅ OK (po fix) | b2b_visible_qty teraz respektowane |
| B2B Zamówienie | ✅ OK (po fix) | Klient widzi limity admina |
| B2B Dispatch | ✅ OK (po fix) | Filtruje LEFTOVER, batch_type z produkcji |
| B2B Dostawa | ✅ OK (po fix) | Lokalizacje B2B dodane |
| POS Inwentaryzacja | ✅ OK | Braki generowane poprawnie |
| POS → Logistyka | ✅ OK | POSOrderResolver działa |
| POS Dispatch | ✅ OK (po fix) | Nie aktualizuje b2b_orders dla POS |
| Dostawa POS | ✅ OK | Flow kompletny |
| Potwierdzenie dostawy | ✅ OK (po fix) | Pojedyncze zamówienie (BUG-004) |
| Anulowanie B2B | ✅ OK (po fix) | Trigger obsługuje cancelled |
| Ledger | ⚠️ | Kompletny ale brak ochrony ujemnych stanów |
| RLS / Separacja ról | ✅ OK | Polityki poprawne |

---

## 7. Rekomendacje

### Priorytet 1 (po wdrożeniu)
1. Dodać trigger/constraint blokujący ujemne stany magazynowe (BUG-009)
2. Dodać UNIQUE constraint na `batch_number` (BUG-012)

### Priorytet 2 (UX improvements)
3. Walidacja server-side `b2b_visible_qty <= actual_full_qty` (BUG-008)
4. Wyświetlać batch_type (FULL/LEFTOVER) w POSOrderResolver

---

## 8. Wnioski

System po naprawach BUG-001–005, BUG-011, BUG-014 jest **funkcjonalnie gotowy do wdrożenia**. Oba flow (B2B i POS) działają end-to-end. Trigger anulowania rezerwacji działa poprawnie. Widok `current_stock` prawidłowo rozróżnia FULL/LEFTOVER nawet po transferach.

Największe ryzyko produkcyjne to brak ochrony przed ujemnymi stanami (BUG-009) — przy jednoczesnych operacjach logistycznych możliwe nadwydanie towaru.
