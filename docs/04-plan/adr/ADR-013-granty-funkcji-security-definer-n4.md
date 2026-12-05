# ADR-013: Granty EXECUTE funkcji SECURITY DEFINER w `public` i polityki `to authenticated` (N4)

Status: proponowana
Data: 2026-12-05

Zastępuje w części [ADR-011](ADR-011-funkcja-stanu-i-serializacja-wydan.md): punkt 1 „Granty EXECUTE bez
zmian” i konsekwencję o przyjęciu ostrzeżenia advisors dla `check_negative_stock` (decyzja właściciela
2026-12-05, pytanie 5 specyfikacji N4).

## Kontekst

- Specyfikacja N4 (rewizja `ed80d5c`, zaakceptowana 2026-12-05 z propozycjami 1–5): 19 funkcji
  SECURITY DEFINER w `public` ma EXECUTE dla PUBLIC i `anon` (`supabase/tests/katalog.sql`). Przez
  funkcje ról osoba niezalogowana sprawdza role dowolnego konta (B-118), a `get_b2b_availability`
  zwraca jej dostępność (B-117). Odpowiedź 5: odbieramy EXECUTE od PUBLIC i `anon` wszystkim 19,
  także `check_negative_stock`.
- Obszar ryzyka **Auth i RLS** ma ocenę `tak`. Minimalny dowód: testy uprawnień pozytywne i negatywne
  dla każdej roli. Kryterium „bez regresji”: komórki 9 tożsamości zalogowanych w
  `supabase/tests/rls_macierz.sql` bez zmian, `anon` „nie” wszędzie (W-21/K4), e2e wszystkich paneli.
- Stan z repo:
  - Supabase ustawia domyślne uprawnienia schematu `public`: nowa funkcja dostaje jawne EXECUTE dla
    `anon`, `authenticated` i `service_role`, a do tego wbudowane EXECUTE dla PUBLIC. Sam
    `revoke … from public` nie odbiera więc `anon` (ma własny wpis), a odebranie od PUBLIC nie odbiera
    `authenticated` (też ma własny wpis). Jawny grant robi stan niezależnym od domyślnych uprawnień
    konkretnej bazy (lokalna, CI, w przyszłości nowa baza produkcyjna).
  - Funkcje ról (`has_role`, `is_admin_or_ceo`, `is_pos_leader_for_location`,
    `is_b2b_client_for_location`) są wołane w wyrażeniach polityk z uprawnieniami wywołującego: bez
    EXECUTE polityka kończy się `42501 permission denied for function`, a nie odmową wiersza.
  - 29 polityk tabel `public` ma rolę `{public}` (`katalog.sql`: `b2b_allocations` 4, `b2b_order_items`
    2, `b2b_orders` 6, `delivery_points` 3, `inventory_moves` 1, `point_employees` 3,
    `pos_daily_reports` 2, `pos_shortage_reports` 2, `profiles` 4, `user_roles` 2). Dotyczą więc też
    `anon`; część z nich woła funkcje ról. Trzy z nich zmieniały wyrażenia w N2/N3 („Clients create
    orders”, „POS leader manages own reports”, „POS leader manages shortage reports”).
  - Pięć funkcji to funkcje triggerów (`check_negative_stock`, `deactivate_reservations_on_order_status`,
    `guard_archive_columns`, `handle_new_user` na `auth.users`, `validate_production_move_to_warehouse`).
    Postgres sprawdza EXECUTE funkcji triggera przy `create trigger` (właściciel, `postgres`), a nie
    przy odpaleniu, więc trigger działa dla każdego zapisującego niezależnie od jego grantów.
    Wywołanie wprost zwraca `0A000 trigger functions can only be called as triggers`, ale dopiero po
    sprawdzeniu EXECUTE.
  - Kto woła: frontend tylko jako `authenticated` (ekrany logowania, aktywacji i oczekiwania na rolę
    nie czytają tabel ani RPC); edge function `update-b2b-order` woła `is_admin_or_ceo` jako
    `service_role`; fikstury e2e F-07, F-10 wołają `get_b2b_availability` jako `service_role`.
  - Schemat `private` (N2, N3) ma już `revoke … from public, anon` i `grant execute … to authenticated`
    (`has_any_role`, dwóch strażników): wzorzec bez zmian.

## Decyzja

1. **Granty 19 funkcji SECURITY DEFINER w `public`.** Dla każdej, z pełną sygnaturą (dwie wersje
   `submit_pos_inventory_v2` osobno):
   `revoke execute on function public.X(…) from public, anon;`
   `grant execute on function public.X(…) to authenticated, service_role;`
   Jedna reguła dla wszystkich 19, także dla funkcji triggerów. Funkcje SECURITY INVOKER
   (`to_date_immutable`, `update_updated_at_column`) bez zmian (poza zakresem N4). Bez
   `alter default privileges` (W-20 Z3, poza N4).
2. **Funkcje triggerów zachowują EXECUTE dla `authenticated`.** Nie daje ono żadnej możliwości (wywołanie
   wprost kończy się `0A000`), a zachowuje asercje N3 dla konta bez roli w `rpc_triggery.sql`
   (W-10/K2). Odebranie także `authenticated` rozważone i odrzucone (opcja C). Dla `anon` wywołanie
   wprost zmienia wynik z `0A000` na `42501 permission denied for function` (dwie asercje `anon` w
   `rpc_triggery.sql`: `check_negative_stock`, `handle_new_user`; zmiana oczekiwania z odwołaniem do
   W-20).
3. **29 polityk `to public` → `to authenticated`.** `alter policy "…" on public.T to authenticated;` bez
   USING i WITH CHECK, więc wyrażenia zostają bit w bit (dowód sumą md5 niżej). Dla zalogowanych nic
   się nie zmienia (`authenticated` należy do PUBLIC, a polityka `to public` i tak działała dla nich).
   `anon` nie ma żadnej polityki tych tabel, więc dostaje pusty wynik (SELECT) albo odmowę RLS
   (INSERT, UPDATE, DELETE) bez wywoływania funkcji ról, czyli bez błędu `42501` na funkcji.
   `service_role` i właściciel tabel omijają RLS jak dziś.
4. **Dowody (testy uprawnień każdej roli).**
   - `rpc_role.sql`: B-118 bez `todo` (`anon` → `42501` dla `has_role`, `is_admin_or_ceo`); nowe asercje
     z B-118 w nazwie dla `is_pos_leader_for_location` i `is_b2b_client_for_location` (W-20/K1);
     istniejące asercje 8 ról i konta bez roli bez zmian (W-20/K3).
   - `rpc_b2b.sql`: B-117 bez `todo` (`anon` → `42501` na `get_b2b_availability`, W-19/K1); B-110 bez
     zmian (W-19/K2); nowe asercje regresji wyniku dla `b2b_client`, `admin`, `ceo` i `service_role`
     (W-19/K3).
   - `rls_macierz.sql`: komórki 9 tożsamości zalogowanych bez zmian; kolumna `anon` „nie” wszędzie, bez
     wyników `blad:42501:permission denied for function` (W-20/K3, W-21/K4).
   - `rpc_triggery.sql`: zapisy ruchu, rezerwacji, dostawy, partii i nowe konto dla ról z prawem zapisu
     jak dziś (W-20/K4); `tests/integracja/rejestracja.test.ts` i `edge-update-b2b-order.test.ts`
     zielone (W-20/K4, K5).
   - `katalog.sql` (ADR-015 pkt 3): lista funkcji SECURITY DEFINER z EXECUTE dla PUBLIC albo `anon`
     pusta; wszystkie 19 z EXECUTE dla `authenticated` i `service_role`; 29 polityk z rolą
     `{authenticated}` i sumą md5 wyrażeń równą sumie z `origin/main`.
   - Regresja: job `e2e` wszystkich paneli (chromium, webkit), w tym F-07, F-10, F-25.

## Rozważane opcje

- **A. Revoke od PUBLIC i `anon` + jawny grant `authenticated`, `service_role` + polityki `to
  authenticated` (wybrana).** Spełnia oba warunki kryterium: macierz zalogowanych bez zmian, `anon` bez
  danych i bez błędów polityk; wyrażenia polityk nietknięte.
- **B. Sam revoke, polityki zostają `to public`.** Odrzucona: `anon` czytający tabelę z polityką
  wołającą funkcję roli dostaje `42501 permission denied for function has_role` (błąd zamiast pustego
  wyniku), a wynik zależy od kolejności wyliczania wyrażeń polityk; macierz `anon` przestaje być
  czytelna, a advisors dalej liczą polityki dla `anon`.
- **C. Odebranie EXECUTE funkcji triggerów także `authenticated`.** Odrzucona: brak zysku
  bezpieczeństwa (wywołanie wprost i tak kończy się `0A000`), zmienia asercje N3 konta bez roli; reguła
  „jedna dla 19” prostsza w `katalog.sql`.
- **D. Przeniesienie funkcji ról do `private` z wrapperami w `public`.** Odrzucona: zmienia sygnatury
  albo typy `src/integrations/supabase/types.ts` i wyrażenia wszystkich polityk; sensowna przy nowej
  bazie produkcyjnej (specyfikacja, „Stack”, alternatywa).
- **E. `alter default privileges … revoke execute on functions from public, anon`.** Odrzucona w N4
  (W-20 Z3): zmienia przyszłe migracje z Lovable; nową funkcję z EXECUTE dla `anon` wykryje
  `katalog.sql`.

## Konsekwencje

- Osoba niezalogowana nie wywoła żadnej funkcji SECURITY DEFINER z `public` (REST 401, `42501`) i nie
  dostaje danych tabel z politykami `to authenticated`.
- `authenticated` zachowuje EXECUTE na wszystkich 19 funkcjach: konto zalogowane bez uprawnień dostaje
  odmowę z treści funkcji (ADR-014) albo z RLS, jak dziś. Ostrzeżenia advisors o funkcjach SECURITY
  DEFINER wykonywalnych przez `authenticated` (jeśli wersja CLI je zgłasza) są skutkiem tej decyzji i
  przyjmowane jako znane, bez eskalacji (plan, „Ryzyka”).
- Funkcje dodane później przez Lovable dostaną domyślne EXECUTE dla PUBLIC i `anon`: `katalog.sql`
  czerwieni CI.
- Cofnięcie: nowa migracja z `grant execute … to public, anon` dla 19 funkcji i `alter policy … to
  public` dla 29 polityk; testy B-117, B-118 wracają do `todo`.
