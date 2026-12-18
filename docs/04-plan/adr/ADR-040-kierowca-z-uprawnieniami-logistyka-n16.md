# ADR-040: Kierowca z uprawnieniami logistyka — jeden panel, jedna funkcja roli w bazie

Status: proponowana
Data: 2026-12-18

## Kontekst

Właściciel (2026-12-18, odpowiedź 4): kierowca widzi i robi wszystko to, co logistyk, także na
tablicy; widoki „Auto” i „Trasy” zostają osobno, role i konta się nie zmieniają (karta W-86). Stan:

1. **Ekran.** Kierowca i logistyk mają już wspólny panel `logistyka` (`/logistics`, `src/lib/widoki.ts`,
   `src/App.tsx:110-116`) i w matrycy domyślnej te same pary widoków
   (`20261209101500_…sql:79-96`). Administrator mógł część wyłączyć. Ekran nie rozróżnia ról, ale
   zawęża dane do zalogowanego: „Trasy” (`LogisticsDriverRoute.tsx` przez `useLogisticsDeliveries`,
   `src/hooks/useLogistics.ts:560`, `.eq('driver_id', user.id)`) i „Auto” (`useLogisticsTruckId`,
   `useTruckStock`).
2. **Baza.** Kierowca nie ma wielu uprawnień logistyka:
   - `b2b_orders` SELECT i UPDATE tylko dla zamówień ze swojej trasy (`20261205232732_…sql:46-71`),
     brak SELECT `b2b_order_items`, brak `b2b_reservations` (`20260305234953_…sql:49-54`);
   - brak INSERT `transfer_orders`, `transfer_order_items`, `delivery_points`, `delivery_items`
     (`20261205232732_…sql:84-119`); SELECT `delivery_points` tylko swoich (`20260206140828_…sql:330`);
   - brak dostępu do `pos_requests` i `pos_request_items` (`20260305230827_…sql:22-28`,
     `20260312234055_…sql:1`) i bez wyjątku w straży zapotrzebowań (`20261206095804_…sql:168-171`);
   - brak SELECT raportów braków suchych i inwentaryzacji punktów (`20260305230827_…sql:95,127`,
     `20260311220749_…sql:70-123`) i INSERT alertów `warning` (`20261205232732_…sql:137`);
   - straż `private.straz_zamowien_b2b`: przejścia logistyka tylko dla `logistics`;
   - funkcje `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow`
     (`20261206133239_…sql:291,388,532`) i `zaladuj_zamowienie_b2b` odmawiają kierowcy.
   Wspólne już dziś: ruchy `inventory_moves`, `safe_dispatch_move`, zwroty (wstawiane wprost),
   mroźnia (`wydaj_z_mrozni`), profile.
3. `delivery_items` nie ma odczytu całości dla logistyka (tylko `dp.driver_id = uid`), więc trasy
   innych kierowców pokazałyby przystanki bez pozycji.

## Decyzja

Migracja `<ts>_n16_kierowca_logistyka.sql` (po migracji ADR-039):

1. **Jedna funkcja roli.** `private.ma_uprawnienia_logistyki(_uid uuid) returns boolean` (SQL,
   STABLE, SECURITY DEFINER, `search_path = ''`): `public.has_role(_uid, 'logistics') or
   public.has_role(_uid, 'driver')`. Grant tylko `authenticated`.
2. **Polityki i straże.** Każde miejsce z punktu 2 „Kontekstu”, które dziś sprawdza `has_role(…,
   'logistics')` dla czynności panelu logistyki, dostaje `private.ma_uprawnienia_logistyki(auth.uid())`
   (`alter policy` albo `drop` i `create` z tą samą treścią poza warunkiem roli). Straże
   `straz_zamowien_b2b` i zapotrzebowań punktu: gałąź logistyka obejmuje kierowcę, bez przejść do
   `delivered` (ADR-039 pkt 4). Polityki „własnej trasy” kierowcy zostają (są podzbiorem).
3. **Odczyt pozycji dostaw.** Nowa polityka SELECT `delivery_items` dla
   `private.ma_uprawnienia_logistyki(auth.uid())` (logistyk i kierowca czytają pozycje wszystkich tras).
4. **Funkcje.** `create or replace` z tą samą sygnaturą i treścią poza kontrolą roli:
   `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow` (logistyk, kierowca, magazyn,
   administrator). `zaladuj_z_kierowca` wpuszcza kierowcę już od migracji ADR-039 (T63) i tu się nie
   zmienia. Kontrola „auto wołającego” zostaje tylko tam, gdzie towar wychodzi z auta wołającego:
   `przypisz_trase` i ścieżka `pos` w `zaladuj_z_kierowca` (kierowca przypisuje trasę ze swojego
   auta, jak logistyk ze swojego); ścieżka `b2b` wydaje z mroźni wprost do auta wybranego kierowcy.
5. **Matryca (W-86 Z5).** Migracja jednorazowo ustawia `dozwolony = true` dla każdej pary (widok
   panelu `logistyka`, `driver`) i dopisuje wpis w `uprawnienia_widokow_historia` (autor: migracja);
   pary innych ról bez zmian. Dalej administrator wyłącza widoki kierowcy na ekranie „Uprawnienia”
   (W-86 R3).
6. **„Trasy” wszystkich kierowców (W-86/K6).** Widok „Trasy” pokazuje trasy wszystkich kierowców z
   dnia, z filtrem „Kierowca” (domyślnie wszyscy), dla logistyka i kierowcy; zapytanie bez
   `.eq('driver_id', user.id)` (RLS po pkt 2–3 i tak ogranicza dane do tych ról). „Auto” zostaje
   widokiem własnego auta.
7. **Testy (dowody dla Auth i RLS oraz Migracji).** `supabase/tests/n16_kierowca_logistyka.sql`: dla
   każdej tabeli i funkcji z pkt 2–4 test pozytywny dla `driver` (także odczyt tras i punktów innego
   kierowcy, zwrot, wydanie z mroźni, przyjęcie, kompletacja i załadunek) i negatywny dla
   `production`, `warehouse` (poza `lista_kierowcow`), `b2b_client`, `pos_leader` (W-86/K2, K5); pgTAP
   matrycy: kierowca ma wszystkie pary panelu logistyki, liczba par innych ról bez zmian (W-86/K4).
   Celowe zmiany oczekiwań: `rls_macierz.sql` (komórki `driver` w tabelach z pkt 2–3) i `katalog.sql`,
   z listą w raporcie zadania. `shctl db reset` od zera i job `baza`.

## Rozważane opcje

- **Połączenie ról** (kierowca = logistyk w `user_roles`): sprzeczne z W-86 R5 (role zostają osobne)
  i zmienia dane kont; odrzucone.
- **Dopisanie `or has_role(…, 'driver')` w każdej polityce osobno**: więcej miejsc do pominięcia przy
  kolejnych zmianach; jedna funkcja jest jak `is_pos_leader_for_location` w ADR-034.
- **Tylko odczyt dla kierowcy**: tablica z czynnościami kończącymi się błędem (W-86 Z4); odrzucone.

## Konsekwencje

- Zgodność wstecz: tylko rozszerzenie uprawnień i nowa funkcja pomocnicza; schemat tabel bez zmian.
  Stara aplikacja działa jak dziś, kierowca dostaje w niej więcej danych w tych samych ekranach.
- Bezpieczeństwo: kierowca widzi zamówienia B2B, zapotrzebowania i trasy wszystkich kierowców, jak
  logistyk; to decyzja właściciela. Dane osobowe: imiona kierowców i nazwy odbiorców, już widoczne dla
  logistyka.
- „Trasy” logistyka zmieniają się z własnej trasy na trasy wszystkich (z filtrem); pytanie do
  właściciela w planie (decyzja do wglądu).
- Cofnięcie: migracja przywracająca poprzednie definicje polityk, straży i funkcji (treść z migracji
  w „Kontekście”) i `drop` funkcji `ma_uprawnienia_logistyki` oraz polityki z pkt 3; matrycy nie
  cofamy automatycznie (administrator ustawia ją na ekranie).
