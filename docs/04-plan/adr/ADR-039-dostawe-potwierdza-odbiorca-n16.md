# ADR-039: Dostawę potwierdza odbiorca — „Załaduj” z kierowcą, jedna funkcja potwierdzenia, straże statusów

Status: proponowana
Data: 2026-12-18

## Kontekst

Test właściciela po N15 (karta W-85): potwierdzenie u logistyka daje błąd, klient B2B nie potwierdza
dostawy i nie widzi zamówienia w „Dostawach”. Decyzja właściciela: dostawę potwierdza wyłącznie
odbiorca (klient B2B albo punkt sprzedaży) przyciskiem „Potwierdzam dostawę”, bez podpisu i bez
kliknięć kierowcy i logistyka. Stan bazy (ostatnie definicje):

1. `zaladuj_zamowienie_b2b` (`20261208221840_…sql:310-372`) wydaje towar z mroźni do auta
   wołającego i ustawia `in_route`, ale nie tworzy `transfer_orders` ani `delivery_points`. Zamówienie
   nie ma kierowcy ani przystanku, więc nikt go nie potwierdzi, a `useIncomingDeliveries` (tylko
   punkty `delivered`/`partial` z `recipient_confirmed = false`) go nie pokazuje.
2. `przypisz_trase` (`20261206133239_…sql:351-507`) tworzy zlecenie, przystanek i pozycje dostawy z
   partiami, przenosi towar do auta kierowcy (`pos_locations.type = 'truck'`, `leader_id` = kierowca).
   Auto nie jest zapisane w przystanku.
3. `potwierdz_dostawe` (`20261206141849_…sql:38-160`, SECURITY INVOKER) wymaga kierowcy albo
   logistyka z `dp.driver_id = uid` i jego auta; ekran logistyka połyka błąd. `potwierdz_odbior`
   (`:177-257`) ustawia tylko `recipient_confirmed` po dostawie i wpuszcza też administratora, który
   kieruje lokalizacją.
4. Straż `private.straz_zamowien_b2b` (`20261209180000_…sql:167-223`) pozwala logistykowi i
   kierowcy na `in_route → delivered`, a klientowi tylko po przystanku `delivered`/`partial`
   (`private.zamowienia_odbiorcy`). Polityka UPDATE `delivery_points` dla `driver_id = uid` pozwala
   kierowcy i logistykowi zmienić `status` przystanku zwykłym UPDATE.
5. Klient B2B nie ma polityki INSERT `inventory_moves`, więc funkcja z prawami wołającego nie zapisze
   ruchu towaru za odbiorcę.

## Decyzja

Migracja `<ts>_n16_dostawa_odbiorcy.sql` (wszystkie funkcje `search_path = ''`, pełne nazwy, `GRANT
EXECUTE` tylko `authenticated`, `REVOKE` od `public` i `anon`, jak w ADR-013):

1. **Auto w przystanku (expand).** Nowa kolumna `delivery_points.truck_id uuid null references
   public.pos_locations(id)`. Ustawiają ją nowe „Załaduj” i `przypisz_trase` (`create or replace` z tą
   samą sygnaturą, jedyna zmiana: zapis `truck_id = _auto_kierowcy`). Stare przystanki mają `null`.
2. **„Załaduj” z kierowcą (W-85 R7).** Nowa funkcja `public.zaladuj_z_kierowca(_typ text, _id uuid,
   _driver_id uuid) returns jsonb`, SECURITY DEFINER:
   - wołający: `logistics`, `driver` (ADR-040) albo `admin`; inni → `42501`;
   - `_driver_id` ma rolę `driver` albo `logistics` i co najmniej jedno auto; brak auta → `P0001`
     „Kierowca nie ma przypisanego auta.”; kilka aut → najstarsze aktywne (to samo zapytanie co
     `przypisz_trase`, `:404-408`);
   - `_typ = 'b2b'`: zamówienie `ready_for_dispatch` (albo `accepted`, jak dziś); pozycje przez
     `safe_dispatch_move` z mroźni wprost do auta kierowcy (bez auta wołającego); `transfer_orders`
     (`recipient_type = 'b2b'`, odbiorca jak w `przypisz_trase`, `:422-426`), `delivery_points`
     (`driver_id`, `truck_id`, `location_id`, `delivery_date` = dzień w `Europe/Warsaw`, ADR-025,
     `status = 'pending'`), `delivery_items` i `transfer_order_items` z partiami; zamówienie `in_route`;
   - `_typ = 'pos'`: ta sama ścieżka co `przypisz_trase('pos', …)` dla jednego zapotrzebowania (towar
     z auta wołającego, przeniesienie do auta kierowcy) z zapisem `truck_id`;
   - wszystko w jednej transakcji; brak towaru → komunikat `check_negative_stock` bez zmian.
   Stare `zaladuj_zamowienie_b2b` dostaje `create or replace` z odmową `P0001` „Wybierz kierowcę
   przy załadunku.” (nie tworzy już zamówień bez przystanku). Ekran woła tylko nową funkcję; brak
   kierowcy blokuje zatwierdzenie w oknie („Wybierz kierowcę.”, W-85/K1).
3. **Potwierdzenie przez odbiorcę.** Nowa funkcja `public.potwierdz_dostawe_odbiorcy(_point_id uuid)
   returns jsonb`, SECURITY DEFINER:
   - blokada wiersza przystanku (`for update`), więc podwójne kliknięcie czeka na pierwsze;
   - wołający jest odbiorcą lokalizacji przystanku: `public.is_b2b_client_for_location(uid,
     location_id)` z rolą `b2b_client` albo `public.is_pos_leader_for_location(uid, location_id)`
     (z rolą `pos_leader`, ADR-034); każdy inny, także kierowca, logistyk, administrator i prezes →
     `42501` „Dostawę potwierdza odbiorca.” (W-85 R5);
   - przystanek `recipient_confirmed = true` → `P0001` „Ta dostawa jest już potwierdzona.” bez
     zmian (W-85/K6); przystanek inny niż `pending` → `P0001` z komunikatem karty;
   - auto: `truck_id`, a przy `null` jedyne auto kierowcy przystanku; brak albo kilka → `P0001`
     „Nie można ustalić auta dostawy.”;
   - dla każdej pozycji `delivery_items` ruch `type = 'delivery'` auto → lokalizacja odbiorcy
     (cała dostawa, W-85 R3; straż stanu ujemnego bez zmian);
   - przystanek: `status = 'delivered'`, `delivered_at`, `recipient_confirmed = true`,
     `recipient_confirmed_at = now()`; potem zamówienie B2B albo zapotrzebowanie punktu
     `delivered` (kolejność: przystanek najpierw, więc gałęzie odbiorcy w strażach przechodzą);
   - zwraca `jsonb` z `id`, statusem i czasem potwierdzenia.
4. **Straże.** `create or replace` z tą samą logiką poza zmianami:
   - `private.straz_zamowien_b2b`: bez przejścia `in_route → delivered` dla `logistics` i `driver`;
     gałąź klienta i zarządu bez zmian. Zmiana statusu przez administratora albo prezesa to korekta
     danych (W-85 Z3), nie potwierdzenie za odbiorcę (W-85 R5): nie przenosi towaru, przystanek
     zostaje `pending` bez `recipient_confirmed`, więc odbiorca dalej widzi go „W drodze”, a stany
     koryguje zarząd jak dziś (korekta stanów); ekranu takiej korekty N16 nie dodaje;
   - straż zapotrzebowań punktu: logistyk (i kierowca, ADR-040) nie ustawia `delivered`;
   - nowa straż `private.straz_statusu_przystanku` (BEFORE UPDATE `delivery_points`): zmiana
     `status` na `delivered`/`partial`, `delivered_at` albo `recipient_confirmed` przy
     `current_user` równym `authenticated` → `42501`. Funkcje SECURITY DEFINER działają jako
     właściciel, więc przechodzą; zwykły UPDATE z aplikacji nie.
5. **Stare funkcje (W-85/K5).** `potwierdz_dostawe` (ta sama sygnatura): odmowa `42501` „Dostawę
   potwierdza odbiorca.” dla każdej roli. `potwierdz_odbior` (ta sama sygnatura): tylko odbiorca
   (bez gałęzi administratora); przystanek `pending` → wywołuje `potwierdz_dostawe_odbiorcy`,
   przystanek dostarczony przed N16 bez potwierdzenia → jak dziś tylko `recipient_confirmed`.
6. **Naprawa utkniętych zamówień (W-85 R9, Z2).** W tej samej migracji, jednorazowo: zamówienia B2B
   `in_route` bez `delivery_points` (przez `transfer_orders.order_id`) wracają do
   `ready_for_dispatch`; straż zamówień wyłączona tylko na czas tego UPDATE (`alter table … disable
   trigger …` i `enable` w tej samej migracji). Ich auto i partie zapisuje tabela
   `private.zaladunki_bez_kierowcy(order_id, truck_id)` (z ruchów `dispatch` starego załadunku).
   `zaladuj_z_kierowca` dla takiego zamówienia przenosi towar z tego auta do auta kierowcy (`transfer`)
   zamiast drugi raz z mroźni i usuwa wpis.
7. **Ekrany.** Okno „Załaduj” z wyborem kierowcy (`lista_kierowcow`) na tablicy; „Dostawy” klienta
   B2B i punktu: sekcja „W drodze” (przystanki `pending` odbiorcy) z „Potwierdzam dostawę” i oknem
   z Z1 oraz „Historia” z 30 dni (W-85 R8); bez przycisku potwierdzenia i pola podpisu w „Trasach” i
   „Auto” (`LogisticsVehicle.tsx`, `DeliveryDetail.tsx`, zapas zapisu wprost w `useDeliveries.ts`
   usunięty). Odświeżanie: `delivery_points` i `b2b_orders` w mapie `src/lib/naZywo.ts` (ADR-033).
8. **Testy (dowody dla Auth i RLS oraz Migracji).** `supabase/tests/n16_dostawa_odbiorcy.sql`:
   - pozytywne: klient B2B i kierownik punktu potwierdzają swój przystanek (stan auta maleje, stan
     odbiorcy rośnie o pozycje, zamówienie i zapotrzebowanie `delivered`; W-85/K3, K4);
   - negatywne dla każdej z 8 ról i konta innego odbiorcy, dla trzech funkcji
     (`potwierdz_dostawe_odbiorcy`, `potwierdz_dostawe`, `potwierdz_odbior`; W-85/K5); zwykły UPDATE
     statusu przystanku i zamówienia przez kierowcę i logistyka → odmowa;
   - drugie potwierdzenie: komunikat i jeden zestaw ruchów (W-85/K6);
   - `zaladuj_z_kierowca`: bez kierowcy odmowa, z kierowcą przystanek i `in_route` (W-85/K1);
     naprawione zamówienie bez drugiego wydania z mroźni;
   - `shctl db reset` od zera i job `baza`; celowe zmiany oczekiwań w `katalog.sql` i testach straży
     z opisem w raporcie.
   E2E: `e2e/lancuch/lancuch.spec.ts` przechodzi nowym przebiegiem (załaduj z kierowcą → odbiorca
   potwierdza), `e2e/dostawy/W-85-*.spec.ts` dla klienta B2B i punktu.

## Rozważane opcje

- **Naprawa starego przebiegu** (kierowca potwierdza, odbiorca drugi raz): odrzucone decyzją
  właściciela (jedno kliknięcie odbiorcy).
- **Funkcja z prawami wołającego i nowe polityki INSERT `inventory_moves` dla klienta B2B**: daje
  klientowi ogólny zapis ruchów; odrzucone na rzecz SECURITY DEFINER z kontrolą wołającego (ADR-014).
- **Auto ustalane zawsze z `leader_id` kierowcy** bez kolumny: niejednoznaczne przy kilku autach;
  kolumna `truck_id` jest addytywna i tania.
- **Usunięcie `potwierdz_dostawe`**: łamie expand/contract; zostaje z odmową do kolejnego wydania.

## Konsekwencje

- Zgodność wstecz: nowa kolumna jest opcjonalna, nowe funkcje są dodatkowe, stare mają te same
  sygnatury. Stara aplikacja (Lovable, baza w chmurze bez tych migracji) działa jak dziś; na nowym
  schemacie jej „Załaduj” i potwierdzenie kierowcy dostają czytelną odmowę zamiast cichego błędu, a
  potwierdzenie odbiorcy działa przez `potwierdz_odbior`. To zamierzona zmiana reguły (W-85 R5, R7).
- Usunięcie kolumn podpisu i starej funkcji: dopiero w kolejnym wydaniu, osobną decyzją.
- Cofnięcie: migracja przywracająca poprzednie definicje straży, `potwierdz_dostawe`,
  `potwierdz_odbior`, `zaladuj_zamowienie_b2b` i `przypisz_trase` (treść z migracji wskazanych w
  „Kontekście”); kolumna, tabela naprawy i nowe funkcje zostają do kolejnego wydania. Naprawionych
  zamówień nie cofamy (wracają na tablicę, co jest stanem poprawnym).
