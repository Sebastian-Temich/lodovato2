# ADR-016: Polityki N5 dla logistyki i kierowcy: zamówienia hurtowe, przypisanie trasy, alert dojrzewania

Status: proponowana
Data: 2026-12-06

## Kontekst

- Zlecenie N5 (specyfikacja w rewizji `dfbd48f`, zaakceptowana 2026-12-06 z propozycjami odpowiedzi
  1–6, `docs/decyzje.md`): panel „Logistyka” czyta i zapisuje wprost tabele, do których rola
  `logistics` nie ma polityk (B-341, B-402, B-403, B-404, B-406); kierowca nie oznacza zamówienia
  hurtowego jako dostarczonego. Frontend się nie zmienia (aplikacja w Lovable działa na starej bazie),
  więc naprawa to polityki RLS, a nie nowe RPC.
- Obszary ryzyka **Auth i RLS** oraz **Dane osobowe** mają ocenę `tak`. Minimalny dowód: testy
  uprawnień pozytywne i negatywne dla każdej roli; brak danych osobowych w logach.
- Stan z repo (po N4 wszystkie polityki są `to authenticated`):
  - `b2b_orders` SELECT: „Clients view own orders”, „Admins view all orders”, „Warehouse can view
    orders”; UPDATE: „Admins manage all orders”, „Clients update submitted orders”, „Warehouse can
    update order status” (wszystkie permisywne, sumują się).
  - `b2b_order_items` SELECT: „Clients view own order items” (klient i zarząd), „Warehouse can view
    order items”, ALL „Admins manage order items”.
  - `transfer_orders`, `transfer_order_items`, `delivery_points`, `delivery_items` INSERT: tylko
    `warehouse` i zarząd. SELECT `transfer_orders` i `transfer_order_items`: konto z rolą (N2).
    SELECT `delivery_points`: kierowca własne (`driver_id`), zarząd i magazyn wszystkie, odbiorcy swoje
    lokalizacje. SELECT `delivery_items` („Read delivery items”): przez punkt z `driver_id`, zarząd,
    magazyn; odbiorcy przez lokalizację.
  - `alerts`: INSERT, UPDATE, DELETE i SELECT tylko zarząd (N2).
  - Ekran przypisania (`useAssignToDriver`) zapisuje kolejno: `transfer_orders.insert(…).select()`,
    `delivery_points.insert(…).select()`, w pętli `delivery_items.insert` i
    `transfer_order_items.insert` (bez `.select()`), potem stan zamówienia. Punkt czyta `select()`
    wszystkich kolumn (`*`), także `signature_data`.
  - Kierowca i logistyk to ta sama rola Postgres `authenticated`: grant kolumnowy dotyczy wszystkich
    zalogowanych.
- Powiązanie zamówienia z kierowcą: `b2b_orders.id = transfer_orders.order_id` przy `recipient_type =
  'b2b'`, a `delivery_points.transfer_order_id = transfer_orders.id` i `delivery_points.driver_id` to
  kierowca (seed: punkt `92…01` kierowcy `…06` z zamówieniem `e…04`).
- Uwagi z review specyfikacji: (1) drugie kryterium W-22 w specyfikacji obiecuje pusty wynik każdemu
  kontu bez roli logistyki poza zarządem, magazynem i klientem, a karty W-22 R3 i W-23 R6 dają
  kierowcy odczyt zamówienia z własnego punktu trasy; (2) lista kierowców w oknie „Przypisz”
  (`useDriversWithTrucks`) to liderzy aut (`pos_locations.type = 'truck'`) bez sprawdzania roli.

## Decyzja

Jedna migracja N5 (ADR-018) dodaje 11 nowych polityk `to authenticated`, nie zmienia ani nie usuwa
istniejących. Każdy warunek roli ma postać `(select public.has_role((select auth.uid()),
'…'::public.app_role))` (aktualna rola z `user_roles`, wzór N2–N4, initplan raz na zapytanie). Nazwy
polityk po angielsku jak istniejące, z dopiskiem `(N5)`.

1. **Zamówienia hurtowe dla logistyki (W-22, W-23).**
   - `b2b_orders` SELECT „Logistics view orders (N5)”: `using (rola logistics)`.
   - `b2b_order_items` SELECT „Logistics view order items (N5)”: `using (rola logistics)`.
   - `b2b_orders` UPDATE „Logistics update order status (N5)”: `using (rola logistics) with check
     (rola logistics)`. Które kolumny i przejścia wolno, rozstrzyga strażnik (ADR-017): polityka
     permisywna widzi tylko NEW.
   - Logistyka widzi wszystkie zamówienia (karta W-22 R2, jak magazyn); pozycji nie zmienia (R5).
2. **Zamówienie z punktu trasy kierowcy (W-23 R4, R6).**
   - Nowa funkcja `private.zamowienia_kierowcy() returns setof uuid`, `language sql stable security
     definer set search_path = ''`: identyfikatory zamówień `transfer_orders.order_id` przy
     `recipient_type = 'b2b'`, których zlecenie ma punkt `delivery_points` z `driver_id = (select
     auth.uid())`. SECURITY DEFINER, bo czyta dwie tabele z RLS (bez rekursji polityk i bez
     sumowania polityk `delivery_points` dla każdego wiersza zamówienia); funkcja zwraca tylko
     identyfikatory zamówień wołającego, nie dane. `revoke all … from public, anon`, `grant execute …
     to authenticated` (polityki są `to authenticated`; `service_role` omija RLS).
   - `b2b_orders` SELECT „Drivers view route orders (N5)”: `using (rola driver and id in (select
     private.zamowienia_kierowcy()))`; UPDATE „Drivers update route orders (N5)”: to samo w `using` i
     `with check`. Podzapytanie jest nieskorelowane (hashed subplan raz na zapytanie), nie wywołanie
     per wiersz.
   - Kierowca nie dostaje SELECT `b2b_order_items` (ekran „Moja Trasa” czyta pozycje dostawy, nie
     zamówienia); macierz W-27/K3 nie wymaga tej komórki.
   - **Rozstrzygnięcie uwagi (1) z review specyfikacji:** drugie kryterium W-22 w specyfikacji czytamy
     razem z kartami: „pusty wynik” dotyczy kont bez roli logistyki, zarządu, magazynu i klienta
     **z wyjątkiem kierowcy dla zamówień powiązanych z jego własnym punktem trasy** (W-22 R3, W-23 R6).
     Dla zamówień niepowiązanych kierowca dostaje pusty wynik. Kryteria testowe: W-22/K3 (bez
     kierowcy) i W-23/K4 (kierowca: powiązane widoczne, niepowiązane 0 wierszy). Specyfikacji nie
     zmieniamy; zapis w „Decyzjach do rejestru” planu.
3. **Przypisanie trasy (W-24).**
   - `transfer_orders` INSERT „Logistics create transfers (N5)”: `with check (rola logistics and
     created_by = (select auth.uid()) and recipient_type in ('b2b', 'pos'))` (R2).
   - `transfer_order_items` INSERT „Logistics create transfer items (N5)”: `with check (rola logistics
     and exists (select 1 from public.transfer_orders t where t.id = transfer_order_id and t.created_by
     = (select auth.uid())))` (R3).
   - `delivery_points` INSERT „Logistics create deliveries (N5)”: `with check (rola logistics and
     exists (select 1 from public.transfer_orders t where t.id = transfer_order_id and t.created_by =
     (select auth.uid())) and (public.has_role(driver_id, 'driver') or public.has_role(driver_id,
     'logistics')))` (R3, R4; `transfer_order_id` null nie przechodzi przez `exists`, `driver_id` null
     nie przechodzi przez `has_role`).
   - `delivery_items` INSERT „Logistics create delivery items (N5)”: `with check (rola logistics and
     exists (select 1 from public.delivery_points d join public.transfer_orders t on t.id =
     d.transfer_order_id where d.id = delivery_point_id and t.created_by = (select auth.uid())))` (R3).
   - `delivery_points` SELECT „Logistics view deliveries (N5)”: `using (rola logistics)` (R5:
     `insert().select()` czyta nowy punkt; karta: wszystkie punkty jak magazyn).
   - Bez UPDATE i DELETE dla logistyki na tych tabelach (R6); dzisiejsza polityka kierowcy
     „Drivers can update own deliveries” i strażnik N3 `straz_odbiorcy_dostawy` bez zmian: logistyk
     zmienia tylko punkty, w których sam jest kierowcą, a cudzych punktów nie zmienia, bo nie ma
     polityki UPDATE (strażnik N3 w ogóle się nie odpala).
   - Podzapytania w WITH CHECK czytają `transfer_orders` i `delivery_points` z RLS wołającego:
     logistyk widzi oba (N2 i pkt 3), więc warunek działa; żadna z tych polityk nie odwołuje się do
     `b2b_orders`, więc nie ma cyklu polityk.
   - **Rozstrzygnięcie uwagi (2) z review specyfikacji (znany stan):** `useDriversWithTrucks` pokazuje
     każdego lidera auta. Konto lidera auta bez aktualnej roli `driver` ani `logistics` dostanie przy
     „Przypisz” odmowę (R4) już po przeniesieniu towaru na jego auto (zapis ruchu idzie przed punktem
     trasy, B-613, N7). Seed: liderzy aut to `…05` (`logistics`) i `…06` (`driver`), więc e2e tego
     przypadku nie obejmuje. Zostaje jako znany stan w dokumentacji wydania N5 i propozycja wpisu do
     backlogu (filtr listy po roli wymaga zmiany ekranu, N7). Test pgTAP W-24/K2 pokazuje odmowę.
4. **Alert dojrzewania (W-25).** `alerts` INSERT „Logistics create warning alerts (N5)”: `with check
   (rola logistics and type = 'warning' and is_resolved = false)`. Bez SELECT, UPDATE i DELETE dla
   logistyki (zapis ekranu bez `.select()`, `return=minimal`). Treść alertu (`message`, `location`)
   bez ograniczeń (karta: poza zakresem).
5. **Dane osobowe w punktach tras.** Zawężenie kolumn (np. bez cudzego `signature_data`) bez zmiany
   ekranu jest niemożliwe: `insert().select()` i `useLogisticsDeliveries` czytają `*`, a grant
   kolumnowy odebrałby kolumnę wszystkim zalogowanym (kierowcy, zarządowi, magazynowi). Zawężenie
   wierszy (tylko punkty ze zleceń logistyka i własne) jest technicznie możliwe i wystarczy ekranom
   logistyki, ale karta W-24 R5 i „Było → ma być” mówią „wszystkie punkty tras, jak magazyn”, a
   właściciel ją zaakceptował. Plan trzyma się karty; wariant zawężony jest w „Pytaniach do
   właściciela” planu. Logi: polityki nie logują, strażnik zwraca komunikat bez danych (ADR-017).
6. **Dowody (testy uprawnień każdej roli).**
   - Nowy plik `supabase/tests/rls_logistyka_b2b.sql` (pgTAP, fikstury w transakcji): asercje
     W-22/K1–K3, W-23/K1–K5, K9, W-24/K1–K5, W-25/K1–K4, W-26/K1–K4 z numerem B-NNN albo W-NN w
     nazwie; odmowy sprawdzają `^blad:42501:` (metoda `pg_temp.proba` z T-43), a „wiersz bez zmian”
     osobnym odczytem po próbie; „aktualna rola”: rola usunięta z `user_roles` w transakcji testu.
   - `rls_macierz.sql` (W-27/K3): komórki „tak” dochodzą tylko dla `logistics` (SELECT `b2b_orders`,
     `b2b_order_items`; UPDATE `b2b_orders`; INSERT `transfer_orders`, `transfer_order_items`,
     `delivery_points`, `delivery_items`, `alerts`) i `driver` (SELECT i UPDATE `b2b_orders`: seed
     łączy zamówienie `e…04` z punktem `92…01` kierowcy). Sondy dostosowane do warunków: INSERT
     `transfer_orders` z `created_by = auth.uid()`; INSERT `delivery_points` z `transfer_order_id` =
     zlecenie z seeda utworzone przez `…05` (np. `91…01`) i `driver_id` kierowcy `…06`; INSERT
     `alerts` z typem `warning` (zamiast `info`). Komórki pozostałych tożsamości po zmianie sond takie
     jak na `origin/main` (worker pokazuje to sondą na bazie bez migracji N5), `anon` „nie” wszędzie.
   - Regresja: e2e wszystkich paneli (F-02, F-07, F-10, F-12, F-16, F-17, F-18, F-25, F-26 i panel
     admina), `rpc_b2b.sql` (złożenie zamówienia), `edge-update-b2b-order.test.ts`,
     `b2b-wspolbieznosc.test.ts`.
   - EXPLAIN przed i po (W-27/K6, ryzyko wydajności): `explain (costs off)` jako `logistics`,
     `driver`, `b2b_client`, `admin` dla `select … from b2b_orders where status in (…) and archived_at
     is null` (zapytanie `useAcceptedOrders`) i jako `logistics`, `driver`, `pos_leader` dla `select *
     from delivery_points where driver_id = … and delivery_date = …` (`useLogisticsDeliveries`), na
     bazie bez N5 i z N5; plany w raporcie zadania. Oczekiwane: warunki ról jako `InitPlan`, funkcja
     kierowcy jako jeden `SubPlan`/`hashed SubPlan`, bez wywołania funkcji per wiersz. Nowe indeksy
     tylko, gdy plan pokaże wywołanie per wiersz albo pętlę zagnieżdżoną po pełnej tabeli; wtedy
     `create index if not exists` w tej samej migracji i opis w raporcie.

## Rozważane opcje

- **A. Nowe polityki permisywne `to authenticated` dla `logistics` i `driver` + strażnik (wybrana).**
  Zgodna z rekomendacją specyfikacji, nie zmienia wyrażeń istniejących polityk (magazyn i zarząd bez
  ryzyka regresji), cofnięcie to `drop policy` 11 nazw.
- **B. Rozszerzenie istniejących polityk (`alter policy` „Warehouse/Admin can create transfers” itd.
  o warunek logistyki).** Odrzucona: zmienia wyrażenia polityk magazynu i zarządu (ryzyko regresji,
  zmienione sumy `katalog.sql` obiektów spoza N5), nazwy przestają opisywać role. Plusem byłby brak
  nowych wpisów `multiple_permissive_policies` w advisors (przewidziane w planie).
- **C. RPC SECURITY DEFINER (przyjęcie, przypisanie w transakcji, alert) i zmiana hooków.** Odrzucona
  decyzją właściciela (pytanie 4): zmieniony ekran po publikacji w Lovable wołałby funkcje, których nie
  ma w starej bazie; B-613 w N7.
- **D. Polityka kierowcy z `exists` po `transfer_orders` i `delivery_points` wprost (SECURITY
  INVOKER).** Odrzucona: dla każdego wiersza zamówienia sumuje cztery polityki SELECT
  `delivery_points` (także funkcje lokalizacji odbiorców); funkcja zbioru identyfikatorów liczy się raz.
- **E. Grant kolumnowy SELECT bez `signature_data` dla zalogowanych.** Odrzucona: `select *` ekranów
  kierowcy, zarządu i magazynu kończyłby się błędem `42501`.

## Konsekwencje

- Logistyk z aktualną rolą obsługuje zamówienia hurtowe i przypisanie z obecnej wersji aplikacji;
  kierowca oznacza dostawę swojego zamówienia. Inne role jak dziś.
- Logistyka widzi wszystkie punkty tras z adresami, imionami odbiorców i podpisami (jak magazyn) oraz
  uwagi zamówień (jak magazyn). Ryzyko danych osobowych przyjęte przez kartę W-24 R5; zawężenie
  wierszy jako pytanie do właściciela.
- `db advisors` zgłosi `multiple_permissive_policies` dla nowych par (tabela, INSERT) z dwiema
  politykami permisywnymi i zmieni opis istniejących wpisów SELECT/UPDATE (lista nazw polityk):
  przewidziane w planie, przyjmowane jako znane (pytanie do właściciela).
- Gdy N6 (W-T31) przeniesie „dostarczone” na potwierdzenie odbiorcy, N6 zawęża polityki i strażnika
  dla logistyki i kierowcy nowym ADR (W-23 R5).
- Cofnięcie: nowa migracja `drop policy if exists` 11 polityk N5 i `drop function
  private.zamowienia_kierowcy()` (po usunięciu polityk i strażnika, ADR-017); testy wracają do
  oznaczeń `test.fail()` z B-341, B-402, B-403, B-404, B-406.
