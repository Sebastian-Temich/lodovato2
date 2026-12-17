# Baza i RLS

[Spis treści](README.md)

Schemat bazy powstaje wyłącznie z plików w `supabase/migrations/`. Jeśli ten rozdział różni się od
migracji albo testów pgTAP, obowiązują migracje i testy.

## Schematy

| Schemat | Przeznaczenie |
|---|---|
| `public` | Tabele, widoki i funkcje dostępne przez Data API; każda tabela ma RLS |
| `private` | Funkcje pomocnicze polityk i triggerów; niedostępny przez Data API |
| `auth` | Konta Supabase Auth; trigger `on_auth_user_created` zakłada profil i alert dla administratora |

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

Skróty: **Z** zarząd (`admin`, `ceo`), **PR** `production_manager`, **MG** `warehouse`,
**LO** `logistics`, **KI** `driver`, **PU** `pos_leader`, **KL** `b2b_client`. „Wszystkie” to każda
rola. Wpis znaczy, że rola może wykonać operację na co najmniej części wierszy; większość ról widzi i
zmienia tylko wiersze powiązane ze swoim punktem, zamówieniem albo trasą.

| Tabela | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `alerts` | Z | Z, LO | Z | Z |
| `b2b_allocations` | Z, KL | Z | Z | Z |
| `b2b_order_items` | Z, MG, LO, KL | Z | Z | Z |
| `b2b_orders` | Z, MG, LO, KI, KL | Z, KL | Z, LO, KI, KL | Z |
| `b2b_reservations` | Z, LO, KL | Z, LO | Z, LO, KL | Z, LO |
| `delivery_items` | Z, MG, LO, KI, PU, KL | Z, MG, LO | brak | Z |
| `delivery_points` | Z, MG, LO, KI, PU, KL | Z, MG, LO | LO, KI, PU, KL | Z |
| `dry_products` | Wszystkie | Z | Z | Z |
| `dry_stock_report_items` | Z, LO, PU | PU | brak | brak |
| `dry_stock_reports` | Z, LO, PU | PU | brak | brak |
| `flavors` | Wszystkie | Z, PR | Z | Z |
| `ice_classics` | Wszystkie | Z | Z | Z |
| `inventory_moves` | Z, PR, MG, LO, KI, PU | Z, PR, MG, LO, KI, PU (tylko ruchy swojego punktu) | PR (własne ruchy produkcji) | Z |
| `location_stocks` | Wszystkie | Z, MG | Z, MG | Z |
| `point_employees` | Z, PU | Z | Z | Z |
| `pos_classic_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_daily_reports` | Z, PU | Z, PU | PU | PU |
| `pos_dry_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_ice_optimal_levels` | Wszystkie | Z | Z | Z |
| `pos_inventories` | Z, LO, PU | PU | brak | brak |
| `pos_inventory_dry_items` | Z, LO, PU | PU | brak | brak |
| `pos_inventory_items` | Z, LO, PU | PU | brak | brak |
| `pos_locations` | Wszystkie | Z | Z | Z |
| `pos_request_items` | Z, LO, PU | LO, PU | brak | brak |
| `pos_request_shortage_items` | Z, LO, PU | PU | brak | brak |
| `pos_requests` | Z, LO, PU | PU | Z, LO, PU | brak |
| `pos_shortage_reports` | Z, PU | Z, PU | PU | PU |
| `pos_shortage_results` | Z, LO, PU | PU | brak | brak |
| `production_batches` | Wszystkie | Z, PR | Z, PR, MG | Z |
| `profiles` | Wszystkie, także konto bez roli (co najmniej własny) | Z | Wszystkie (tylko nazwa) | Z |
| `transfer_order_items` | Wszystkie | Z, MG, LO | brak | Z |
| `transfer_orders` | Wszystkie | Z, MG, LO | Z, MG | Z |
| `user_roles` | Wszystkie (własna rola; Z wszystkie) | Z | Z | Z |
| `uprawnienia_widokow` | Wszystkie (własna rola; `admin` całość) | brak | brak | brak |
| `uprawnienia_widokow_historia` | `admin` | brak | brak | brak |

Tabela powtarza stan oczekiwany z `supabase/tests/rls_macierz.sql`. Ten test sprawdza każdą komórkę
dla 8 ról, konta bez roli i użytkownika niezalogowanego. Nowa tabela w `public` bez wpisu w macierzy
czerwieni CI.

„Brak” przy zapisie nie znaczy, że danych nie da się zmienić: część zapisów idzie przez funkcje
`SECURITY DEFINER` opisane niżej.

## Funkcje ról

| Funkcja | Odpowiada na pytanie |
|---|---|
| `public.has_role(uuid, app_role)` | Czy osoba ma daną rolę |
| `public.is_admin_or_ceo(uuid)` | Czy osoba jest w zarządzie |
| `public.is_pos_leader_for_location(uuid, uuid)` | Czy osoba ma rolę `pos_leader` i prowadzi ten punkt |
| `public.is_b2b_client_for_location(uuid, uuid)` | Czy osoba jest klientem tej lokalizacji |
| `private.has_any_role()` | Czy zalogowana osoba ma jakąkolwiek rolę |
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
| `zaladuj_zamowienie_b2b` | Załadunek zamówienia na auto | `useLogistics.ts` |
| `skompletuj_zapotrzebowanie` | Załadunek zapotrzebowania punktu | `POSOrderResolver.tsx` |
| `przypisz_trase` | Zlecenie i punkt trasy dla kierowcy | `useLogistics.ts` |
| `lista_kierowcow` | Kierowcy z aktualną rolą i autem | `useDrivers.ts` |
| `potwierdz_dostawe` | Wynik dostawy z ruchem z auta do odbiorcy | `useDeliveries.ts`, `useLogistics.ts` |
| `potwierdz_odbior` | Potwierdzenie odbioru przez punkt albo klienta | `useIncomingDeliveries.ts` |
| `submit_pos_inventory_v2` | Inwentaryzacja punktu i zapotrzebowanie z braków | `usePOSInventory.ts` |
| `get_pos_live_shortages` | Bieżące braki punktu | `usePOSInventory.ts`, `useAdminPOSOverview.ts` |
| `verify_employee_pin` | Sprawdzenie PIN-u pracownika punktu | `usePOS.ts` |
| `archiwizuj_rekord` | Archiwizacja i przywrócenie rekordu (zarząd) | `useArchive.ts` |
| `zapisz_uprawnienia_widokow`, `wersja_uprawnien_widokow` | Zapis i wersja matrycy widoków | `useUprawnieniaWidokow.ts` |

`archiwizuj_rekord` obsługuje tylko `delivery_points`, `b2b_orders`, `pos_requests` i
`transfer_orders`. Gdy rekord nie istnieje albo jest już w żądanym stanie, zwraca błąd.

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
| `straz_zamowien_b2b` | `b2b_orders` | Logistyka, kierowca i klient zmieniają tylko dozwolone stany |
| `nadaj_numer_zamowienia_b2b`, `chron_numer_zamowienia_b2b` | `b2b_orders` | Numer zamówienia nadaje baza i nikt go nie zmienia |
| `trg_deactivate_reservations` | `b2b_orders` | Zakończone zamówienie zwalnia rezerwacje |
| `straz_rezerwacji_klienta` | `b2b_reservations` | Klient nie zmienia treści rezerwacji |
| `straz_odbiorcy_dostawy` | `delivery_points` | Odbiorca zmienia tylko pola potwierdzenia |
| `straz_potwierdzenia_odbioru` | `delivery_points` | Kierowca nie potwierdza za odbiorcę, odbiorca nie cofa potwierdzenia |
| `straz_zapotrzebowan_punktu` | `pos_requests` | Punkt domyka tylko dostarczone zapotrzebowanie |
| `guard_archive_*` | Tabele z archiwum | Pola archiwum zmienia tylko zarząd |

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
4. Dopisz testy: nową tabelę w `rls_macierz.sql`, obiekty w `katalog.sql`, zachowanie w osobnym pliku.
5. Sprawdź lokalnie: `shctl db reset --projekt lodovato`, potem `shctl db test --projekt lodovato`.
6. Dla tabeli z łańcucha zamówień dodaj wpis w publikacji i w mapie ([Zmiany na żywo](zmiany-na-zywo.md)).
7. Porównaj `src/integrations/supabase/types.ts` z artefaktem CI `typy-lokalne`.
8. Dodaj wiersz w [Migracjach](migracje.md).
