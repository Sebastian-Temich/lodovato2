# Wydanie N2: dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą (techniczne)

Zlecenie N2, issue #37 (T11), ADR-007, ADR-008, ADR-009. Raport zadania: `docs/07-realizacja/T-37.md`.

## Co zmieniono

Jedna migracja `supabase/migrations/20261205122310_n2_dane_dla_kont_bez_roli.sql`:

| Element | Zmiana | Wymaganie |
|---|---|---|
| Schemat `private`, funkcja `private.has_any_role()` | Nowe. `language sql`, `stable`, `security definer`, `search_path = ''`; EXECUTE i USAGE schematu tylko `authenticated` (bez PUBLIC i `anon`). Schemat poza Data API | ADR-007 pkt 1 |
| Polityki SELECT 11 tabel (`dry_products`, `flavors`, `ice_classics`, `location_stocks`, `pos_classic_optimal_levels`, `pos_dry_optimal_levels`, `pos_ice_optimal_levels`, `production_batches`, `transfer_order_items`, `transfer_orders`, `pos_locations`) | `alter policy`: `using (true)` → `using ((select private.has_any_role()))`; nazwy i role bez zmian | W-04 |
| `alerts`, polityka „Staff can read alerts” | `using ((select public.is_admin_or_ceo((select auth.uid()))))` | W-05 |
| `b2b_orders`, polityka „Clients create orders” (INSERT) | `with check`: `client_id = uid` oraz rola `b2b_client` albo `admin`/`ceo` | W-06 |
| `public.submit_b2b_order(...)` | Treść z `20260430113738` + kontrola roli zaraz po „Not authenticated”: `NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych` (P0001). Sygnatura, SECURITY DEFINER, `search_path`, granty bez zmian | W-06 |
| `public.get_b2b_availability()` | Treść z `20260421205957` + warunek w WHERE: sesja `authenticated` bez roli dostaje pusty wynik. `anon` (B-117, N4) i `service_role` bez zmian | W-04/K2 |
| `public.profiles` | `revoke update ... from authenticated, anon`; `grant update (name) ... to authenticated`. Zmiana `email` przez zalogowanego: 42501. `handle_new_user()` i `service_role` bez zmian | W-07 |

Frontend (`src/`), edge functions, seed i istniejące migracje bez zmian.

## Zgodność wstecz

Migracja tylko zawęża dostęp: konto bez roli traci odczyt 11 tabel, alertów i dostępności B2B oraz
zapis zamówienia; role operacyjne tracą odczyt alertów i zapis zamówienia z pominięciem ekranu,
których aplikacja nie używa. Kolumny, tabele, sygnatury funkcji i nazwy polityk bez zmian.
Dowody: komórki 8 ról w `supabase/tests/rls_macierz.sql` identyczne z `origin/main` (poza alertami i
INSERT `b2b_orders` z W-05 i W-06), `katalog.sql` (sumy md5 polityk i funkcji spoza N2 takie same jak
przed migracją), job `e2e` wszystkich paneli.

Uwaga na przyszłość (ADR-008): nowa kolumna `profiles` nie będzie zmienialna przez `authenticated` bez
osobnego `grant update (kolumna)`. Migracja z Lovable z `grant all on public.profiles to
authenticated` cofnęłaby blokadę e-maila; test B-107 w jobie `baza` to wykryje.

## Testy i CI

- pgTAP (`supabase/tests/`): `rls_macierz.sql`, `rls_luki.sql`, `rpc_b2b.sql`, `katalog.sql`;
  B-101, B-107, B-108, B-110, B-113 jako zwykłe testy (bez `todo`).
- Integracja (`tests/integracja/`): `rejestracja.test.ts` (B-201..B-204 bez `test.fails`, W-07/K3),
  `edge-admin-users.test.ts` (W-07/K3 po `create_user`).
- Wynik lokalny i numery przebiegów CI: raport `docs/07-realizacja/T-37.md`, sekcja „Testy”.

## Advisors

`supabase db advisors --local` bez nowych ostrzeżeń względem ostatniego przebiegu joba `baza` na
kodzie z `main` (172 → 171 wpisów, ubyło `auth_rls_initplan` dla „Clients create orders”);
porównanie w raporcie T-37. CI na PR #38 (run 47520503604) zielone we wszystkich jobach. Nowe polityki używają `(select …)`, więc nie dodają
`auth_rls_initplan`; `private.has_any_role()` ma stały `search_path`.

## Lista migracji

| Migracja | Co zmienia | Zgodna wstecz | Faza (expand/contract) |
|---|---|---|---|
| `20261205122310_n2_dane_dla_kont_bez_roli.sql` | schemat `private` i `has_any_role()`, polityki SELECT 11 tabel i `alerts`, INSERT `b2b_orders`, treść `submit_b2b_order` i `get_b2b_availability`, grant kolumnowy `profiles` | tak (zawęża dostęp, bez zmian kolumn, sygnatur i nazw polityk) | expand |

## Uruchomienie lokalne i wdrożenie

Uruchomienie bez zmian: `README.md`, „Uruchomienie” (`shctl db reset` stosuje nową migrację).
Wdrożenia w N2 nie ma; produkcję wdraża wyłącznie właściciel przez `scripts/deploy-prod.sh`, przy
zleceniu nowej bazy produkcyjnej.

## Rollback

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja odwracająca (poprzednie wyrażenia polityk `using (true)` i
  `with check (client_id = auth.uid())`, treść `submit_b2b_order` z `20260430113738` i
  `get_b2b_availability` z `20260421205957`, `grant update on public.profiles to authenticated`).
  Tej migracji nie edytuje się po scaleniu. Testy wracają do oznaczeń oczekiwanej porażki.

## Gdzie migracja działa

Tylko baza lokalna (`shctl db`) i CI. Migracja nie jest stosowana w bazie w chmurze (ADR-009,
decyzja właściciela z 2026-12-05): stara baza w chmurze zostaje z luką do zlecenia nowej bazy
produkcyjnej.

## Ryzyko synchronizacji Lovable

Migracja trafi do projektu Lovable przez synchronizację GitHuba. Jeśli Lovable zaproponuje jej
zastosowanie w bazie, właściciel nie zatwierdza tego bez osobnej decyzji (ADR-009 pkt 4).

## Przekazanie do eksploatacji

- Właściciel: publikacja w Lovable i decyzja o zastosowaniu migracji (tylko przy nowej bazie
  produkcyjnej), zgoda na kolejne zlecenie (N3 według „Kolejności napraw” raportu M1).
- Orkiestrator: utrzymanie CI; testy N2 w jobach `baza` i `integracja` są regresją dla polityk.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2; bez funkcji `qa-*` (N1).
- Znane: test e2e `F-15/K3` bywa niestabilny (backlog), niezwiązany z N2.
