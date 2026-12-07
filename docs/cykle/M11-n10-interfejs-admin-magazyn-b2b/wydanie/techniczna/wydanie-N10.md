# Wydanie N10: interfejs panelu admina, magazynu i B2B (techniczne)

Zlecenie N10, kamień M13, issue #92 (T24), #91 (T22), #93 (T23) i #94 (T25); ADR-028. Karty W-49–W-55,
wymaganie testowe W-56 (kryteria w `docs/00-intake/specyfikacja.md`). Naprawa B-401, B-114, B-301,
B-320, B-321, B-322 i B-340 (wariant A). Raporty zadań: `docs/07-realizacja/T-92.md`, `T-91.md`,
`T-93.md`, `T-94.md`.

## Co zmieniono

Jedna nowa migracja z trzema obiektami bazy i osiem plików `src/`. Bez nowych tabel, kolumn, indeksów,
polityk i triggerów; bez zmian istniejących migracji, `supabase/functions/`, `supabase/seed.sql` i
`supabase/config.toml`. Zakres plików od `main` sprzed N10 (`18fa05d`, ostatni commit przed merge'em
pierwszego zadania N10) do końca N10: `docs/07-realizacja/T-94.md`, „Dowody”.

### Baza: `supabase/migrations/20261207092219_n10_alokacje_i_braki_suche.sql` (nowa, #91)

| Obiekt | Było | Jest | Błąd, wymaganie |
|---|---|---|---|
| `public.submit_b2b_order(jsonb, text, date, uuid)` | Treść z N2 (`20261205122310_n2_dane_dla_kont_bez_roli.sql:91-202`): dostępność w mroźni, bez czytania `b2b_allocations`; `search_path = public` | `create or replace` z tą samą sygnaturą, wynikiem `jsonb`, `plpgsql` i SECURITY DEFINER (granty N4 zostają). Blokada klienta `pg_advisory_xact_lock` po `EMPTY_CART`, przed idempotencją; po pętli smaków (`NOT_FOUND`, `INACTIVE`, `NOT_B2B`, `OVERBOOK` jak dziś), przed zapisem `private.sprawdz_limit_alokacji`, gdy wołający nie jest zarządem; `search_path = ''` i pełne nazwy | B-114; W-50/K1–K5, K8, K9; ADR-028 pkt 2 |
| `private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz)` (nowa) | — | Reguła limitu z parametrem chwili: tydzień od poniedziałku i miesiąc kalendarzowy Europe/Warsaw `[początek, koniec)`, bez `cancelled` i `rejected`, zarchiwizowane się liczą, każda alokacja smaku musi się zmieścić; błędy `ALLOCATION_EXCEEDED:smak:okres:pozostało:w_koszyku` i `ALLOCATION_MISSING:smak` (P0001). SECURITY INVOKER, `search_path = ''`, bez EXECUTE dla PUBLIC, `anon`, `authenticated` | B-114; W-50/K2–K4, K10; ADR-028 pkt 3–4 |
| `public.braki_suche_najnowsze` (nowy widok) | — | `with (security_invoker = true)`: pozycje z `shortage_qty > 0` z najnowszego raportu suchego każdego punktu (remis `created_at` → większe `id`), nazwy punktu i produktu przez `left join`; SELECT tylko `authenticated` i `service_role`, bez zapisu | B-321; W-53/K3, K5; ADR-028 pkt 5–6 |

### Ekran: pliki `src/`

| Plik | Zmiana | Błąd, wymaganie, zadanie |
|---|---|---|
| `src/components/warehouse/TransferForm.tsx` | „Wydanie Towaru”: pole „Ilość (szt.)” pod wybraną partią (domyślnie cały stan, „Stan partii: N szt.”), walidacja 1..stan z komunikatem „Podaj ilość od 1 do N szt.”, wydanie wpisanej ilości (także po „Tak, wydaj mimo to”); `useTransferOut` bez zmian | B-401; W-49; #92 |
| `src/hooks/useB2B.ts` | `parseB2BError` rozpoznaje `ALLOCATION_EXCEEDED` i `ALLOCATION_MISSING` (teksty karty W-50); `useB2BAllocations` liczy okres w czasie polskim tą samą regułą co baza, bez anulowanych i odrzuconych, jedna pozycja na smak z najmniejszym pozostałym limitem (`okresAlokacji`, `policzLimity`) | B-114; W-50/K6, K7, K10; #91 |
| `src/integrations/supabase/types.ts` | Wyłącznie wpis widoku `braki_suche_najnowsze` w `Views` (36 dopisanych linii) | W-53; ADR-028 pkt 7; #91 |
| `src/components/admin/UsersList.tsx` | `callAdminApi`: powód odmowy z treści odpowiedzi `admin-users` (`body.error`), w pozostałych przypadkach „Błąd serwera” | B-301; W-51; #93 |
| `src/hooks/useAdminFreezer.ts` | „Dostępne” = `max(0, min(B2B Widoczne, PEŁNE) − rezerwacje)` (`dostepneWMrozni`) | B-320; W-52; #93 |
| `src/hooks/useAdmin.ts` | Wspólna `pobierzBrakiSuche()`: widok, a przy `PGRST205`/`42P01` zapas na ekranie (punkty, jeden najnowszy raport na punkt, pozycje z brakiem, nazwy); używa jej kafelek „Braki Suche” | B-321; W-53/K2, K4; #93 |
| `src/components/admin/AdminDryStorage.tsx` | „Mag. Suchy” → „Braki” z `pobierzBrakiSuche()` | B-321; W-53/K1; #93 |
| `src/components/admin/EditB2BOrderModal.tsx` | Okno edycji pracuje na kopii pozycji z każdego otwarcia, nie zmienia obiektów z cache | B-322; W-54; #93 |

B-340 (W-55, wariant A, odpowiedź 7): bez zmian ekranu. `ArchiveActionMenu.tsx` i `useArchive.ts` bez
zmian; karta `docs/00-analiza/funkcje/F-13.md` opisuje nieaktywny przycisk (K2, „Było → ma być”), a test
B-340 sprawdza to kryterium (#94).

Karty stanu obecnego z wierszami „Było → ma być” N10: F-15 (W-49), F-10 i F-25 (W-50), F-03 (W-51),
F-07 (W-52), F-06 i F-02 (W-53), F-09 (W-54), F-13 (W-55).

## Macierz zgodności (ADR-028 pkt 11, W-56/K7)

Stara baza to baza w chmurze bez migracji N2–N10; nowa baza to lokalna i CI z N10.

| Ekran \ Baza | Stara baza (chmura) | Nowa baza (lokalna, CI, z N10) |
|---|---|---|
| Stary ekran (Lovable przed publikacją) | Jak dziś: siedem błędów otwartych do publikacji. Dowód: ani stara baza, ani stary ekran się nie zmieniają | Limit alokacji i smak bez alokacji pilnowane w bazie; stary ekran pokazuje dla nich ogólny „Nie udało się złożyć zamówienia. Spróbuj ponownie.”; braki suche jak dziś (stary ekran nie czyta widoku); reszta jak dziś. Dowód: ta sama sygnatura i wynik `submit_b2b_order` (pgTAP `katalog.sql`, `rpc_b2b.sql`: role, idempotencja, `OVERBOOK` bez zmian oczekiwań) |
| Nowy ekran (N10) | W-49, W-51, W-52, W-54, W-55 naprawione (zmiany tylko w ekranie); braki suche z zapasu na ekranie; katalog liczy limit bez anulowanych w czasie polskim, ale baza limitu nie pilnuje (B-114 otwarte do zmiany bazy); komunikat alokacji się nie pojawia, inne komunikaty jak dziś. Dowody: testy jednostkowe zapasu W-53/K4 `tests/jednostkowe/braki-suche-zapas.test.ts` („pobierzBrakiSuche: widok i zapas na starej bazie (B-321, W-53/K4)”: przy `PGRST205` i `42P01` wynik zapasu równy wynikowi widoku, punkt z nowszym raportem bez braku znika, inny błąd → błąd) i komunikatu W-50/K6 `tests/jednostkowe/alokacje-b2b.test.ts` („B-114: parseB2BError rozpoznaje błędy limitu alokacji (W-50/K6)”, w tym „inne błędy bez zmian (OVERBOOK, NOT_B2B, INACTIVE, NOT_FOUND, EMPTY_CART, ogólny)”) | Wszystko naprawione. Dowody: pgTAP W-50/K1–K5, K9, K10 (`rpc_b2b.sql`, `n10_limit_alokacji.sql`), W-53/K3, K5 (`n10_braki_suche.sql`); e2e W-49 (`F-15-magazyn.spec.ts`), W-50/K7 (`F-10-alokacje.spec.ts`), W-51 (`F-03-uzytkownicy.spec.ts`), W-52 (`F-07-mroznia-stan.spec.ts`), W-53 (`F-06-konfiguracja-pos.spec.ts`), W-54 (`F-09-zamowienia-b2b.spec.ts`), W-55 (`F-13-trasy-porzadkowanie.spec.ts`) |

## Testy i CI

- Oczekiwane porażki (W-56/K1, K2): na `main` przed N10 polecenie
  `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src` dawało osiem
  linii (B-401, B-321, B-340, B-301 dwa razy, B-322, B-320, B-114); po N10 pusty wynik. Testy zostają
  jako regresja, z numerem błędu w nazwie.
- pgTAP (job `baza`, lokalnie `shctl db test --projekt lodovato`): `rpc_b2b.sql` bez `todo('B-114')`,
  `plan(22)`; nowe `n10_limit_alokacji.sql` (19 asercji, w tym stała chwila `2025-03-13 12:00:00+01` i
  powtórzenie w strefie `America/New_York`) i `n10_braki_suche.sql` (14 asercji, uprawnienia ról);
  `katalog.sql`: md5 `submit_b2b_order` `895da2e9b5844ebe81a2cc244355fa06` → `5fcc9d6c3c0d7c8dd899a8c8adcce07b`,
  wiersz `search_path` tej funkcji, wpisy dwóch nowych obiektów, `plan(44)`; suma pozostałych funkcji,
  polityki, 33 tabele i 21 funkcji SECURITY DEFINER bez zmian. `rls_macierz.sql` bez zmian. Lokalnie
  (T22): 19 plików, 2252 testy zielone.
- Vitest (job `test`): nowe `alokacje-b2b.test.ts` (18), `wydanie-ilosc.test.tsx` (8),
  `uzytkownicy-blad-serwera.test.ts` (9), `mroznia-dostepne.test.ts` (6), `braki-suche-zapas.test.ts` (8),
  `edycja-zamowienia-b2b.test.tsx` (4); razem 19 plików, 206 testów.
- e2e (job `e2e`, chromium i webkit): zdjęte `test.fail` B-401 (F-15/K1), B-301 (F-03/K3, K4), B-320
  (F-07/K1), B-321 (F-06/K3), B-322 (F-09/K3), B-340 (F-13/K2, test przepisany na kryterium wariantu A:
  od `/admin` › „B2B” › „Archiwizuj” › „Archiwizacja rekordu”, „ab” i „  ab  ” — przycisk nieaktywny i
  rekord bez archiwizacji w bazie, „abc” — archiwizacja); nowe F-15/K2 (W-49/K4) i W-50/K7 (F-10).
- `lint:prog` w progu: 189 błędów przy progu 204 (stan wyjściowy 204; nowy kod bez nowych błędów).

Przebiegi CI zadań N10 (wszystkie wymagane joby zielone):

| Zadanie | PR | Przebiegi (CI; SH: `check-dod`, `gitleaks`) | Uwagi |
|---|---|---|---|
| T24 (#92) | #95 | 47789730751; 47789730796 | `baza` pominięty (bez zmian w `supabase/`); e2e 243 passed, 1 flaky (F-15/K3 webkit, poza N10) |
| T22 (#91) | #96 | 47791465742; 47791465754 | `baza` job 146536348877; `integracja` 146536283316; e2e 146536281192 (pierwsze podejście padło na zajętym porcie runnera, ponowione bez zmian kodu) |
| T23 (#93) | #97 | 47803433511; 47803433460 | `baza` pominięty (bez zmian w `supabase/`); przebieg 1 (47801082570) czerwony na niejednoznacznym selektorze, poprawiony |
| T25 (#94) | #98 | 47808747605; 47808747406 | `baza` pominięty na PR (bez zmian w `supabase/`); e2e 246 passed, bez flaky |
| T25 (#94), pełny | #98 | 47860475445 (`workflow_dispatch`, commit `1648737`) | `baza` job 146773016314 zielony (migracje na czystej bazie, pgTAP 19 plików i 2252 testy, `db lint`, `db advisors` 139 wpisów); `e2e` 146773016428, `integracja` 146773016287, `lint`, `typecheck`, `test`, `build`, `audit` zielone |

## Advisors

Na `main` job `baza` nie biegnie (push to „smoke” w `scripts/ci-zakres.sh`, nocnych przebiegów brak),
więc punktem odniesienia jest ostatni job `baza` scalonego PR przed N10 (N9, PR #86, przebieg
47709867116, job 146272819540). Wynik N10 (PR #96, job 146536348877): 139 wpisów, tyle samo co w N9,
żaden nie wymienia `submit_b2b_order`, `sprawdz_limit_alokacji` ani `braki_suche_najnowsze`; `db lint`
z tą samą liczbą linii błędów (6). Szczegóły: `docs/07-realizacja/T-91.md`, „Dowody”. Pełny przebieg
na końcu N10 (T25, przebieg 47860475445, job 146773016314): nadal 139 wpisów, bez żadnego z tych trzech
obiektów, czyli bez nowych ostrzeżeń.

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie”. `shctl db start --projekt lodovato`, `shctl db reset --projekt
lodovato` (migracje z N10 i seed), `shctl db test --projekt lodovato`, `.env.local` z `shctl db status`,
`pnpm dev --port 55526 --strictPort`. Nigdy baza w chmurze (ADR-002).

## Cofnięcie (ADR-028 pkt 12)

- **Baza:** nowa migracja (bez edycji migracji N10) z `drop view if exists
  public.braki_suche_najnowsze;`, `drop function if exists private.sprawdz_limit_alokacji(uuid, jsonb,
  timestamptz);` i treścią `submit_b2b_order` skopiowaną z
  `supabase/migrations/20261205122310_n2_dane_dla_kont_bez_roli.sql:91-202` (`search_path = public`, bez
  limitu i blokady); w `supabase/tests/katalog.sql` przywrócenie wpisów sprzed N10 (md5
  `895da2e9b5844ebe81a2cc244355fa06`, `{search_path=public}`, bez wpisów nowych obiektów, `plan(39)`) i
  `todo('B-114', 1)` w `rpc_b2b.sql`. Granty `submit_b2b_order` zostają (`create or replace`). Ekran po
  cofnięciu bazy działa: braki suche z zapasu (`PGRST205`), katalog liczy limit sam.
- **Ekran:** revert PR zadania (#95, #96, #97; #94 to dokumentacja i test). Dane się nie zmieniają:
  migracja nie zmienia wierszy, a zamówienia odrzucone przez limit nie zostały zapisane.

## Skutki publikacji w Lovable

Kod `src/` trafia do Lovable przez synchronizację z GitHubem; publikacja tylko decyzją właściciela
(`docs/decyzje.md`). Migracja N10 jest stosowana tylko lokalnie i w CI, nie w bazie w chmurze
(ADR-028 pkt 13).

- **Po publikacji ekranu na obecnej bazie (chmura):** działają naprawy samego ekranu: ilość w „Wydaniu
  Towaru” (W-49), powody odmowy przy kontach (W-51), „Dostępne” w „Mroźni” (W-52), braki suche i kafelek z
  najnowszego raportu punktu liczone na ekranie (W-53, jedno zapytanie na punkt), nowe ilości po edycji
  zamówienia (W-54). **Limit alokacji pilnuje tylko katalog** (do zmiany bazy): katalog liczy go bez
  anulowanych i odrzuconych, w czasie polskim, ale baza przyjmie zamówienie ponad limit wysłane z
  pominięciem katalogu (B-114 otwarte); komunikat o limicie się nie pojawia.
- **Do publikacji:** produkcja zostaje ze starym ekranem; sześć błędów ekranu N10 jest tam
  otwartych (B-401, B-114, B-301, B-320, B-321, B-322); B-340 dotyczył tylko karty i jest zamknięty
  dokumentacją.
- **Migracje:** jeśli Lovable zaproponuje zastosowanie migracji albo zmianę bazy, właściciel tego nie
  zatwierdza bez osobnej decyzji.
- **Hasła i konta:** bez zmian.

## Znany stan

- Limit alokacji nie obowiązuje przy edycji zamówienia przez administratora (W-50 R8, poza N10).
- Nowe zapytania limitu i widoku korzystają z pełnych skanów tabel (bez nowych indeksów, ADR-028 pkt 1);
  próg do indeksów i plany: `docs/07-realizacja/T-91.md`, „Iteracja 2”.
- Wariant B W-55 (komunikat pod polem archiwizacji) poza zakresem; ekran archiwizacji bez zmian.
