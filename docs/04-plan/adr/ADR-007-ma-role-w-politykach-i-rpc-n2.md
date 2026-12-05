# ADR-007: Funkcja „ma rolę” w politykach SELECT i kontrola roli w RPC B2B (N2)

Status: proponowana
Data: 2026-12-05

## Kontekst

- Zlecenie N2 (specyfikacja w rewizji `60b6c46`, zaakceptowana 2026-12-05, odpowiedzi 1–6 i
  założenia 7–10 bez zmian): konto bez roli (otwarta rejestracja) czyta dane firmy (B-110, B-202,
  B-108, B-203), alerty z danymi osobowymi (B-101, B-201) i składa zamówienie hurtowe (B-113, B-204).
- Obszar ryzyka **Auth i RLS** ma ocenę `tak`. Minimalny dowód: testy uprawnień pozytywne i negatywne
  dla każdej roli. Warunek „bez regresji”: komórki 8 ról w `supabase/tests/rls_macierz.sql` dla tabel
  z W-04 bez zmian, e2e wszystkich paneli zielone, `/oczekiwanie` działa (F-01, F-03/K2).
- Stan z repo: 11 tabel (`dry_products`, `flavors`, `ice_classics`, `location_stocks`,
  `pos_classic_optimal_levels`, `pos_dry_optimal_levels`, `pos_ice_optimal_levels`,
  `production_batches`, `transfer_order_items`, `transfer_orders`, `pos_locations`) i `alerts` mają
  politykę SELECT `to authenticated using (true)`; `b2b_orders` ma INSERT „Clients create orders”
  (`to public`, `with check (client_id = auth.uid())`); `submit_b2b_order` (SECURITY DEFINER, wersja z
  `20260430113738`) sprawdza tylko `auth.uid()`; `get_b2b_availability` (SECURITY DEFINER, `language
  sql`, `20260421205957`) nie sprawdza nikogo i jest wykonywalna przez `anon` (B-117, zlecenie N4).
- Istniejące funkcje `public.has_role(uuid, app_role)` i `public.is_admin_or_ceo(uuid)` są SECURITY
  DEFINER z `search_path=public`. `supabase/tests/katalog.sql` utrwala listę funkcji `public`, ich
  granty EXECUTE dla PUBLIC i `anon` (21 funkcji) oraz sumy md5 polityk i definicji funkcji.
- Fikstury e2e (`e2e/fikstury/dane-admin.ts`, F-07, F-10) wołają `get_b2b_availability` kluczem
  `service_role` (bez `auth.uid()`), a `/b2b` wpuszcza `b2b_client`, `admin`, `ceo`.

## Decyzja

1. **Funkcja „ma rolę”.** Nowa funkcja `private.has_any_role()` w nowym schemacie `private`
   (nieudostępnianym przez API): `returns boolean`, `language sql`, `stable`, `security definer`,
   `set search_path = ''`, treść `select exists (select 1 from public.user_roles where user_id =
   auth.uid())`. Bez argumentu: odpowiada tylko o wołającym, więc nie zdradza ról innych kont.
   `revoke all` na funkcji od `public` i `anon`; `grant usage on schema private` i `grant execute`
   tylko dla `authenticated` (polityki tabel z W-04 są `to authenticated`). SECURITY DEFINER czyta
   `user_roles` bez jej polityk, więc nie ma rekursji i zmiana polityk `user_roles` (np. przyszła
   macierz uprawnień admina) jej nie zepsuje. Schemat `private` zamiast `public`: funkcja nie trafia do
   API (`/rest/v1/rpc`), do typów z `gen types --schema public`, do list funkcji w `katalog.sql` ani
   do ostrzeżeń advisors o SECURITY DEFINER wykonywalnej przez API.
2. **Polityki SELECT 11 tabel (W-04).** `alter policy` z tą samą nazwą i rolą, nowe `using ((select
   private.has_any_role()))`. Wzorzec `(select …)` liczy funkcję raz na zapytanie (`auth_rls_initplan`).
   Nazwy polityk zostają (lista polityk w `katalog.sql` bez zmian), zmienia się treść.
3. **Alerty (W-05).** `alter policy "Staff can read alerts" on public.alerts using ((select
   public.is_admin_or_ceo((select auth.uid()))))`: odczyt tylko `admin` i `ceo`. Nazwa zostaje (zmiana
   nazwy to drop/create i zmiana listy polityk bez korzyści); komentarz w migracji wyjaśnia, że
   „Staff” to dziś zarząd.
4. **INSERT `b2b_orders` (W-06).** `alter policy "Clients create orders" on public.b2b_orders with check
   (client_id = (select auth.uid()) and ((select public.has_role((select auth.uid()), 'b2b_client'))
   or (select public.is_admin_or_ceo((select auth.uid())))))`. Istniejące funkcje `public`, bo polityka
   jest `to public` (także `anon`, który nie ma `usage` na `private`).
5. **`submit_b2b_order` (W-06).** `create or replace` z treścią z `20260430113738` bez zmian poza nowym
   sprawdzeniem zaraz po „Not authenticated”, przed jakimkolwiek odczytem i zapisem (także przed
   idempotencją): rola `b2b_client` albo `is_admin_or_ceo`, inaczej `raise exception
   'NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych'` (P0001, bez danych osobowych;
   założenie 8 specyfikacji: ogólna odmowa bez nowego tekstu na ekranie). Sygnatura, `security
   definer`, `search_path` i granty bez zmian.
6. **`get_b2b_availability` (W-04/K2).** `create or replace` z treścią z `20260421205957` i dodatkowym
   warunkiem w `where`: sesja `authenticated` bez roli dostaje pusty wynik (bez wyjątku). Warunek nie
   zmienia `anon` (B-117 zostaje w N4 z oznaczeniem `todo`, założenie 10) ani `service_role` (fikstury
   e2e F-07 i F-10), np. `coalesce((select auth.role()), '') <> 'authenticated' or (select
   private.has_any_role())`. Sygnatura, `language sql`, `security definer`, `search_path` i granty bez
   zmian (lista funkcji i granty w `katalog.sql` bez zmian).
7. **Dowody (testy uprawnień każdej roli).** `rls_macierz.sql` opisuje stan po zmianie: `dostep` dla
   SELECT 11 tabel bez `bez_roli`, dla `alerts` SELECT `{admin,ceo}`, dla `b2b_orders` INSERT
   `{admin,ceo,b2b_client}`; z tabeli `luki` znikają wpisy B-101, B-108, B-110, B-113 (inne, np. B-102,
   B-109, zostają). Komórki 8 ról dla 11 tabel z W-04 bez zmian (W-04/K4). `rls_luki.sql` (B-101, B-108)
   i `rpc_b2b.sql` (B-110, B-113) bez `todo` dla tych numerów. `rejestracja.test.ts`: B-201–B-204 jako
   zwykłe testy.
8. **Testy `submit_b2b_order` dla każdej roli (`rpc_b2b.sql`).** RPC jest SECURITY DEFINER i omija RLS,
   więc komórka INSERT `b2b_orders` w macierzy nie dowodzi kontroli roli w RPC. `rpc_b2b.sql` dostaje
   asercje wywołania RPC z poprawnym koszykiem dla każdej tożsamości z enum `app_role` i poza nim:
   - odmowa `blad:P0001:NOT_AUTHORIZED:…` (zgodna z `pg_temp.odmowa`) i brak nowych wierszy w
     `b2b_orders`, `b2b_order_items`, `b2b_reservations` dla `production_manager`, `warehouse`,
     `logistics`, `driver`, `pos_leader` i `bez_roli` (B-113, W-06/K1);
   - `anon`: „Not authenticated” jak dziś;
   - sukces (`ok:{"order_id": …`) dla `b2b_client` (W-06/K3), `admin` i `ceo` (W-06/K4).
   Liczba w `plan(…)` rośnie odpowiednio. Scenariusz odbioru O-5.
   `katalog.sql`: nowe sumy md5 polityk i funkcji `public` z komentarzem „N2, ADR-007”, reszta bez
   zmian. Regresja: joby `baza`, `integracja` i `e2e` (wszystkie panele, w tym F-01, F-02, F-03/K2,
   F-07, F-10, F-25) zielone.

## Rozważane opcje

- **A. `private.has_any_role()` SECURITY DEFINER bez argumentu (wybrana).** Jedna funkcja, bez rekursji,
  poza API i poza testami katalogu `public`.
- **B. `public.has_any_role(_user_id uuid)` jak `has_role`.** Odrzucona: trafia do API (każdy może
  pytać o role innych kont), zmienia listy i granty funkcji `public` w `katalog.sql` i dodaje
  ostrzeżenie advisors.
- **C. Warunek `exists (select 1 from user_roles …)` w każdej polityce (SECURITY INVOKER).** Odrzucona:
  12 powtórzeń; zależy od polityk `user_roles` (ryzyko rekursji przy ich zmianie).
- **D. Drop/create polityk z nowymi nazwami.** Odrzucona: zmienia listę polityk bez korzyści;
  `alter policy` zmienia treść w jednym kroku.
- **E. Kontrola roli w `get_b2b_availability` także dla `anon`.** Odrzucona w N2: B-117 i granty
  `anon` to zlecenie N4 (założenie 10); fikstury e2e wołają funkcję kluczem `service_role`.

## Konsekwencje

- Jedna nowa migracja (ADR-009) z funkcją, schematem, `alter policy` i dwiema funkcjami RPC; frontend
  (`src/`) się nie zmienia.
- Role inne niż `admin` i `ceo` tracą odczyt `alerts`, z którego aplikacja nie korzysta (odpowiedź 3);
  role operacyjne tracą INSERT `b2b_orders` z pominięciem ekranu (odpowiedź 4).
- Konto, któremu odebrano rolę, traci dostęp od następnego zapytania; nadanie roli działa bez ponownego
  logowania (rola czytana z bazy, nie z tokenu).
- Przyszła macierz uprawnień ustawiana przez admina może podmienić treść `private.has_any_role()` albo
  polityk kolejnym ADR.
- Cofnięcie: nowa migracja przywracająca poprzednie wyrażenia polityk i treść obu funkcji; testy
  wracają do oznaczeń oczekiwanej porażki.
