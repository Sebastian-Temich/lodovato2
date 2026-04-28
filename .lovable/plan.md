## Kontynuacja testu E2E B2B (etapy 4–6)

Zamówienie QA `#7EBB` (5× Śmietanka) jest zablokowane w statusie `ready_for_dispatch`. Cel: dokończyć flow do `delivered` i zweryfikować ledger po każdym kroku.

### Krytyczne odkrycie z kodu

Funkcja `is_b2b_client_for_location` wymaga `pos_locations.type = 'b2b'`. Obie testowe lokalizacje („QA Test B2B", „B2B Testowy") mają typ `b2b_virtual` — klient B2B **nie zobaczy** ich dostaw (RLS odetnie). To bug, ale aby przetestować flow, jedna lokalizacja zostanie podmieniona na typ `b2b`.

### Krok 1 — Setup (migracje + dane)

Migracja 1: utworzenie konta kierowcy QA przez Auth API (admin) — niewykonalne migracją SQL (auth.users); zamiast tego użytkownik utworzy konto przez UI Admina lub przez `signUp` z poziomu UI rejestracji. **Zapytam o kierowcę: czy ma być utworzony przez panel admina, czy mam użyć już istniejącego użytkownika i nadać mu rolę driver migracją SQL?**

Bez nowego konta auth — alternatywnie: nadanie roli `driver` istniejącemu użytkownikowi z bazy (np. drugiemu kontu admina), lub użytkownik poda dane testowego kierowcy.

Migracja 2 (insert tool):
- Insert do `pos_locations`: `QA Truck Driver` typ `truck` z `leader_id` = ID kierowcy
- Update `pos_locations` `QA Test B2B`: `type` z `b2b_virtual` na `b2b` (żeby RLS klienta zadziałało)
- Insert do `user_roles`: rola `driver` dla wybranego użytkownika

### Krok 2 — Logistyk dyspozytuje (UI)

- Login `logistyka@lodowato.pl`
- Nawigacja do `/logistics` → kolejka „Spakowane"
- Znalezienie zamówienia `#7EBB`, kliknięcie „Wyślij do kierowcy"
- Wybór kierowcy QA + lokalizacja docelowa `QA Test B2B`
- Screenshot przed/po
- Audyt SQL: `transfer_orders` (1 rekord, order_id=…7EBB), `delivery_points` (status `pending`, recipient_confirmed=false), `delivery_items` (5 szt., batch_id), `inventory_moves` (typ `transfer` z Mroźni Centralnej do truck)
- Sprawdzenie: `freezer_summary.total_full_qty` powinien spaść z 75 → 70

### Krok 3 — Kierowca dostarcza (UI)

- Login na konto kierowcy QA
- Otwarcie panelu kierowcy, znalezienie punktu dostawy
- Akcja „Rozpocznij trasę" / „Dostarczono na miejsce" (bez potwierdzenia odbiorcy)
- Screenshot
- Audyt: `delivery_points.status = 'in_transit'` lub równoważne, ale `recipient_confirmed = false`, brak ruchu z truck → b2b (zgodnie z regułą Core: dopiero odbiorca finalizuje)

### Krok 4 — Klient B2B potwierdza odbiór (UI)

- Login `klient@lodowato.pl` (leader `QA Test B2B`)
- Lista nadchodzących dostaw, kliknięcie „Potwierdź odbiór"
- Pominięcie pola podpisu (lub wpisanie `data:image/png;base64,...` placeholder gdy wymagany)
- Screenshot
- Audyt: `delivery_points.recipient_confirmed = true`, `recipient_confirmed_at` ustawione, `b2b_orders.status = 'delivered'`, `b2b_reservations.is_active = false` (trigger `deactivate_reservations_on_order_status`), `inventory_moves` z truck → `QA Test B2B` (5 szt.), `current_stock` na `QA Test B2B` = 5

### Krok 5 — Raport końcowy

Tabela:
```text
Krok                | Oczekiwany stan         | Uzyskany | Status
--------------------+-------------------------+----------+--------
Logistyk dyspozyt.  | TO+DP+items+transfer    | …        | …
Freezer po wysyłce  | total_full_qty: 75→70   | …        | …
Kierowca w trasie   | DP=in_transit, no move  | …        | …
Klient potwierdza   | delivered+reserv. off   | …        | …
Stock w QA Test B2B | 5                       | …        | …
```

Rozszerzenie listy bugów (kontynuacja z poprzedniej iteracji):
- BUG-027 (nowy, krytyczny): `is_b2b_client_for_location` blokuje `b2b_virtual` — klient nie widzi dostaw w lokalizacjach virtual; potrzebny fix funkcji (`type IN ('b2b','b2b_virtual')`) lub spójność typów

Screenshoty: `/mnt/documents/qa_b2b_flow/04_logistics_*.png` ... `09_audit_*.png`

### Pytanie blokujące

Brak istniejącego konta z rolą `driver`. Wybrałeś „Utworzyć nowe konto QA driver" — ale **migracja SQL nie może utworzyć konta w `auth.users`** (zarządzane przez Supabase Auth API). Opcje:

1. **Ręczne**: Zarejestruj `kierowca-qa@lodowato.pl` (hasło dowolne) przez ekran rejestracji aplikacji, potem powiedz „gotowe" — nadam rolę `driver` migracją SQL
2. **Edge function**: Utworzę edge function używającą `SUPABASE_SERVICE_ROLE_KEY` do zaprogramowanego utworzenia konta (większy nakład, ale w pełni automatyczne)
3. **Re-use**: Tymczasowo nadać rolę `driver` istniejącemu kontu (np. magazynierowi `b3ad9cec...`), później cofnąć

Po Twojej decyzji wykonam pełny test E2E z audytami SQL.
