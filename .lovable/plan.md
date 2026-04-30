## Diagnoza błędu

Po potwierdzeniu dostawy przez kierowcę w panelu Logistyki, w panelu klienta B2B zamówienie wciąż widnieje jako **"W dostawie"** (`in_route`), zamiast zmienić się na **"Dostarczono"** (`delivered`).

### Dane z bazy (przykład realnego zamówienia)

```
b2b_orders.status      = in_route
delivery_points.status = delivered  ← kierowca potwierdził
delivery_points.recipient_confirmed = false
delivery_points.location_id = NULL  ← KLUCZOWY PROBLEM
```

### Co się dzieje krok po kroku

1. **Kierowca / Logistyk** klika "Dostarczono" → wywołuje `useConfirmLogisticsDelivery` (`src/hooks/useLogistics.ts:352`).
2. Hook aktualizuje `delivery_points.status = 'delivered'` oraz tworzy ruchy magazynowe (truck → docelowa lokalizacja).
3. **NIE aktualizuje statusu `b2b_orders`** — czeka aż klient sam potwierdzi odbiór w swoim panelu (`useConfirmReceipt` w `useIncomingDeliveries.ts`), co dopiero ustawia status `delivered`.
4. W panelu klienta B2B wyświetlana jest lista "Dostawy do potwierdzenia" (`B2BIncomingDeliveries`), która pobiera rekordy z `delivery_points` filtrując po `location_id = b2bLocation.id`.
5. **Punkt dostawy ma `location_id = NULL`**, więc:
   - Klient nie widzi przycisku "Potwierdź odbiór"
   - Nie ma jak ręcznie potwierdzić → status `b2b_orders` nigdy nie wskakuje na `delivered`
   - Zamówienie zostaje na zawsze w stanie `in_route`

### Główna przyczyna

`location_id` w `delivery_points` nie jest ustawiane podczas tworzenia trasy dla zamówienia B2B. Logistyka tworzy `delivery_points` z adresem klienta, ale bez powiązania z `pos_locations` klienta B2B. Bez tego klient nie widzi dostawy w swoim panelu.

Dodatkowo cały model "dwukrokowy" (kierowca dostarcza → klient potwierdza odbiór) generuje niepotrzebne tarcie. Z perspektywy biznesowej: gdy kierowca fizycznie zostawił towar i odebrał podpis, zamówienie powinno automatycznie wskoczyć na **"Dostarczono"**.

---

## Plan naprawy

### 1. Auto-finalizacja statusu B2B przy potwierdzeniu przez kierowcę

W `src/hooks/useLogistics.ts` w funkcji `useConfirmLogisticsDelivery` (po aktualizacji `delivery_points` i ruchach magazynowych):

- Pobrać `transfer_order_id` z punktu dostawy → odczytać `recipient_type` i `order_id` z `transfer_orders`.
- Jeśli `recipient_type = 'b2b'` i `status` ∈ {`delivered`, `partial`} → ustawić `b2b_orders.status = 'delivered'` oraz `updated_at = now()`.
- Analogicznie dla `pos`: ustawić `pos_requests.status = 'delivered'`.
- Ustawić również `delivery_points.recipient_confirmed = true` + `recipient_confirmed_at = now()`, aby wpis nie pojawiał się klientowi jako "do potwierdzenia" (skoro klient właśnie odebrał osobiście od kierowcy z podpisem).

### 2. Backfill istniejących zamówień zablokowanych w `in_route`

Migracja jednorazowa: dla wszystkich `b2b_orders` o statusie `in_route`, których powiązany `delivery_points.status = 'delivered'` — ustawić `status = 'delivered'`. Analogicznie `pos_requests`.

### 3. (Opcjonalnie, czystość) Uzupełnienie `location_id` w nowych dostawach B2B

W kodzie tworzącym `delivery_points` dla B2B uzupełnić `location_id` o ID lokalizacji klienta B2B (z `pos_locations` gdzie `leader_id = client_id` i `type = 'b2b'`). Dzięki temu klient w razie potrzeby wciąż będzie widział historię dostaw w swoim panelu.

### Pliki do edycji

- `src/hooks/useLogistics.ts` — rozszerzenie `useConfirmLogisticsDelivery` o aktualizację `b2b_orders` / `pos_requests` i `recipient_confirmed`.
- Nowa migracja SQL — backfill statusów istniejących zamówień zablokowanych w `in_route`.
- (Opcjonalnie) `src/hooks/useLogistics.ts` lub miejsce tworzenia `delivery_points` — uzupełnienie `location_id`.

### Efekt po wdrożeniu

- Kierowca klika "Dostarczono w całości" → klient B2B natychmiast widzi status **"Dostarczono"** w historii zamówień.
- Istniejące zamówienia (np. `6431a2cf...`) zostaną automatycznie poprawione przez backfill.
- Eliminacja podwójnego potwierdzania, które nie miało biznesowego uzasadnienia (kierowca już zebrał podpis na ekranie).
