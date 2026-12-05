# ADR-017: Strażnik przejść stanu i kolumn zamówień hurtowych (logistyka, kierowca, klient)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Polityki UPDATE `b2b_orders` są permisywne i sumują się: „Admins manage all orders” (zarząd),
  „Warehouse can update order status” (magazyn, dowolne kolumny), „Clients update submitted orders”
  (klient: USING `client_id = auth.uid() and status in ('pending','submitted')`, WITH CHECK `status in
  ('pending','submitted','cancelled')`) oraz nowe polityki N5 logistyki i kierowcy (ADR-016). Polityka
  widzi tylko NEW, więc nie wyrazi „tylko do przodu” ani „tylko kolumna `status`”.
- Karty: W-23 R1–R4 (logistyka tylko stan, przejścia `submitted→accepted`,
  `accepted→ready_for_dispatch`, `accepted→in_route`, `ready_for_dispatch→in_route`,
  `in_route→delivered`; kierowca tylko `in_route→delivered` dla zamówienia z własnego punktu; zapis
  tego samego stanu bez innych zmian przechodzi), W-23 R7 i W-26 (klient w złożonym albo dawnym
  `pending` zamówieniu tylko anuluje; zarząd, magazyn, `service_role`, `submit_b2b_order` i trigger
  rezerwacji jak dziś). CHECK `b2b_orders_status_check` nie ma już `pending` (dawne wiersze tylko w
  starej bazie).
- Triggery `b2b_orders` dziś: `guard_archive_b2b_orders` (BEFORE, pola archiwum tylko zarząd),
  `update_b2b_orders_updated_at` (BEFORE, ustawia `updated_at`), `trg_deactivate_reservations` (AFTER,
  SECURITY DEFINER, zwalnia rezerwacje). Triggery BEFORE odpalają się alfabetycznie: `guard_…`,
  `straz_…`, `update_…`. Ekrany logistyki zapisują `{ status, updated_at }`, ekran klienta `{ status }`.
- Wzorzec N3 (ADR-010 pkt 3–4): funkcja triggera w `private`, SECURITY INVOKER, `search_path = ''`,
  działa tylko dla `current_user = 'authenticated'` (RPC SECURITY DEFINER i triggery systemowe działają
  jako właściciel funkcji, edge functions jako `service_role`), porównanie `to_jsonb(NEW)` z
  `to_jsonb(OLD)` bez dozwolonych kluczy, odmowa `errcode = '42501'` bez danych osobowych.

## Decyzja

1. Nowa funkcja `private.straz_zamowien_b2b()` (`language plpgsql`, SECURITY INVOKER, `set search_path
   = ''`, `revoke all … from public, anon`, `grant execute … to authenticated`) i trigger
   `straz_zamowien_b2b` BEFORE UPDATE `for each row` na `public.b2b_orders`. Kolejność warunków:
   1. `current_user <> 'authenticated'` → przepuść (`service_role` w `update-b2b-order` i fiksturach,
      `submit_b2b_order`, trigger rezerwacji, właściciel bazy w migracjach i seedzie).
   2. `public.is_admin_or_ceo(auth.uid())` albo `public.has_role(auth.uid(), 'warehouse')` → przepuść
      (zarząd i magazyn jak dziś; zawężenie magazynu poza N5).
   3. Zmiana kolumny innej niż `status` i `updated_at` (`to_jsonb(NEW) - 'status' - 'updated_at` różne
      od tego samego dla OLD) → `42501` „Brak uprawnień do zmiany zamówienia (dozwolona tylko zmiana
      stanu)”.
   4. `NEW.status = OLD.status` → przepuść (zapis bez zmian: podwójne kliknięcie, „w drodze” przy
      przypisaniu, W-23/K9, W-26/K3, sonda macierzy `set notes = notes`).
   5. Przejście dozwolone, gdy spełniony jest którykolwiek warunek (suma ról jak suma polityk):
      - aktualna rola `logistics` i para `(OLD.status, NEW.status)` z listy W-23 R2;
      - aktualna rola `driver`, para `('in_route', 'delivered')` i `OLD.id in (select
        private.zamowienia_kierowcy())` (ADR-016 pkt 2);
      - `OLD.client_id = auth.uid()`, `OLD.status in ('pending', 'submitted')` i `NEW.status =
        'cancelled'` (W-26).
   6. Inaczej `42501` „Brak uprawnień do tej zmiany stanu zamówienia”.
   Wywołania `auth.uid()` i funkcji ról w postaci `(select …)`; komunikaty bez identyfikatorów i
   danych osobowych.
2. **Polityka klienta bez zmian.** „Clients update submitted orders” zostaje (nazwa, USING, WITH
   CHECK): zawężenie do anulowania daje strażnik, więc suma md5 tej polityki w `katalog.sql` się nie
   zmienia, a cofnięcie N5 nie musi jej przywracać.
3. **Pola archiwum.** `guard_archive_b2b_orders` działa jak dziś; strażnik N5 i tak odrzuca zmianę
   pól archiwum przez logistykę, kierowcę i klienta (pkt 1.3).
4. **`updated_at`.** Pomijane w porównaniu, bo ustawia je ekran i trigger `update_b2b_orders_updated_at`
   (odpala się po strażniku). Kolejność triggerów nie wpływa na wynik.
5. **Rezerwacje.** `trg_deactivate_reservations` (AFTER, SECURITY DEFINER) zmienia `b2b_reservations`,
   nie `b2b_orders`; strażnik N3 rezerwacji jak dziś. Anulowanie klienta: krok 1 (`status =
   'cancelled'`) przechodzi przez strażnika N5, krok 2 (rezerwacje) bez zmian.
6. **Dowody.** W `supabase/tests/rls_logistyka_b2b.sql`: każde przejście z R2 dla `logistics` (K1);
   przejścia spoza R2 i zmiany `notes`, `delivery_date`, `client_id` z `^blad:42501:` i wierszem bez
   zmian (K2); `driver` (K4); zapis bez zmian (K9); klient: anulowanie, `notes`, `delivery_date`,
   `status = 'pending'`, wiersz bez zmian (W-26/K1–K3); `admin`, `ceo`, `warehouse` zmieniają `notes`
   i anulują (W-23/K5); `service_role` zmienia `notes` i stan; złożenie przez `submit_b2b_order` i
   zwolnienie rezerwacji przy `delivered` (W-26/K4, W-23 R8). `rls_wlasnosc.sql`: asercja „klient B2B
   zmienia swoje złożone zamówienie” (`set notes = 'rls'`) zmienia oczekiwanie na „nie” z odwołaniem do
   W-26 (jak rezerwacja klienta w N3); asercje „nie” klienta zostają. Regresja: `rpc_b2b.sql`,
   `edge-update-b2b-order.test.ts`, `b2b-wspolbieznosc.test.ts`, e2e F-07, F-10, F-16, F-17, F-18,
   F-25, F-26 i panelu admina. Worker sprawdza w migracjach i opisuje w raporcie, że żaden trigger ani
   funkcja SECURITY INVOKER nie zmienia `b2b_orders` z sesji `authenticated` (wtedy strażnik by go
   objął).

## Rozważane opcje

- **A. Strażnik BEFORE UPDATE w `private` tylko dla `current_user = 'authenticated'` (wybrana).**
  Wzorzec N3, przejścia zależne od OLD, wywołania systemowe bez zmian, polityka klienta bez zmian.
- **B. Same polityki z WITH CHECK na stanie docelowym.** Odrzucona: nie widzą OLD (nie odróżnią
  przejścia do przodu od cofnięcia) ani zmian innych kolumn; polityki się sumują (magazyn).
- **C. Grant kolumnowy UPDATE tylko `status`, `updated_at`.** Odrzucona: ta sama rola Postgres co
  magazyn i zarząd, którzy zmieniają inne kolumny z ekranów.
- **D. Strażnik zależny od `auth.uid()` zamiast `current_user`.** Odrzucona jak w ADR-010 opcja F:
  w `submit_b2b_order` i triggerach `auth.uid()` to nadal użytkownik.
- **E. Zawężenie WITH CHECK polityki klienta do `status = 'cancelled'`.** Odrzucona: zapis bez zmian
  (`submitted → submitted`) dostałby odmowę (W-26/K3, komórka macierzy klienta), a strażnik i tak jest
  potrzebny dla kolumn.

## Konsekwencje

- Logistyka, kierowca i klient zmieniają zamówienia tylko zgodnie z kartami; odmowa to ogólny błąd
  bazy, który ekran pokazuje swoim komunikatem (Z4). Ekrany, które nie sprawdzają błędu
  (`useAssignToDriver`, `useConfirmLogisticsDelivery`), przy odmowie zostawiają stan bez zmian bez
  komunikatu (Z5, jak dziś; N7).
- Dostawa punktu `partial` ustawia zamówieniu `delivered` (dozwolone, karta W-23).
- Zamówienie, którego stan po załadunku nie zmienił się na `in_route` (błąd po drodze), nie przejdzie
  przy dostawie z `accepted` na `delivered`: odmowa bez komunikatu; naprawa przez zarząd (N7).
- Kolumny dodane w przyszłości do `b2b_orders` są dla logistyki, kierowcy i klienta automatycznie
  zablokowane.
- Cofnięcie: `drop trigger if exists straz_zamowien_b2b on public.b2b_orders` i `drop function if
  exists private.straz_zamowien_b2b()` w nowej migracji (ADR-018).
