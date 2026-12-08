# ADR-031: Matryca uprawnień do widoków: tabele, zapis tylko przez administratora, historia, egzekwowanie w aplikacji (N12)

Status: proponowana
Data: 2026-12-08

## Kontekst

- Specyfikacja N12 (rewizja `b102489`), karta `docs/00-intake/funkcje/W-69.md`; akceptacja właściciela
  2026-12-08 (`docs/decyzje.md`, odpowiedzi 5–7): widok albo zakładka tak/nie, wszystkie role poza
  administratorem (Prezes edytowalny), tylko zawężanie względem dzisiejszego dostępu do danych,
  „Uprawnienia” tylko dla administratora; egzekwowanie w menu i trasach, RLS danych bez zmian (ryzyko
  zapisane); edytuje tylko administrator, historia zmian, wartości startowe = dzisiejsze uprawnienia.
  Założenia karty Z7–Z10: zmiana działa po odświeżeniu albo do minuty, rola bez widoków dozwolona po
  ostrzeżeniu, grupa „System” w menu, 50 ostatnich wpisów historii na ekranie.
- Obszary: **Auth i RLS, role użytkowników**: `tak`; **Migracje bazy produkcyjnej**: `tak`.
  Zasady: ADR-007 (rola w politykach i RPC), ADR-013, ADR-014 (granty i kontrola wywołującego w
  funkcjach SECURITY DEFINER), ADR-030 (migracja N12 numeru, wcześniejsza w kolejności).
- Stan kodu: role w enumie `app_role`, jedna rola na użytkownika (`AuthContext.tsx`, `.maybeSingle()`),
  dostęp do tras zakodowany w `src/App.tsx` (`allowedRoles`) i `src/components/ProtectedRoute.tsx`
  (przekierowanie przez `ROLE_ROUTES` z `src/types/auth.ts`), zakładki wewnątrz paneli nie zależą od
  roli. Funkcje `public.has_role(uuid, app_role)` i `public.is_admin_or_ceo(uuid)`. Brak tabeli
  ustawień i dziennika zmian.
- Lista widoków (klucze, panele, kolejność menu) powstaje w kodzie jako rejestr widoków (ADR-032,
  zadanie fundamentu M15); matryca i menu korzystają z jednego rejestru.
- Stara baza w chmurze bez zmian, a Lovable może opublikować kod przed migracją bazy.

## Decyzja

1. **Klucze widoków (wspólne dla rejestru w kodzie i migracji),** format `panel.zakladka`, w
   kolejności menu v2 (ADR-032):

   | Panel (trasa) | Role z dostępem do danych (R4) | Klucze |
   |---|---|---|
   | `admin` (`/admin`) | ceo | `admin.pulpit`, `admin.zamowienia_b2b`, `admin.zamowienia_pos`, `admin.trasy`, `admin.mroznia`, `admin.stan_pos`, `admin.stan_globalny`, `admin.magazyn_suchy`, `admin.produkty`, `admin.lokalizacje`, `admin.alokacje`, `admin.dziennik`, `admin.korekty`, `admin.bezpieczenstwo`, `admin.porzadkowanie`, `admin.uzytkownicy`, `admin.konfiguracja_pos`; `admin.uprawnienia` tylko administrator, poza matrycą |
   | `produkcja` (`/production`) | production_manager, ceo | `produkcja.zasilenie`, `produkcja.mroznia`, `produkcja.smaki`, `produkcja.historia` |
   | `magazyn` (`/warehouse`) | warehouse, ceo | `magazyn.stan`, `magazyn.wydanie`, `magazyn.zwroty`, `magazyn.straty` |
   | `logistyka` (`/logistics`) | logistics, driver, ceo | `logistyka.pulpit`, `logistyka.kompletacja`, `logistyka.auto`, `logistyka.trasy`, `logistyka.zwroty`, `logistyka.mroznia` |
   | `pos` (`/pos`) | pos_leader, ceo | `pos.start`, `pos.stan`, `pos.inwentaryzacja`, `pos.dostawy`, `pos.braki`, `pos.magazyn_suchy`, `pos.historia` |
   | `b2b` (`/b2b`) | b2b_client, ceo | `b2b.start`, `b2b.katalog`, `b2b.zamowienia`, `b2b.dostawy` |

   42 widoki w matrycy, 73 dozwolone pary (widok, rola). Koszyk klienta B2B należy do `b2b.katalog`;
   ekran główny Punktu to `pos.start`. Panel bez żadnego włączonego widoku jest dla roli wyłączony (R3).
2. **Jedna nowa migracja** `supabase/migrations/<znacznik UTC>_n12_uprawnienia_widokow.sql`, późniejsza
   niż migracja ADR-030:
   - `public.uprawnienia_widokow (widok text not null, rola public.app_role not null, dozwolony boolean
     not null default true, zmieniono timestamptz not null default now(), primary key (widok, rola),
     constraint uprawnienia_widokow_bez_admina check (rola <> 'admin'), constraint
     uprawnienia_widokow_klucz check (widok ~ '^[a-z0-9_]+\.[a-z0-9_]+$'))`;
   - wiersze tylko dla 73 dozwolonych par z pkt 1, wszystkie `dozwolony = true` (R5, K1); para
     niedozwolona nie istnieje, więc matryca nie może rozszerzyć dostępu (R4);
   - `public.uprawnienia_widokow_historia (id bigint generated always as identity primary key, kiedy
     timestamptz not null default now(), kto uuid references auth.users(id) on delete set null, widok
     text not null, rola public.app_role not null, stara boolean not null, nowa boolean not null)`;
   - RLS włączone na obu tabelach. Polityki: `uprawnienia_widokow` SELECT dla `authenticated` `using
     (public.has_role((select auth.uid()), 'admin') or public.has_role((select auth.uid()), rola))`
     (własna rola potrzebna do nawigacji; Prezes widzi tylko kolumnę ceo); historia SELECT tylko
     `public.has_role((select auth.uid()), 'admin')`. Bez polityk INSERT/UPDATE/DELETE; `revoke
     insert, update, delete, truncate on … from public, anon, authenticated` na obu tabelach; `anon`
     bez SELECT.
3. **Zapis wyłącznie funkcją** `public.zapisz_uprawnienia_widokow(_zmiany jsonb, _wersja bigint)
   returns jsonb`, SECURITY DEFINER, `search_path = ''`, `revoke all … from public, anon`, `grant
   execute … to authenticated`:
   - kontrola: `public.has_role(auth.uid(), 'admin')`, inaczej `raise exception 'NOT_AUTHORIZED'`
     (także ceo; R1, K5);
   - `_zmiany` to tablica `{widok, rola, dozwolony}`; para spoza tabeli albo rola `admin` →
     `NIEDOZWOLONE` i nic się nie zapisuje (K8);
   - `pg_advisory_xact_lock(hashtextextended('uprawnienia_widokow', 0))` szereguje zapisy;
   - pozycje równe bieżącej wartości są pomijane; gdy po tym nie zostaje nic, wynik `{wersja,
     zmienione: 0}` bez sprawdzania wersji (podwójne kliknięcie i ponowienie nie dają konfliktu);
   - **wersja (optymistyczna blokada):** bieżąca wersja = `coalesce(max(id), 0)` historii; `_wersja`
     różna od bieżącej → `KONFLIKT_WERSJI`, nic się nie zapisuje (K7);
   - w jednej transakcji `update` zmienionych wierszy (`dozwolony`, `zmieniono`) i jeden wpis historii na
     każde zmienione pole (`kto = auth.uid()`, `stara`, `nowa`; R6, K6); wynik `{wersja: nowa wersja,
     zmienione: n}`.
   Odczyt wersji dla ekranu: funkcja `public.wersja_uprawnien_widokow() returns bigint` (SECURITY
   DEFINER, ta sama kontrola admina, `grant execute` dla `authenticated`), żeby ekran nie musiał
   czytać całej historii.
4. **Historia tylko do dopisywania:** wpisy powstają wyłącznie w funkcji z pkt 3; UPDATE i DELETE
   odrzucone dla każdej roli aplikacji (brak grantów i polityk; K6). Retencja bez limitu, ekran pokazuje
   50 ostatnich z imieniem z `profiles.name` (dostęp administratora do `profiles` jak dziś).
5. **Egzekwowanie w aplikacji (granica decyzji 6 właściciela):**
   - hook `useWidokiRoli` (z fundamentu M15, ADR-032) zwraca widoki roli w kolejności rejestru;
     zadanie W-69 podmienia jego źródło na odczyt `uprawnienia_widokow` (TanStack Query,
     `refetchInterval: 60_000`, `refetchOnWindowFocus: true`; Z7). Administrator dostaje zawsze wszystkie
     widoki, łącznie z `admin.uprawnienia`;
   - klucz z rejestru, którego nie ma w bazie (nowa zakładka w przyszłości), jest włączony dla ról z
     dostępem do danych panelu (R7); migracja nowej zakładki dopisuje wiersze;
   - `ProtectedRoute` zamiast `allowedRoles` z `App.tsx` pyta rejestr: trasa panelu wpuszcza
     administratora i role panelu z co najmniej jednym włączonym widokiem; inaczej przekierowanie na
     pierwszy dostępny widok roli; `App.tsx` przekazuje klucz panelu zamiast listy ról;
   - widok wybrany adresem (`?widok=…`, ADR-032) i wyłączony → przekierowanie na pierwszy dostępny
     widok tego samego panelu, a gdy go nie ma — roli (K3, R8);
   - przekierowanie po logowaniu (`Login.tsx`, `AuthContext.tsx`, `PendingApproval.tsx`, `ROLE_ROUTES`)
     na pierwszy włączony widok roli w kolejności menu (R8); rola bez widoków → strona „Brak dostępnych
     widoków. Skontaktuj się z administratorem.” z „Wyloguj” (K9, Z8);
   - menu paneli i pasek dotykowy pokazują tylko widoki z hooka (ADR-032), więc panele przeniesione na
     v2 w M17 filtrują zakładki bez dodatkowej pracy.
6. **Zachowanie na starej bazie (Lovable przed migracją):** błąd odczytu matrycy `PGRST205`/`42P01`
   (brak tabeli) albo inny błąd odczytu → dzisiejsze uprawnienia z rejestru (wszystkie dozwolone pary
   włączone), bez błędu na ekranie; ekran „Uprawnienia” pokazuje wtedy komunikat „Nie udało się wczytać
   uprawnień.” i nie pozwala zapisać. Aplikacja nigdy nie blokuje wszystkich widoków przez błąd odczytu.
7. **Granica i ryzyko (jawnie przyjęte przez właściciela, odpowiedź 6):** RLS danych, polityki, granty
   i RPC paneli bez zmian. Wyłączenie widoku nie odbiera roli danych tego widoku przez API; ktoś z
   wiedzą techniczną nadal odczyta to, co jego rola czyta dziś. Dowód świadomego przyjęcia: test
   integracyjny W-69/K10 (rola z wyłączonym widokiem odpytuje dane widoku i dostaje to samo co przed
   N12). Zmiana RLS według matrycy to osobne zlecenie.
8. **Typy:** wpisy obu tabel i dwóch funkcji w `src/integrations/supabase/types.ts` (format `supabase gen
   types`), po zmianie z ADR-030.
9. **Testy (minimalne dowody Auth i RLS oraz migracji):**
   - `supabase db reset` od zera; nowy plik pgTAP `supabase/tests/n12_uprawnienia_widokow.sql`: K1 (73
     pary, wszystkie włączone, brak par spoza pkt 1, brak roli admin), odczyt pozytywny i negatywny dla
     **każdej roli** (`admin` wszystko; `ceo`, `production_manager`, `warehouse`, `logistics`, `driver`,
     `pos_leader`, `b2b_client` tylko własne wiersze; konto bez roli i `anon` nic), zapis: `admin` OK, a
     każda inna rola (w tym ceo) `NOT_AUTHORIZED` oraz odmowa INSERT/UPDATE/DELETE na obu tabelach (K5),
     3 zmiany → 3 wpisy historii z `kto`, `kiedy`, `stara`, `nowa`; UPDATE i DELETE historii odrzucone
     dla każdej roli (K6), para spoza R4 i rola admin → `NIEDOZWOLONE` (K8), zła wersja →
     `KONFLIKT_WERSJI`;
   - `supabase/tests/rls_macierz.sql` i `supabase/tests/katalog.sql`: dwie nowe tabele w liczbie tabel i
     macierzy RLS, md5 nowych funkcji i asercja grantów; pozostałe asercje bez zmian;
   - test integracyjny `tests/integracja/uprawnienia-widokow.test.ts`: K7 (dwóch administratorów,
     drugi zapis z nieaktualną wersją → `KONFLIKT_WERSJI`, nic nie zapisane) i K10 (wyłączony
     `magazyn.straty`, konto Magazynu czyta dane strat przez API jak przed N12);
   - test jednostkowy `tests/jednostkowe/widoki-rejestr.test.ts`: klucze i dozwolone role rejestru
     (`src/lib/widoki.ts`) są tymi samymi 73 parami co w migracji (odczyt pliku migracji jako tekstu).
10. **Cofnięcie:** nowa migracja `drop function` dwóch funkcji i `drop table` obu tabel (historia
    przepada — do potwierdzenia przez właściciela przy cofnięciu); ekran po cofnięciu bazy wraca do
    dzisiejszych uprawnień z rejestru (pkt 6). Rewert ekranu: rewert PR.
11. **Chmura i Lovable:** migracja tylko lokalnie i w CI, bez publikacji i edycji w Lovable.

## Rozważane opcje

- **Matryca w kodzie albo w pliku konfiguracji:** odrzucone — zmiana wymagałaby wdrożenia, brak
  historii i edycji przez administratora (odpowiedź 7).
- **Wszystkie pary (widok × rola) w tabeli z CHECK dozwolonych:** odrzucone — tabela z samymi
  dozwolonymi parami jest prostsza, a „para nie istnieje” jest najmocniejszą gwarancją R4.
- **Zapis przez UPDATE z RLS dla admina i trigger historii:** odrzucone — nie daje zapisu całej zmiany
  z jedną kontrolą wersji i jednego miejsca kontroli roli; RPC jest wzorcem projektu (ADR-022).
- **Wersja jako `updated_at` wiersza albo licznik w osobnej tabeli:** odrzucone — `max(id)` historii
  rośnie przy każdej zmianie, nie wymaga dodatkowej tabeli i jest odporne na zegar.
- **Egzekwowanie w RLS danych według matrycy:** odrzucone odpowiedzią 6 (ok. 110 polityk, osobny
  kamień).
- **Blokada całej aplikacji przy błędzie odczytu matrycy:** odrzucone — na starej bazie (Lovable)
  wszyscy straciliby dostęp; dzisiejsze uprawnienia są bezpiecznym stanem, bo matryca tylko zawęża.

## Konsekwencje

- Administrator ustala zakładki ról bez wdrożenia, z historią; po migracji nic się nie zmienia (K2).
- Ukrycie widoku jest porządkiem w pracy, a nie zabezpieczeniem danych (pkt 7); tak samo opisuje to
  ekran („Nie zmienia dostępu do danych w bazie.”) i dokumentacja wydania.
- Nowa zakładka w kodzie wymaga wpisu w rejestrze i migracji wierszy matrycy; test rejestru pilnuje
  zgodności.
- Dowody: pgTAP z testami pozytywnymi i negatywnymi dla każdej roli, `db lint` i `db advisors` bez
  nowych ostrzeżeń, test integracyjny konfliktu i K10, e2e K2–K4, K9.
