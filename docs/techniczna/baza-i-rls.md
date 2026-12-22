# Baza i RLS

[Spis treści](README.md)

Schemat bazy powstaje wyłącznie z plików w `supabase/migrations/`. Jeśli ten rozdział różni się od
migracji albo testów pgTAP, obowiązują migracje i testy.

## Schematy

| Schemat | Przeznaczenie |
|---|---|
| `public` | Tabele, widoki i funkcje dostępne przez Data API; każda tabela ma RLS |
| `private` | Funkcje pomocnicze polityk i triggerów oraz tabele stanu haseł i zgód (N18); niedostępny przez Data API |
| `auth` | Konta Supabase Auth; trigger `on_auth_user_created` zakłada profil i alert dla administratora, a triggery N18 pilnują zgody na konto i zakładają stan hasła |

## Tabele

| Obszar | Tabele |
|---|---|
| Konta i role | `profiles`, `user_roles`, `point_employees` |
| Uprawnienia widoków | `uprawnienia_widokow`, `uprawnienia_widokow_historia` |
| Katalog | `flavors`, `ice_classics`, `dry_products`, `pos_locations` |
| Produkcja i magazyn | `production_batches`, `inventory_moves`, `location_stocks` |
| Zamówienia B2B | `b2b_orders`, `b2b_order_items`, `b2b_reservations`, `b2b_allocations` |
| Transfery i dostawy | `transfer_orders`, `transfer_order_items`, `delivery_points`, `delivery_items` |
| Zapotrzebowania punktów | `pos_requests`, `pos_request_items`, `pos_request_shortage_items` |
| Inwentaryzacje punktów | `pos_inventories`, `pos_inventory_items`, `pos_inventory_dry_items`, `pos_shortage_results` |
| Stany optymalne punktów | `pos_ice_optimal_levels`, `pos_classic_optimal_levels`, `pos_dry_optimal_levels` |
| Raporty | `pos_daily_reports`, `pos_shortage_reports`, `dry_stock_reports`, `dry_stock_report_items` |
| Alerty | `alerts` |

`pos_locations` obejmuje wszystkie miejsca z towarem: mroźnię, magazyn suchy, punkty sprzedaży,
klientów B2B i auta. Kolumna `leader_id` wiąże miejsce z osobą: kierownikiem punktu, klientem albo
kierowcą.

Mroźnia centralna ma stały identyfikator, używany w kodzie i w funkcjach bazy. Trigger odrzuca
produkcję do innego miejsca.

## Dostęp ról do tabel

Każda polityka działa dla `authenticated`. Użytkownik niezalogowany (`anon`) nie ma dostępu do żadnej
tabeli, a konto bez roli widzi tylko własny profil.

Skróty: **Z** zarząd, czyli `admin` (polityki pytają `is_admin_or_ceo`, więc obejmują też wartość `ceo`, której
od N17 nikt nie ma i nie da się nadać), **PR** `production_manager`, **MG** `warehouse`,
**LO** `logistics`, **KI** `driver`, **PU** `pos_leader`, **KL** `b2b_client`. „Wszystkie” to każda
rola. Wpis znaczy, że rola może wykonać operację na co najmniej części wierszy; większość ról widzi i
zmienia tylko wiersze powiązane ze swoim punktem, zamówieniem albo trasą.

Od N16 kierowca ma uprawnienia logistyka: polityki i straże panelu logistyki pytają
`private.ma_uprawnienia_logistyki(uid)` (rola `logistics` albo `driver`), a role w `user_roles` zostają
osobne ([ADR-040](../04-plan/adr/ADR-040-kierowca-z-uprawnieniami-logistyka-n16.md)). INSERT
`delivery_items`, `delivery_points` i `transfer_order_items` kierowcy ma „nie” w tabeli, bo sonda macierzy
pisze do cudzego zlecenia; do własnego zlecenia kierowca zapisuje jak logistyk.

| Tabela | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `alerts` | Z | Z, LO, KI | Z | Z |
| `b2b_allocations` | Z, KL | Z | Z | Z |
| `b2b_order_items` | Z, MG, LO, KI, KL | Z | Z | Z |
| `b2b_orders` | Z, MG, LO, KI, KL | Z, KL | Z, LO, KI, KL | Z |
| `b2b_reservations` | Z, LO, KI, KL | Z, LO, KI | Z, LO, KI, KL | Z, LO, KI |
| `delivery_items` | Z, MG, LO, KI, PU, KL | Z, MG, LO | brak | Z |
| `delivery_points` | Z, MG, LO, KI, PU, KL | Z, MG, LO | LO, KI, PU, KL | Z |
| `dry_products` | Wszystkie | Z | Z | Z |
| `dry_stock_report_items` | Z, LO, KI, PU | PU | brak | brak |
| `dry_stock_reports` | Z, LO, KI, PU | PU | brak | brak |
| `flavors` | Wszystkie | Z, PR | Z | Z |
| `ice_classics` | Wszystkie | Z | Z | Z |
| `inventory_moves` | Z, PR, MG, LO, KI, PU | Z, PR, MG, LO, KI, PU (tylko ruchy swojego punktu) | PR (własne ruchy produkcji) | Z |
| `location_stocks` | Wszystkie | Z, MG | Z, MG | Z |
| `point_employees` | Z, PU | Z | Z | Z |
| `pos_classic_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_daily_reports` | Z, PU | Z, PU | PU | PU |
| `pos_dry_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_ice_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_inventories` | Z, LO, KI, PU | PU | brak | brak |
| `pos_inventory_dry_items` | Z, LO, KI, PU | PU | brak | brak |
| `pos_inventory_items` | Z, LO, KI, PU | PU | brak | brak |
| `pos_locations` | Wszystkie | Z | Z | Z |
| `pos_request_items` | Z, LO, KI, PU | LO, KI, PU | brak | brak |
| `pos_request_shortage_items` | Z, LO, KI, PU | PU | brak | brak |
| `pos_requests` | Z, LO, KI, PU | PU | Z, LO, KI, PU | brak |
| `pos_shortage_reports` | Z, PU | Z, PU | PU | PU |
| `pos_shortage_results` | Z, LO, KI, PU | PU | brak | brak |
| `production_batches` | Wszystkie | Z, PR | Z, PR, MG | Z |
| `profiles` | Wszystkie, także konto bez roli (co najmniej własny) | Z | Wszystkie (tylko nazwa) | Z |
| `transfer_order_items` | Wszystkie | Z, MG, LO | brak | Z |
| `transfer_orders` | Wszystkie | Z, MG, LO, KI | Z, MG | Z |
| `user_roles` | Wszystkie (własna rola; Z wszystkie) | Z | Z | Z |
| `uprawnienia_widokow` | Wszystkie (własna rola; `admin` całość) | brak | brak | brak |
| `uprawnienia_widokow_historia` | `admin` | brak | brak | brak |

Tabela powtarza stan oczekiwany z `supabase/tests/rls_macierz.sql`. Ten test sprawdza każdą komórkę
dla 8 ról, konta bez roli i użytkownika niezalogowanego. Nowa tabela w `public` bez wpisu w macierzy
czerwieni CI.

„Brak” przy zapisie nie znaczy, że danych nie da się zmienić: część zapisów idzie przez funkcje
`SECURITY DEFINER` opisane niżej.

## Blokada sesji (N18)

Tabela dostępu wyżej dotyczy konta z własnym hasłem i aktualnym tokenem. Funkcja
`private.sesja_zablokowana()` zwraca `true`, gdy zalogowana osoba:

- ma hasło tymczasowe (`private.stan_hasla.haslo_tymczasowe`);
- używa tokenu wydanego przed `sesje_wazne_od`, czyli sprzed zmiany hasła albo „Resetuj”;
- nie ma wiersza w `private.stan_hasla` (błąd danych, więc odmowa).

Dla `anon` i `service_role` zwraca `false`. Blokada działa w trzech miejscach:

1. Pomocniki `has_role`, `is_admin_or_ceo` i `has_any_role` zwracają zablokowanej osobie `false`, gdy pyta o
   siebie. `is_pos_leader_for_location` i `ma_uprawnienia_logistyki` dziedziczą to po `has_role`. Pytanie o inne
   konto, np. lista kierowców, działa bez zmian.
2. Każda z 35 tabel `public` ma politykę `AS RESTRICTIVE` „Blokada sesji (N18)” dla `authenticated`. **Nowa
   tabela wymaga własnej takiej polityki**; pilnuje tego `katalog.sql`.
3. Edge functions `admin-users` i `update-b2b-order` pytają RPC `czy_sesja_zablokowana` i odpowiadają 403.

| Tabela w `private` | Zawartość |
|---|---|
| `stan_hasla` | Dla każdego konta: czy hasło jest tymczasowe, od kiedy tokeny są ważne, kiedy zmieniono hasło. Samego hasła tu nie ma |
| `zgody_zalozenia` | Jednorazowe zgody na założenie konta: adres i ważność 5 minut |

Konto założone przez Supabase Auth jest tymczasowe. Konto wstawione wprost do bazy jako `postgres` (seed,
pgTAP) nie jest. Konta istniejące w chwili migracji N18 dostały hasło tymczasowe.

## Funkcje ról

| Funkcja | Odpowiada na pytanie |
|---|---|
| `public.has_role(uuid, app_role)` | Czy osoba ma daną rolę |
| `public.is_admin_or_ceo(uuid)` | Czy osoba jest w zarządzie (`admin`; nazwa i warunek na `ceo` zostają do kontrakcji po N17) |
| `public.is_pos_leader_for_location(uuid, uuid)` | Czy osoba ma rolę `pos_leader` i prowadzi ten punkt |
| `public.is_b2b_client_for_location(uuid, uuid)` | Czy osoba jest klientem tej lokalizacji |
| `private.has_any_role()` | Czy zalogowana osoba ma jakąkolwiek rolę |
| `private.ma_uprawnienia_logistyki(uuid)` | Czy osoba ma uprawnienia panelu logistyki (`logistics` albo `driver`, N16) |
| `private.sesja_zablokowana()` | Czy zalogowana osoba ma hasło tymczasowe albo nieaktualny token (N18) |
| `private.zamowienia_kierowcy()` | Zamówienia z tras zalogowanego kierowcy |
| `private.zamowienia_odbiorcy(text)` | Dostarczone zamówienia albo zapotrzebowania zalogowanego odbiorcy |

## Operacje (RPC)

| Funkcja | Działanie | Skąd wołana |
|---|---|---|
| `zarejestruj_partie` | Partia z ruchem produkcji do mroźni | `useBatches.ts` |
| `zmien_ilosc_partii` | Zmiana ilości partii z ruchem korygującym | `useBatches.ts` |
| `wydaj_z_mrozni` | Wydanie z mroźni ze zleceniem i dostawą | `useInventory.ts` |
| `safe_dispatch_move` | Pojedynczy ruch towaru z kontrolą stanu | `useLogistics.ts`, `POSOrderResolver.tsx` |
| `adjust_freezer_stock`, `adjust_freezer_inventory_bulk` | Korekta stanu mroźni | `useAdminAdjustment.ts` |
| `submit_b2b_order` | Zamówienie klienta z rezerwacją i limitem alokacji | `useB2B.ts` |
| `get_b2b_availability` | Dostępność smaków dla klienta | `useB2B.ts` |
| `zamien_pozycje_zamowienia_b2b` | Podmiana pozycji i rezerwacji zamówienia | Edge function `update-b2b-order` |
| `zaladuj_z_kierowca` | Załadunek zamówienia B2B albo zapotrzebowania na auto wybranego kierowcy: ruch z mroźni na auto, zlecenie, przystanek z `truck_id` i stan `in_route` w jednej transakcji (N16) | `useLogistics.ts` |
| `zaladuj_zamowienie_b2b` | Od N16 zawsze odmawia („Wybierz kierowcę przy załadunku.”); sygnatura zostaje dla starej aplikacji | nieużywana |
| `skompletuj_zapotrzebowanie` | Załadunek zapotrzebowania punktu | `POSOrderResolver.tsx` |
| `przypisz_trase` | Zlecenie i punkt trasy dla kierowcy; od N16 zapisuje auto w `delivery_points.truck_id` | `useLogistics.ts` |
| `lista_kierowcow` | Osoby z rolą `driver` albo `logistics` i autem | `useDrivers.ts` |
| `potwierdz_dostawe_odbiorcy` | Potwierdzenie dostawy przez odbiorcę: ruch `delivery` z auta przystanku do odbiorcy, przystanek i zamówienie `delivered` (N16) | `useIncomingDeliveries.ts` |
| `potwierdz_dostawe` | Od N16 zawsze odmawia („Dostawę potwierdza odbiorca.”); sygnatura zostaje dla starej aplikacji | nieużywana |
| `potwierdz_odbior` | Potwierdzenie przystanku dostarczonego przed N16; tylko odbiorca, `SECURITY DEFINER` od N16 | `useIncomingDeliveries.ts` |
| `submit_pos_inventory_v2` | Inwentaryzacja punktu i zapotrzebowanie z braków | `usePOSInventory.ts` |
| `get_pos_live_shortages` | Bieżące braki punktu | `usePOSInventory.ts`, `useAdminPOSOverview.ts` |
| `verify_employee_pin` | Sprawdzenie PIN-u pracownika punktu | `usePOS.ts` |
| `archiwizuj_rekord` | Archiwizacja i przywrócenie rekordu (zarząd) | `useArchive.ts` |
| `zapisz_uprawnienia_widokow`, `wersja_uprawnien_widokow` | Zapis i wersja matrycy widoków | `useUprawnieniaWidokow.ts` |
| `stan_mojego_hasla` | Czy hasło wołającego jest tymczasowe i czy jego token jest aktualny; działa także przy blokadzie (N18) | `AuthContext.tsx`, `konto-haslo` |
| `czy_sesja_zablokowana` | Blokada wołającego (N18) | `admin-users`, `update-b2b-order` |
| `konto_zgoda_zalozenia`, `konto_cofnij_zgode` | Zgoda na założenie konta i jej wycofanie; tylko `service_role` (N18) | `admin-users` |
| `haslo_oznacz_tymczasowe` | Hasło tymczasowe i unieważnienie wydanych tokenów; tylko `service_role` (N18) | `admin-users` |
| `haslo_zakoncz_zmiane` | Hasło własne i unieważnienie wydanych tokenów; tylko `service_role` (N18) | `konto-haslo` |
| `konto_usun_sesje` | Usunięcie sesji konta w Supabase Auth; tylko `service_role` (N18) | `admin-users`, `konto-haslo` |

`archiwizuj_rekord` obsługuje tylko `delivery_points`, `b2b_orders`, `pos_requests` i
`transfer_orders`. Gdy rekord nie istnieje albo jest już w żądanym stanie, zwraca błąd.

### Dostawy od N16

Dostawę potwierdza wyłącznie odbiorca: klient B2B lokalizacji (`is_b2b_client_for_location`) albo
kierownik punktu (`is_pos_leader_for_location`). Przebieg i odpowiedzialność funkcji:

1. Logistyk albo kierowca woła `zaladuj_z_kierowca(źródło, id, kierowca)`. Bez kierowcy, przy kierowcy bez
   auta albo kliencie bez lokalizacji funkcja odmawia i niczego nie zapisuje.
2. Przystanek ma `status = 'pending'` i `truck_id` auta kierowcy. Zamówienie albo zapotrzebowanie ma `in_route`.
3. Odbiorca woła `potwierdz_dostawe_odbiorcy(przystanek)`. Funkcja blokuje przystanek, odrzuca drugie
   potwierdzenie („Ta dostawa jest już potwierdzona.”), przenosi towar z `truck_id` (dla przystanków sprzed
   N16: z jedynego auta kierowcy) do odbiorcy i ustawia `delivered`.
4. Status przystanku, pola potwierdzenia i przejście zamówienia do `delivered` zmieniają wyłącznie te funkcje:
   pilnują tego straże z tabeli niżej.

Migracja N16 jednorazowo naprawia zamówienia B2B `in_route` bez przystanku (załadunek bez kierowcy sprzed
N16): zapisuje ich towar na aucie w `private.zaladunki_bez_kierowcy` i przywraca stan `ready_for_dispatch`.
Ponowne „Załaduj” przenosi ten towar ze starego auta na auto wybranego kierowcy, bez drugiego wydania z mroźni.
Powody: [ADR-039](../04-plan/adr/ADR-039-dostawe-potwierdza-odbiorca-n16.md).

## Zasady funkcji

- Funkcja `SECURITY DEFINER` sama sprawdza wołającego (`auth.uid()` i aktualna rola) przed pierwszym
  odczytem, bo omija RLS.
- `PUBLIC` i `anon` nie mają `EXECUTE` na żadnej funkcji `SECURITY DEFINER`. Pilnuje tego
  `supabase/tests/katalog.sql`.
- Nowe funkcje mają `set search_path = ''` i pełne nazwy obiektów.
- Operacje magazynowe blokują partię w lokalizacji (`pg_advisory_xact_lock`), więc dwa równoległe
  wydania nie zejdą poniżej zera.

Powody: [ADR-013](../04-plan/adr/ADR-013-granty-funkcji-security-definer-n4.md),
[ADR-014](../04-plan/adr/ADR-014-kontrola-wywolujacego-w-rpc-n4.md),
[ADR-011](../04-plan/adr/ADR-011-funkcja-stanu-i-serializacja-wydan.md).

## Triggery i strażnicy

Polityka RLS nie widzi poprzedniej wartości wiersza. Ograniczenia typu „tę kolumnę wolno zmienić tylko
w ten sposób” sprawdzają triggery.

| Trigger | Tabela | Pilnuje |
|---|---|---|
| `block_negative_stock` | `inventory_moves` | Stan partii w miejscu wydania nie schodzi poniżej zera |
| `trg_validate_production_move` | `inventory_moves` | Produkcja trafia tylko do mroźni centralnej |
| `nadaj_numer_partii` | `production_batches` | Numer partii nadaje baza |
| `straz_zamowien_b2b` | `b2b_orders` | Logistyka, kierowca i klient zmieniają tylko dozwolone stany; od N16 nikt poza funkcjami potwierdzenia nie ustawia `delivered` |
| `nadaj_numer_zamowienia_b2b`, `chron_numer_zamowienia_b2b` | `b2b_orders` | Numer zamówienia nadaje baza i nikt go nie zmienia |
| `trg_deactivate_reservations` | `b2b_orders` | Zakończone zamówienie zwalnia rezerwacje |
| `straz_rezerwacji_klienta` | `b2b_reservations` | Klient nie zmienia treści rezerwacji |
| `straz_odbiorcy_dostawy` | `delivery_points` | Odbiorca zmienia tylko pola potwierdzenia |
| `straz_potwierdzenia_odbioru` | `delivery_points` | Kierowca nie potwierdza za odbiorcę, odbiorca nie cofa potwierdzenia |
| `straz_n16_statusu_przystanku` | `delivery_points` | Status, `delivered_at` i potwierdzenie przystanku zmieniają tylko funkcje bazy (N16) |
| `straz_zapotrzebowan_punktu` | `pos_requests` | Punkt domyka tylko dostarczone zapotrzebowanie; logistyka i kierowca nie ustawiają `delivered` (N16) |
| `guard_archive_*` | Tabele z archiwum | Pola archiwum zmienia tylko zarząd |
| `straz_roli_bez_prezesa` | `user_roles` | `INSERT` i `UPDATE` ustawiający rolę `ceo` przez `authenticated`, `anon` albo `service_role` kończy się błędem „Rola prezes nie istnieje. Wybierz Administrator.” (N17, funkcja `private.straz_roli_bez_prezesa`, `SECURITY INVOKER`) |
| `straz_zakladania_kont` | `auth.users` | Supabase Auth zakłada konto tylko na adres z ważną zgodą i ją zużywa; bez zgody „Konto zakłada tylko administrator.” (N18) |
| `zaloz_stan_hasla` | `auth.users` | Każde nowe konto ma wiersz w `private.stan_hasla` (N18) |

## Widoki bazy

| Widok | Zawartość |
|---|---|
| `current_stock` | Stan partii w każdej lokalizacji, policzony z ruchów |
| `freezer_summary` | Mroźnia centralna: pełne i resztki na smak |
| `location_effective_stock` | Stan na smak: w punkcie z ostatniej inwentaryzacji, gdzie indziej z ruchów |
| `pos_location_summary` | Zajętość witryny i szafy punktu |
| `braki_suche_najnowsze` | Najnowsze braki produktów suchych w punktach |

Widoki mają `security_invoker`, więc stosują RLS osoby, która je czyta.

## Zmiana w bazie krok po kroku

1. Załóż nowy plik `supabase/migrations/RRRRMMDDGGMMSS_opis.sql`. Istniejących nie zmieniaj.
2. Zachowaj zgodność wstecz: poprzednia wersja aplikacji musi działać na nowym schemacie.
3. Wpisz w nagłówku migracji sposób cofnięcia.
4. Nowej tabeli w `public` dodaj RLS i politykę „Blokada sesji (N18)”, taką samą jak w migracji
   `20261221230500_n18_haslo_tymczasowe.sql`.
5. Dopisz testy: nową tabelę w `rls_macierz.sql`, obiekty w `katalog.sql`, zachowanie w osobnym pliku.
6. Sprawdź lokalnie: `shctl db reset --projekt lodovato`, potem `shctl db test --projekt lodovato`.
7. Dla tabeli z łańcucha zamówień dodaj wpis w publikacji i w mapie ([Zmiany na żywo](zmiany-na-zywo.md)).
8. Porównaj `src/integrations/supabase/types.ts` z artefaktem CI `typy-lokalne`.
9. Dodaj wiersz w [Migracjach](migracje.md).
