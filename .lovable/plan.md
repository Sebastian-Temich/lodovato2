## Cel

Wyłącznie **Logistyk/Kierowca** odpowiada za cykl życia zamówienia B2B: przyjęcie → kompletacja → załadunek → dostawa → potwierdzenie odbioru u klienta. Admin i Magazyn tracą operacyjne przyciski "Przyjmij/Odrzuć/Wydaj kierowcy". Admin zachowuje wgląd (read-only) i awaryjne anulowanie/archiwizację, Magazyn skupia się na stanach mroźni, transferach POS, zwrotach i stratach.

## Zmiany w kodzie

### 1. Admin – `src/components/admin/AdminB2BOrders.tsx`
- Usunąć przyciski **„Przyjmij" / „Odrzuć"** dla statusu `submitted` (linie 118–127).
- Pozostawić **„Anuluj"** (awaryjne) i `ArchiveActionMenu` — admin musi mieć opcję ratunkową.
- Pozostawić `EditB2BOrderModal` dla statusu `submitted` (admin może poprawić błędne zamówienie klienta).
- Usunąć z `STATUSES` filtra `accepted` i `ready_for_dispatch` z perspektywy "akcji" — same statusy nadal są widoczne w tabeli (nie ruszamy `B2B_STATUS_LABELS`).
- `handleAction` zostaje (używany przez „Anuluj"), ale wartości `'accepted' | 'rejected'` znikają z UI.

### 2. Magazyn – `src/components/warehouse/DemandView.tsx` + `WarehouseDashboard.tsx`
- **Usunąć całkowicie zakładkę „Zapotrzebowanie" (`DemandView`)** z `WarehouseDashboard.tsx` — to logistyka prowadzi wydania B2B kierowcom (`LogisticsPickingQueue` + `AssignDriverModal`). Plik `DemandView.tsx` zachowamy zarchiwizowany (nie usuwamy z repo, tylko nie podpinamy), żeby nie tracić logiki referencyjnej, **lub** usuwamy plik — patrz pytanie poniżej.
- Zakładki magazynu po zmianie: **Stan Magazynu / Wydanie Towaru (transfery wewnętrzne POS) / Zwroty / Straty** (4 zamiast 5).
- Usunąć import `DemandView` i `ClipboardList` z `WarehouseDashboard.tsx`, zaktualizować `grid-cols-5` → `grid-cols-4`, zaktualizować nagłówek opisowy ("realizuj wydania towaru do kierowców" → "realizuj wewnętrzne transfery do POS").

### 3. Logistyka – bez zmian funkcjonalnych
`LogisticsPickingQueue.tsx` już obsługuje pełen flow `submitted → accepted → ready_for_dispatch → in_route` z poziomu logistyka/kierowcy. Sprawdzimy tylko, że hook `useAcceptedOrders` faktycznie pobiera również statusy `submitted` (już tak jest — `useLogistics.ts:86`).

### 4. RLS – bez zmian
Polityki na `b2b_orders` nadal pozwalają adminowi i magazynowi UPDATE (potrzebne do anulowania/archiwizacji). Logistyk już ma `Logistics can update order status`. Nie ruszamy bazy.

## Out of scope
- Brak migracji SQL.
- Brak zmian w edge functions.
- Brak zmian w przepływie POS (zapotrzebowanie POS to inny moduł — `pos_requests`, dalej obsługiwane przez logistykę).

## Pytanie do decyzji

Czy `DemandView.tsx` ma zostać:
- **A)** całkowicie usunięty z repo, czy
- **B)** zachowany jako plik (niepodpięty), na wypadek gdybyś chciał wrócić do widoku „Zapotrzebowanie" w przyszłości?

Domyślnie wybiorę **B** (bezpieczniejsze) jeśli nie odpowiesz.
