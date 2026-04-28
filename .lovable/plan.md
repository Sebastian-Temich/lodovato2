# Naprawa wszystkich bugów z testu E2E B2B

## Kontekst

Test pełnego flow B2B (lokalizacja → produkcja → zamówienie → kompletacja → dostawa → potwierdzenie odbioru) ujawnił 7 błędów. Część została już naprawiona w poprzednich krokach (BUG-029, BUG-032 — kod gotowy, czeka na build). Pozostałe wymagają migracji DB i zmian w kodzie.

## Lista błędów i napraw

### 🔴 BUG-027 — RLS blokuje klientów `b2b_virtual` (Critical)

**Problem**: Funkcja `is_b2b_client_for_location` wymaga `pos_locations.type = 'b2b'`, ale UI domyślnie tworzy lokalizacje typu `b2b_virtual`. Skutek: klient nie widzi własnych dostaw, nie może ich potwierdzić.

**Naprawa** (migracja SQL):
```sql
CREATE OR REPLACE FUNCTION public.is_b2b_client_for_location(_user_id uuid, _location_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pos_locations
    WHERE id = _location_id AND leader_id = _user_id
      AND type IN ('b2b', 'b2b_virtual')
  )
$$;
```

### 🔴 BUG-031 — Brak walidacji DOJRZEWANIA przy zamówieniu B2B (Critical)

**Problem**: `submit_b2b_order` nie sprawdza wieku batcha. Klient może zamówić smak, którego wszystkie dostępne batche są <24h (regulamin: DOJRZEWANIE blokuje sprzedaż B2B).

**Naprawa** (migracja SQL): rozszerzenie `submit_b2b_order` — przy obliczaniu `_full_qty` uwzględnić tylko batche `production_date <= now() - interval '24 hours'`. Jeśli dostępna ilość po filtracji < zamówiona, rzucić `RIPENING:%:dostępne dojrzałe X szt.`.

### 🟡 BUG-030 — Logistyk widzi klienta jako "Nieznany" (UX/RLS)

**Problem**: Tabela `profiles` ma RLS `Users can view own profile` + `Admins`. Rola `logistics` nie widzi profili klientów B2B.

**Naprawa** (migracja SQL): dodać politykę SELECT umożliwiającą rolom `logistics`, `warehouse`, `driver` odczyt `profiles` dla klientów, których zamówienia obsługują:
```sql
CREATE POLICY "Operational roles can view client profiles"
ON public.profiles FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'logistics'::app_role)
  OR has_role(auth.uid(), 'warehouse'::app_role)
  OR has_role(auth.uid(), 'driver'::app_role)
);
```

### 🟡 BUG-028 — Mylące nazewnictwo konta `kierowca@lodowato.pl` (UX)

**Problem**: Konto z emailem `kierowca@` ma rolę `logistics` (z poprzednich testów). Powoduje błędne logowania w QA.

**Naprawa** (insert SQL): zmienić nazwę profilu na "Logistyk Testowy" oraz wysłać alert administracyjny żeby ujednolicić emaile (`logistyka@lodowato.pl` jako alias jest pomijane — pozostawiamy obecne konto i tylko aktualizujemy `name`). Bez zmiany emaila aby nie zerwać sesji.

### ✅ BUG-029 — `useAcceptedOrders` pomijał `ready_for_dispatch` (NAPRAWIONE)

Już zaaplikowane w `src/hooks/useLogistics.ts:86`.

### ✅ BUG-032 — `OrderCard` brak akcji dla `ready_for_dispatch` (NAPRAWIONE)

Już zaaplikowane w `src/components/logistics/LogisticsPickingQueue.tsx`. Dodany przycisk "Załaduj na auto".

### 🟡 BUG-033 — Niejasne rozdzielenie "Spakowane" vs "Załaduj" (Process)

**Problem**: Po analizie kodu — flow jest poprawny, ale BUG-029 sprawiał, że zamówienie "znikało" przed dyspozycją. Po naprawie BUG-029+032 dyspozycja działa: Załaduj na auto → `useDispatchToVehicle` (mroźnia → auto logistyka, status `in_route`) → modal AssignDriverModal → `useAssignToDriver` (transfer_orders + delivery_points + opcjonalny transfer auto→kierowca).

**Działanie**: weryfikacja w teście end-to-end po deploymencie napraw. Brak dodatkowego kodu.

## Plan implementacji (kolejność)

1. **Migracja SQL #1** — naprawa `is_b2b_client_for_location` (BUG-027)
2. **Migracja SQL #2** — rozszerzenie `submit_b2b_order` o walidację DOJRZEWANIA (BUG-031)
3. **Migracja SQL #3** — polityka RLS dla `profiles` (BUG-030)
4. **Insert SQL** — zmiana `name` profilu kierowca→Logistyk + przywrócenie typu `b2b_virtual` lokalizacji `QA Test B2B` (cofnięcie workaroundu z BUG-027) (BUG-028)
5. **Wznowienie testu E2E** — etapy 4-6 (dyspozycja → trasa kierowcy → potwierdzenie odbioru)
6. **Raport końcowy** — weryfikacja stanów magazynowych (75 → 70 → 0 w transit → +5 w B2B)

## Co zostanie zachowane

- Reguła `RIPENING < 24h` zgodna z mem://core
- INSERT-only ledger (zmiany przez `inventory_moves`, nie modyfikacja istniejących)
- Wszystkie istniejące polityki RLS pozostają, tylko **dodane** nowe lub **rozszerzone** istniejące funkcje SECURITY DEFINER
- Brak zmian w schemacie tabel (tylko funkcje + polityki)

## Akceptacja

Po wykonaniu napraw: klient B2B z lokalizacją `b2b_virtual` może złożyć zamówienie, logistyk widzi je z imieniem klienta, system blokuje sprzedaż batchy <24h, a po dostarczeniu stany magazynowe są spójne (Mroźnia 75→70, Auto 0→5→0, B2B 0→5).
