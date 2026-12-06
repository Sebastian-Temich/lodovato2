# ADR-020: Odbiorca domyka zapotrzebowanie punktu i zamówienie hurtowe przy potwierdzeniu odbioru (N6)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Karta W-30 (B-503, B-505): `useConfirmReceipt` po zapisie potwierdzenia czyta `transfer_orders`
  dostawy i wykonuje `pos_requests.update({ status: 'delivered' })` albo `b2b_orders.update({ status:
  'delivered' })` sesją odbiorcy. Baza dziś to odrzuca bez błędu (0 wierszy): UPDATE `pos_requests` ma
  tylko „Admin/CEO/Logistics can update requests”, a klient ma tylko „Clients update submitted orders”
  (USING `client_id = auth.uid() and status in ('pending','submitted')`) i strażnika N5
  `private.straz_zamowien_b2b()` (ADR-017: klient tylko anuluje).
- Decyzja właściciela (pytanie 3): kierownik punktu i klient hurtowy z aktualną rolą zmieniają tylko
  „w drodze” na „dostarczone” i tylko dla zapotrzebowania albo zamówienia powiązanego wprost
  (`transfer_orders.order_id`) z dostawą do swojego punktu w stanie `delivered` albo `partial`.
  Dopasowanie zgadywane dla starych dostaw bez `order_id` zostaje bez skutku (W-30 Z2).
- Powiązanie: `delivery_points.transfer_order_id → transfer_orders(order_id, recipient_type)`,
  `delivery_points.location_id → pos_locations(leader_id, type)`; punkt sprzedaży ma typ `pos`
  (`is_pos_leader_for_location`), punkt klienta `b2b` albo `b2b_virtual`
  (`is_b2b_client_for_location`). Odczyt tych tabel w wyrażeniu polityki podlegałby RLS wołającego.
- Wzorce: funkcja zbioru w `private` (ADR-016 pkt 2, `private.zamowienia_kierowcy()`), strażnik
  BEFORE UPDATE tylko dla `current_user = 'authenticated'` (ADR-010, ADR-017), polityki `to
  authenticated` z warunkiem aktualnej roli w postaci `(select …)` (ADR-007, ADR-013).
- Uwaga z review specyfikacji (rejestr 2026-12-06, orkiestrator): oczekiwanie „0 zmienionych wierszy”
  z W-30/K4 dotyczy tylko wierszy nieobjętych inną polityką UPDATE. Złożone (`submitted`, dawne
  `pending`) zamówienie klienta jest widoczne do zapisu przez „Clients update submitted orders”, więc
  niedozwolone przejście kończy się błędem strażnika, a nie zerem wierszy.

## Decyzja

1. **Funkcja zbioru** `private.zamowienia_odbiorcy(_rodzaj text)` (`language sql`, `stable`, SECURITY
   DEFINER, `set search_path = ''`, `revoke all … from public, anon`, `grant execute … to
   authenticated`): identyfikatory `transfer_orders.order_id` (niepuste) dla `recipient_type =
   _rodzaj`, połączone z punktem trasy `delivery_points` w stanie `delivered` albo `partial` do
   lokalizacji `pos_locations` z `leader_id = auth.uid()` i typem `pos` (dla `_rodzaj = 'pos'`) albo
   `b2b`/`b2b_virtual` (dla `'b2b'`). Wystarczy jedna taka dostawa zamówienia (kilka punktów trasy:
   karta W-30, przypadki brzegowe). Inna wartość `_rodzaj` daje pusty zbiór.
2. **Dwie nowe polityki `to authenticated`** (nazwy z dopiskiem „(N6)”):

   | Tabela | Operacja | Nazwa | USING i WITH CHECK (te same) |
   |---|---|---|---|
   | `pos_requests` | UPDATE | „POS leaders close delivered requests (N6)” | `(select public.has_role((select auth.uid()), 'pos_leader'))` i `public.is_pos_leader_for_location((select auth.uid()), location_id)` i `id in (select private.zamowienia_odbiorcy('pos'))` |
   | `b2b_orders` | UPDATE | „B2B clients close delivered orders (N6)” | `(select public.has_role((select auth.uid()), 'b2b_client'))` i `client_id = (select auth.uid())` i `id in (select private.zamowienia_odbiorcy('b2b'))` |

   Polityki nie zawierają warunku stanu: wiersz powiązany jest widoczny do zapisu, a przejście
   rozstrzyga strażnik (inne przejście to błąd, nie cicha odmowa). Istniejące polityki obu tabel bez
   zmian.
3. **Strażnik zapotrzebowań** `private.straz_zapotrzebowan_punktu()` (`plpgsql`, SECURITY INVOKER,
   `set search_path = ''`, granty jak wyżej) i trigger `straz_zapotrzebowan_punktu` BEFORE UPDATE na
   `public.pos_requests`:
   1. `current_user <> 'authenticated'` → przepuść;
   2. `is_admin_or_ceo` albo aktualna rola `logistics` → przepuść (jak dziś, polityka
      „Admin/CEO/Logistics can update requests”);
   3. zmiana kolumny innej niż `status` (`to_jsonb(NEW) - 'status'` różne od OLD) → `42501` „Brak
      uprawnień do zmiany zapotrzebowania (dozwolona tylko zmiana stanu)”;
   4. ten sam stan → przepuść;
   5. aktualna rola `pos_leader`, `(OLD.status, NEW.status) = ('in_route', 'delivered')` i `OLD.id in
      (select private.zamowienia_odbiorcy('pos'))` → przepuść;
   6. inaczej `42501` „Brak uprawnień do tej zmiany stanu zapotrzebowania”.
   `guard_archive_pos_requests` działa jak dziś (pola archiwum tylko zarząd).
4. **Rozszerzenie strażnika N5** `private.straz_zamowien_b2b()` (`create or replace`, ta sama
   sygnatura, trigger bez zmian): w kroku 5 ADR-017 dochodzi jeden warunek dozwolonego przejścia:
   aktualna rola `b2b_client`, `OLD.client_id = auth.uid()`, `(OLD.status, NEW.status) =
   ('in_route', 'delivered')` i `OLD.id in (select private.zamowienia_odbiorcy('b2b'))`. Pozostałe
   kroki i warunki (logistyka, kierowca, anulowanie klienta, zarząd, magazyn) bez zmian.
5. **Tabela odpowiedzi** (karta W-30 z wyjątkiem z rejestru):

   | Sytuacja | Mechanizm | Wynik |
   |---|---|---|
   | Odbiorca z rolą, wiersz powiązany `in_route → delivered` | polityka N6 + strażnik | 1 wiersz, `delivered` |
   | Odbiorca, wiersz powiązany już `delivered`, zapis `delivered` | strażnik: ten sam stan | 1 wiersz bez zmiany, bez błędu |
   | Odbiorca, wiersz powiązany, inne przejście (np. `in_route → cancelled`, `delivered → in_route`) albo zmiana `notes` | strażnik | `42501`, wiersz bez zmian |
   | Kierownik, zapotrzebowanie własnego punktu niepowiązane z dostawą `delivered`/`partial` (także dostawa `pending`/`failed`), cudzy punkt, konto bez aktualnej roli | RLS (brak polityki UPDATE) | 0 wierszy, bez błędu, dane bez zmian |
   | Klient, własne zamówienie niepowiązane w stanie innym niż `pending`/`submitted` (np. `in_route` z dostawą `pending`), cudze zamówienie, konto bez aktualnej roli i bez złożonego zamówienia | RLS | 0 wierszy, bez błędu, dane bez zmian |
   | **Wyjątek:** klient, własne zamówienie `submitted` (albo dawne `pending`), powiązane czy nie, zapis `delivered` albo innej kolumny | widoczne przez „Clients update submitted orders” (ADR-017) → strażnik N5 | `42501` strażnika, wiersz bez zmian (nie 0 wierszy); anulowanie jak po N5 |
   | Klient bez aktualnej roli `b2b_client`, własne zamówienie `submitted`, zapis `delivered` | jak wyżej (polityka klienta nie sprawdza roli) | `42501` strażnika, wiersz bez zmian |
   | `admin`, `ceo`, `logistics`, `driver`, `warehouse`, `service_role`, `submit_b2b_order`, triggery | bez zmian | jak po N5 |

6. **Dowody** (w `supabase/tests/rls_dostawy_odbior.sql`, asercje z B-503 i B-505 w nazwie):
   pozytywne dla `pos_leader` i `b2b_client` (dostawa `delivered` i `partial`, punkt `b2b_virtual` i
   `b2b`); ten sam stan bez błędu; negatywne z asercją błędu `^blad:42501:` i niezmienionym wierszem
   dla wierszy widocznych (inne przejście, inna kolumna, wyjątek `submitted`); negatywne z 0
   zmienionych wierszy i niezmienionymi danymi dla wierszy niewidocznych (niepowiązany, dostawa
   `pending`/`failed`, cudzy punkt, cudzy klient, konto z odebraną rolą: rola usunięta i przywrócona w
   transakcji testu); regresja `admin`, `ceo`, `logistics` (przejścia N5), `driver` (`in_route →
   delivered` z własnego punktu), `warehouse`, `service_role`. Testy N5 (`rls_logistyka_b2b.sql`,
   `rpc_b2b.sql`) bez zmian i zielone. W `rls_wlasnosc.sql` asercja „nie” kierownika i klienta dla
   zapisu stanu zostaje „nie” (wiersz z sondy nie jest powiązany z dostawą); zmiana oczekiwania tylko
   tam, gdzie sonda trafia w wiersz powiązany, z opisem w raporcie.
7. **`rls_macierz.sql` (W-33/K3).** Zmieniają się tylko komórki UPDATE `pos_requests` × `pos_leader`
   (z „nie” na „tak”) i UPDATE `b2b_orders` × `b2b_client` (zostaje albo staje się „tak” według sondy).
   Sondy tych komórek dostają powiązany wiersz (fikstura w transakcji testu: zapotrzebowanie albo
   zamówienie `in_route`, zlecenie z `order_id`, punkt `delivered` do lokalizacji tożsamości) i zapis
   tego samego stanu. Worker pokazuje w raporcie, że nowe sondy na bazie bez migracji N6 dają te same
   komórki pozostałych tożsamości co stare; `anon` „nie” wszędzie.

## Rozważane opcje

- **A. Polityki UPDATE z funkcją zbioru + strażnik przejść (wybrana).** Ekran bez zmian w tej części
  (zapis wprost, który już wykonuje), wzorzec N5, przejście zależne od OLD.
- **B. Funkcja bazy „potwierdź odbiór” (SECURITY DEFINER) wołana z ekranu.** Odrzucona: ekran wołający
  funkcję, której nie ma w starej bazie, przestałby działać po publikacji w Lovable (decyzja
  właściciela, pytanie 2); sensowna przy nowej bazie produkcyjnej albo w N7.
- **C. Trigger AFTER UPDATE na `delivery_points` domykający zamówienie przy potwierdzeniu.** Odrzucona:
  ukryty skutek uboczny w bazie, podwójny zapis z ekranem, trudniejsze cofnięcie; ekran już robi ten
  zapis.
- **D. Rozszerzenie polityki „Admin/CEO/Logistics can update requests” o kierownika.** Odrzucona:
  zmienia istniejącą politykę i jej sumę w `katalog.sql`; osobna polityka cofa się jednym `drop`
  (kosztem ostrzeżenia advisors `multiple_permissive_policies`, pytanie 1 planu).
- **E. Warunek stanu `in_route` w USING polityk.** Odrzucona: inne przejście na wierszu powiązanym
  dawałoby cichą odmowę zamiast błędu (karta W-30, „Odpowiedzi i błędy”).
- **F. Domykanie także przy dopasowaniu zgadywanym (bez `order_id`).** Odrzucona (W-30 Z2): odbiorca
  mógłby domknąć niepowiązane zamówienie. Funkcja zbioru sprawdza powiązanie z jakąkolwiek dostarczoną
  dostawą lokalizacji, nie z dostawą właśnie potwierdzaną, więc ekran nie może zgadywać wiersza: ścieżka
  zapasowa `useConfirmReceipt` jest usunięta (ADR-021 pkt 2), a hook przy braku `order_id` nie zmienia
  zapotrzebowania ani zamówienia.

## Konsekwencje

- Zapotrzebowania z dostaw kierowcy w „Moja Trasa” domyka kierownik punktu; zamówienia hurtowe
  domyka klient, jeśli kierowca albo logistyk nie ustawił już „dostarczone”.
- Kierownik i klient dostają zapis stanu (tylko jedno przejście) w tabelach, w których dotąd nie
  zmieniali stanu; nowe kolumny tych tabel są dla nich automatycznie zablokowane (porównanie całego
  wiersza).
- Na starej bazie w chmurze nic się nie zmienia (0 wierszy bez błędu jak dziś); ekran po W-32 nie
  pokazuje fałszywego błędu (ADR-021).
- `db advisors`: nowe `multiple_permissive_policies` dla `pos_requests` UPDATE i zmieniony opis wpisu
  `b2b_orders` UPDATE (pytanie 1 planu).
- Cofnięcie (ADR-021): `drop trigger if exists straz_zapotrzebowan_punktu on public.pos_requests`,
  `drop policy if exists` dwóch polityk N6, przywrócenie treści `private.straz_zamowien_b2b()` z
  migracji N5, `drop function if exists private.straz_zapotrzebowan_punktu()` i
  `private.zamowienia_odbiorcy(text)`.
