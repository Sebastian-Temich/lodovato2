# ADR-010: Polityki zapisu N3 i strażnicy kolumn odbiorcy dostawy i rezerwacji klienta

Status: proponowana
Data: 2026-12-05

## Kontekst

- Zlecenie N3 (specyfikacja w rewizji `8b0db29`, zaakceptowana 2026-12-05 z propozycjami odpowiedzi
  1–5): klient hurtowy zapisuje ruchy magazynowe (B-102), dopisuje pozycje zamówienia z dowolną ceną i
  w dowolnym statusie (B-103, B-104) i zmienia dowolne kolumny rezerwacji (B-105); odbiorca dostawy
  zmienia każdą kolumnę dostawy (B-106); raporty punktu zapisuje każdy zalogowany dla dowolnego punktu
  (B-109).
- Obszar ryzyka **Auth i RLS** ma ocenę `tak`. Minimalny dowód: testy uprawnień pozytywne i negatywne
  dla każdej roli. Warunek „bez regresji”: komórki ról zachowujących dostęp w
  `supabase/tests/rls_macierz.sql` bez zmian, e2e wszystkich paneli zielone (frontend się nie zmienia).
- Stan z repo:
  - `inventory_moves`: INSERT „Operational roles can insert moves” (`20260415134151`, z `b2b_client`).
  - `b2b_order_items`: INSERT „Clients create order items” (własność zamówienia) i ALL „Admins manage
    order items” (zarząd). Pozycje przy składaniu zapisuje `submit_b2b_order` (SECURITY DEFINER), przy
    edycji zarządu edge function `update-b2b-order` (`service_role`).
  - `b2b_reservations`: INSERT „Clients create reservations”, UPDATE „Clients update own reservations”
    (USING przez własność zamówienia, bez WITH CHECK), ALL „Admins manage reservations” (zarząd i
    `logistics`). Rezerwacje tworzy `submit_b2b_order`; zwalnia je trigger
    `deactivate_reservations_on_order_status` (SECURITY DEFINER) i krok 2 `useCancelB2BOrder`
    (`update … set is_active = false where order_id = …`), który dotyka wierszy już zwolnionych przez
    trigger i nie może zwrócić błędu.
  - `delivery_points`: UPDATE „Drivers can update own deliveries” (`driver_id = auth.uid()`), „POS
    leader can confirm delivery receipt” i „B2B client can confirm delivery receipt” (USING lokalizacji,
    bez ograniczenia kolumn). Kierowca i odbiorca to ta sama rola Postgres `authenticated`, więc grant
    kolumnowy ograniczyłby też kierowcę (F-17, F-18). Wzorzec w repo: `guard_archive_columns()`,
    trigger BEFORE UPDATE porównujący OLD i NEW (`20260421211829`).
  - `pos_daily_reports`, `pos_shortage_reports`: ALL „POS leader manages own reports” / „… shortage
    reports” (`to public`, `using (reported_by = auth.uid())`, bez WITH CHECK).
    `is_pos_leader_for_location` sprawdza tylko `leader_id` i typ `pos`, nie rolę; używają jej też inne
    polityki (`point_employees`, `delivery_points`, `delivery_items`).
- ADR-007 dał schemat `private` (poza API, `usage` dla `authenticated`) i wzorzec `(select …)`.

## Decyzja

1. **Ruchy magazynowe (W-09).** `alter policy "Operational roles can insert moves" on
   public.inventory_moves with check (…)` z tą samą listą ról bez `b2b_client`: `production_manager`,
   `warehouse`, `driver`, `pos_leader`, `logistics`, `is_admin_or_ceo`; wywołania w postaci
   `(select public.has_role((select auth.uid()), '…'))`. Nazwa i rola polityki bez zmian. Typy ruchów
   per rola: bez zmian (odpowiedź 1).
2. **Pozycje zamówienia (W-11).** `drop policy "Clients create order items" on public.b2b_order_items`.
   INSERT wprost zostaje tylko z „Admins manage order items” (zarząd); `submit_b2b_order` i
   `update-b2b-order` omijają RLS i działają jak dziś (odpowiedź 2).
3. **Rezerwacje (W-12).**
   - `drop policy "Clients create reservations" on public.b2b_reservations` (odpowiedź 3: klient nie
     tworzy rezerwacji wprost).
   - Nowa funkcja triggera `private.straz_rezerwacji_klienta()` (`language plpgsql`, SECURITY INVOKER,
     `set search_path = ''`) i trigger `straz_rezerwacji_klienta` BEFORE UPDATE na
     `public.b2b_reservations`. Działa tylko, gdy `current_user = 'authenticated'` i wołający nie jest
     `admin`, `ceo` ani `logistics` (`public.is_admin_or_ceo`, `public.has_role`). Wtedy odrzuca
     (`raise exception … using errcode = '42501'`, komunikat bez danych osobowych) każdą zmianę kolumny
     innej niż `is_active` (porównanie `to_jsonb(NEW) - 'is_active'` z `to_jsonb(OLD) - 'is_active'`) i
     przejście `is_active` z `false` na `true`. Dozwolone: `true → false` i wiersz bez zmian.
   - Polityka „Clients update own reservations” bez zmian (własność zamówienia w USING); żadnego
     warunku statusu zamówienia (założenie 7).
   - Dlaczego `current_user`: trigger zwalniający rezerwacje przy zmianie statusu i RPC SECURITY
     DEFINER działają jako właściciel funkcji, a edge functions jako `service_role`, więc strażnik ich nie
     dotyczy i przebiegi systemowe działają jak dziś. Funkcja jest SECURITY INVOKER właśnie po to, żeby
     `current_user` był rolą wołającego; tabel nie czyta (rola z funkcji SECURITY DEFINER `public`).
   - Krok 2 anulowania: wiersze zwolnione już przez trigger mają `is_active = false` przed i po
     UPDATE, więc są „bez zmian” i przechodzą bez błędu; wiersze jeszcze aktywne przechodzą jako
     `true → false`. Podwójne „Anuluj” też bez błędu.
4. **Odbiorca dostawy (W-13).** Nowa funkcja triggera `private.straz_odbiorcy_dostawy()` (plpgsql,
   SECURITY INVOKER, `set search_path = ''`) i trigger `straz_odbiorcy_dostawy` BEFORE UPDATE na
   `public.delivery_points`. Działa tylko, gdy `current_user = 'authenticated'`, wołający nie jest
   kierowcą tej dostawy (`OLD.driver_id is distinct from (select auth.uid())`) i nie jest `admin` ani
   `ceo`. Wtedy dopuszcza zmianę wyłącznie `recipient_confirmed` i `recipient_confirmed_at` (porównanie
   `to_jsonb` bez tych dwóch kluczy), a każdą inną zmienioną kolumnę odrzuca z `errcode = '42501'`.
   - Kierowca tej dostawy (także `logistics` jako kierowca, także konto będące jednocześnie odbiorcą)
     działa jak dziś: status, `delivered_at`, podpis, potwierdzenie (F-17, F-18; B-502 `test.fail()` bez
     zmian, N6). Przepięcie na innego kierowcę blokuje jak dziś polityka kierowcy (USING jako WITH
     CHECK).
   - Polityki odbiorców bez zmian (lokalizacja w USING, więc dostawa nie przechodzi na cudzą
     lokalizację); `guard_archive_delivery_points` bez zmian i działa niezależnie.
   - Reguły wartości potwierdzenia (cofnięcie) bez zmian (założenie 8).
   - Odrzucone: grant kolumnowy (ogranicza też kierowcę, ta sama rola Postgres), RPC potwierdzenia
     (zmiana `src/`, poza zakresem), WITH CHECK z podzapytaniem do tej samej tabeli (OLD niedostępne w
     RLS, kruche).
5. **Raporty punktu (W-14).** `alter policy` obu polityk ALL z tą samą nazwą: USING bez zmian
   (`reported_by = auth.uid()`: odczyt i DELETE autora jak dziś), nowe WITH CHECK:
   `reported_by = (select auth.uid()) and (((select public.has_role((select auth.uid()), 'pos_leader'))
   and public.is_pos_leader_for_location((select auth.uid()), location_id)) or (select
   public.is_admin_or_ceo((select auth.uid()))))`. Warunek obejmuje INSERT i UPDATE (także poprawkę
   własnego raportu bez zmiany punktu: bez aktualnej roli odmowa, W-14/K6). Funkcja
   `is_pos_leader_for_location` się nie zmienia, więc polityki `point_employees`, `delivery_points` i
   `delivery_items` zachowują dzisiejsze zachowanie. Funkcje `public`, bo polityki są `to public`
   (`anon` bez `usage` na `private`; jak ADR-007 pkt 4). Zarząd według aktualnej roli (odpowiedź 5).
6. **Wiersz bez zmian w macierzy.** UPDATE na tę samą wartość (`set name = name` w `delivery_points`,
   analogiczny w `b2b_reservations`) nie jest zmianą kolumny: strażnicy go przepuszczają, więc komórki
   UPDATE `pos_leader` i `b2b_client` w `rls_macierz.sql` zostają „tak” (dostęp do UPDATE pozostaje, bo
   odbiorca potwierdza, a klient zwalnia). Ograniczenia kolumn dowodzą asercje z B-105 i B-106 w
   `rls_luki.sql`.
7. **Dowody (testy uprawnień każdej roli).**
   - `rls_macierz.sql`: `dostep` po zmianie: `inventory_moves` INSERT bez `b2b_client`;
     `b2b_order_items` INSERT `{admin,ceo}`; `b2b_reservations` INSERT `{admin,ceo,logistics}`;
     `pos_daily_reports`, `pos_shortage_reports` INSERT `{admin,ceo,pos_leader}` (dla punktu kierownika
     z testu); tabela `luki` pusta (bez B-102, B-109). Komórki pozostałych ról i operacji bez zmian.
   - `rls_luki.sql`: B-102, B-103, B-104, B-105 (×2), B-106 (×2), B-109 (×2) bez `todo`; nowe asercje z
     numerem w nazwie: B-106 dla `status`, `location_id`, `address` (W-13/K5), B-109 dla przeniesienia
     raportu (W-14/K3) i dla konta z odebraną rolą (W-14/K5, K6: rola usunięta i przywrócona w
     transakcji testu); B-105 dla zmiany ilości na wierszu nieaktywnym i dla anulowania (oba kroki bez
     błędu, W-12/K4). Istniejące asercje „tak” (F-23 odbiorcy i kierowca, F-26 zwolnienie) bez zmian.
   - `rls_wlasnosc.sql`: „klient B2B rezerwuje do swojego zamówienia” zmienia oczekiwanie na „nie” z
     odwołaniem do W-12 (odpowiedź 3); pozostałe bez zmian.
   - Regresja: `rpc_b2b.sql` (cena pozycji z `submit_b2b_order`), `edge-update-b2b-order.test.ts`,
     `b2b-wspolbieznosc.test.ts` i e2e wszystkich paneli (F-14–F-19, F-23, F-25, F-26) zielone.

## Rozważane opcje

- **A. Zawężenie wyrażeń polityk + dwa strażnicy kolumn BEFORE UPDATE w `private` (wybrana).** Frontend
  bez zmian, kierowca bez zmian, przebiegi systemowe (SECURITY DEFINER, `service_role`) bez zmian,
  zgodne ze wzorcem `guard_archive_columns`.
- **B. Granty kolumnowe UPDATE.** Odrzucona: kierowca/odbiorca oraz klient/logistyka to ta sama rola
  Postgres; grant ograniczyłby kierowcę i logistykę.
- **C. Nowe RPC (potwierdzenie odbioru, anulowanie zamówienia) i odebranie UPDATE wprost.** Odrzucona
  w N3: zmiana hooków `src/` i ekranów; sensowna razem z N6 i N7 (transakcje).
- **D. `alter policy … with check (false)` zamiast `drop policy` dla dwóch INSERT klienta.** Odrzucona:
  martwa polityka myli przy kolejnych przeglądach; `drop` usuwa dokładnie dwa wpisy z listy polityk.
- **E. Zmiana `is_pos_leader_for_location` (dodanie roli).** Odrzucona: zmieniłaby zachowanie polityk
  `point_employees`, `delivery_points`, `delivery_items` poza N3.
- **F. Strażnik zależny od `auth.uid()` zamiast `current_user`.** Odrzucona: w RPC SECURITY DEFINER
  i triggerze zwalniającym rezerwacje `auth.uid()` to nadal użytkownik, więc strażnik blokowałby
  przebiegi systemowe.

## Konsekwencje

- Jedna nowa migracja (ADR-012): `alter policy` 3 polityk, `drop policy` 2 polityk, 2 funkcje i 2
  triggery w `private`/na tabelach, `check_negative_stock` (ADR-011). `src/` bez zmian.
- Klient hurtowy traci zapis, z którego ekrany nie korzystają; odrzucony zapis dostaje ogólny błąd bazy
  (założenie 9).
- Kolejne kolumny dodane w przyszłości do `delivery_points` i `b2b_reservations` są dla odbiorcy i
  klienta automatycznie zablokowane (porównanie całego wiersza), co jest bezpieczniejsze niż lista
  zakazanych kolumn.
- Przyszła macierz uprawnień admina może zastąpić strażników kolejnym ADR.
- Cofnięcie: nowa migracja przywracająca dwie polityki INSERT, poprzednie wyrażenia trzech polityk i
  usuwająca dwa triggery; testy wracają do oznaczeń `todo`.
