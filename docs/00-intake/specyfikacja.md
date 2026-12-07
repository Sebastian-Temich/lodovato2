# Specyfikacja: N10 Interfejs panelu admina, magazynu i B2B

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-07T07:14Z.

## Cel i kontekst

Problem: siedem rozbieżności między kartami funkcji a ekranami panelu admina, magazynu i klienta
hurtowego, wykrytych testami M1 i oznaczonych jako oczekiwane porażki. Magazynier nie może wydać
części partii (B-401). Limit alokacji klienta hurtowego pilnuje tylko katalog w przeglądarce, baza
przyjmuje zamówienie ponad limit (B-114). Administrator dostaje techniczny angielski błąd zamiast
powodu odmowy przy kontach (B-301), widzi w „Mroźni” więcej dostępnych kuwet niż klient (B-320), braki
magazynu suchego z dawnych raportów (B-321) i starą ilość po edycji zamówienia hurtowego (B-322). Karta
F-13 opisuje komunikat przy za krótkim powodzie archiwizacji, którego ekran nie pokazuje (B-340, ⚪).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-401, B-114, B-301,
B-320, B-321, B-322, B-340 i wiersz 10 „Kolejności napraw”), karty stanu obecnego
`docs/00-analiza/funkcje/` F-15 (wydanie z mroźni), F-10 i F-25 (alokacje, katalog i zamówienie
hurtowe), F-03 (użytkownicy), F-07 (mroźnia), F-06 i F-02 (magazyn suchy, pulpit), F-09 (zamówienia
hurtowe admina), F-13 (porządkowanie). Poprzedni cykl: `docs/cykle/M10-n9-inwentaryzacja-punktu/`
(W-46–W-48, ADR-027); wzorzec zapisu zapasowego na starej bazie: ADR-024 (N7); dzień polski: ADR-023,
ADR-025.

Przyczyny (kod po N9, `origin/main`):

| Błąd | Miejsce | Co robi | Rodzaj naprawy |
|---|---|---|---|
| B-401 | `src/components/warehouse/TransferForm.tsx:78-82` | `handleBatchChange` ustawia ilość na cały stan partii; brak pola ilości. Funkcja `wydaj_z_mrozni` (N7) i zapis zapasowy już przyjmują ilość | tylko ekran (W-49) |
| B-114 | `submit_b2b_order` (`supabase/migrations/20261205122310_n2_…:91-…`) | sprawdza dostępność w mroźni, nie czyta `b2b_allocations`; katalog (`useB2BAllocations`) liczy limit z zamówień, także anulowanych | **migracja** (nowa treść funkcji, ta sama sygnatura) + ekran: komunikat i liczenie limitu w katalogu (W-50) |
| B-301 | `src/components/admin/UsersList.tsx:38-56` | przy odpowiedzi spoza 2xx pokazuje `FunctionsHttpError.message`, nie `body.error` | tylko ekran (W-51) |
| B-320 | `src/hooks/useAdminFreezer.ts:55` | `availableQty = max(0, b2bVisible − reserved)` bez `min(…, PEŁNE)` | tylko ekran (W-52) |
| B-321 | `src/components/admin/AdminDryStorage.tsx:28-66`, `src/hooks/useAdmin.ts:486-489` | 50 ostatnich raportów wszystkich punktów; kafelek liczy całą historię | **migracja** (zestawienie najnowszych raportów: widok albo funkcja) + ekran z zapasem dla starej bazy (W-53) |
| B-322 | `src/components/admin/EditB2BOrderModal.tsx:11, 28-33` | mutuje obiekty z cache React Query | tylko ekran (W-54) |
| B-340 | `src/components/common/ArchiveActionMenu.tsx:113` wobec karty F-13 | przycisk nieaktywny przy powodzie krótszym niż 3 znaki, komunikat z karty nieosiągalny | wariant A: tylko karta F-13 i test; wariant B: tylko ekran (W-55, pytanie 7) |

Rezultat: magazynier wydaje dowolną część partii (W-49); baza pilnuje limitu alokacji (W-50);
administrator widzi powody odmowy (W-51), właściwą dostępność (W-52), aktualne braki suche (W-53) i
nowe ilości po edycji (W-54); karta F-13 i ekran archiwizacji mówią to samo (W-55); testy siedmiu
błędów jako zwykłe testy regresji (W-56).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); „dziś” i okresy = Europe/Warsaw (T-9, ADR-023, ADR-025); zapis
zapasowy na bazie bez nowych funkcji (ADR-024); odbiór N9.

### Numeracja wymagań

Wymagania N10 zaczynają się od W-49: W-48 to wymaganie testowe N9 (bez karty), a kryteria `W-NN/Kn`
w zamkniętych issue zostają. Kamień N10 w planie: M13.

### Przegląd backlogu i rejestru

| Źródło | Pozycja | Decyzja |
|---|---|---|
| Raport M1, wiersz 10 | B-401, B-114, B-301, B-320, B-321, B-322, B-340 | Włączone: W-49–W-55, testy W-56 |
| `backlog-drobne.md` (2026-12-06, N6 #62) | Niestabilny `test.fail` F-09/K3 B-322 na webkit | Włączone: znika z naprawą B-322 (W-54/K1) |
| `backlog-drobne.md` (2026-12-04, T-12) | Brak nazw dostępnych w panelu admina (kosz, menu archiwizacji, listy w Alokacjach) | Wyłączone: osobne zlecenie dostępności; W-49 i W-55 (B) dodają nazwy tylko dla nowych elementów |
| Karta F-02, „Znane problemy” | Kafelek pokazuje 0 przy błędzie zapytania | Wyłączone: zmiana obsługi błędów pulpitu, poza B-321 |
| Karta F-10, „Znane problemy” | Klient bez alokacji widzi wszystkie smaki bez limitu | Bez zmian (R5 W-50), zgodnie z F-10/K3 |
| Raport M1, `F-10/K1` | „limit pilnuje tylko katalog, RPC go pomija: B-114” | Włączone: W-50 |

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian i bez zmiany haseł; migracja N10 tylko lokalnie i w CI,
  nigdy w chmurze.
- ADR-005: zmiany tylko w plikach z „Zakresu autoryzacji” planu N10; zdjęcie oznaczeń tylko B-401,
  B-114, B-301, B-320, B-321, B-322, B-340. ADR-022, ADR-024 i ADR-027 obowiązują.
- Zmiana ekranu musi działać na starej i nowej bazie (macierz zgodności w „Ryzykach”).
- Odbiór bez ręcznych scenariuszy: weryfikuje CI; właściciel sprawdza ręcznie po wszystkich naprawach.
- Review robi Claude (`konfiguracja.md`, `review`).
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Magazynier (i zarząd w panelu magazynu) | Wydanie części partii | Jak dziś; pole ilości (W-49) |
| Klient hurtowy | Zamówienie w ramach limitu | Jak dziś; baza odrzuca zamówienie ponad limit i smak bez alokacji (W-50) |
| Administrator, Prezes | Użytkownicy, mroźnia, magazyn suchy, zamówienia hurtowe, porządkowanie | Jak dziś; poprawne komunikaty i liczby (W-51–W-55) |
| Kierownik punktu | Raport magazynu suchego | Bez zmian (raport jak dziś, inaczej liczony tylko w panelu admina) |
| Logistyka, kierowca, produkcja | Bez związku z N10 | Bez zmian |
| Konto bez roli, osoba niezalogowana | Ekran oczekiwania, logowanie | Jak po N4, bez zmian |

## Zakres

W zakresie:

- pole ilości w „Wydaniu Towaru” (W-49, B-401);
- limit alokacji w funkcji składania zamówienia hurtowego, komunikat i liczenie limitu w katalogu
  (W-50, B-114);
- powód odmowy z serwera w „Użytkownikach” (W-51, B-301);
- „Dostępne” w „Mroźni” jak w katalogu klienta (W-52, B-320);
- braki magazynu suchego i kafelek z najnowszego raportu punktu (W-53, B-321);
- odświeżenie listy po edycji zamówienia hurtowego (W-54, B-322);
- zgodność karty F-13 i okna archiwizacji według pytania 7 (W-55, B-340);
- testy siedmiu błędów z oczekiwanej porażki na zwykłe testy, nowe testy pgTAP, jednostkowe i e2e
  (W-56);
- „Było → ma być” w kartach stanu obecnego F-15, F-10, F-25, F-03, F-07, F-06, F-02, F-09, F-13.

Pliki do zmiany (pytanie 1; inne pliki tylko po eskalacji):

| Plik | Wymaganie | Zmiana | Migracja |
|---|---|---|---|
| nowa migracja `supabase/migrations/RRRRMMDDHHMMSS_n10_….sql` (nazwa i ewentualny podział według planu) | W-50, W-53 | `create or replace` `submit_b2b_order(jsonb, text, date, uuid)` z limitem alokacji (sygnatura, SECURITY DEFINER, kontrola roli i granty bez zmian); nowe zestawienie najnowszych raportów suchych (widok `security_invoker` albo funkcja, ADR-028); cofnięcie w komentarzu | tak |
| `supabase/tests/katalog.sql` | W-50, W-53, W-56 | nowa suma md5 `submit_b2b_order` (bez zmian `get_b2b_availability`); nowy obiekt bazy w listach według ADR-028 | test bazy |
| `supabase/tests/rpc_b2b.sql`, nowe pliki pgTAP według planu | W-50, W-53, W-56 | `todo('B-114')` zdjęte; testy limitu i zestawienia | test bazy |
| `src/components/warehouse/TransferForm.tsx` | W-49 | pole ilości i walidacja | nie |
| `src/hooks/useB2B.ts` | W-50 | `parseB2BError`: komunikaty alokacji; `useB2BAllocations`: bez anulowanych i odrzuconych, okres w czasie polskim, jedna pozycja na smak z najmniejszym pozostałym limitem (W-50 R10) | nie (działa na obu bazach) |
| `src/components/admin/UsersList.tsx` | W-51 | `callAdminApi`: `body.error` z `FunctionsHttpError` | nie |
| `src/hooks/useAdminFreezer.ts` | W-52 | `availableQty` z `min(b2bVisible, full)` | nie |
| `src/components/admin/AdminDryStorage.tsx`, `src/hooks/useAdmin.ts` (`useAdminKPIs`) | W-53 | zestawienie z bazy, zapas na starej bazie, kafelek z tego samego zestawienia | korzysta z migracji |
| `src/components/admin/EditB2BOrderModal.tsx` | W-54 | kopia pozycji, bez mutacji cache | nie |
| wariant A: `docs/00-analiza/funkcje/F-13.md`; wariant B: `src/components/common/ArchiveActionMenu.tsx` | W-55 | według pytania 7 | nie |

Poza `src/`: testy (`tests/jednostkowe/`, `e2e/operacje/F-15-magazyn.spec.ts`,
`e2e/admin/F-03-uzytkownicy.spec.ts`, `F-06-konfiguracja-pos.spec.ts`, `F-07-mroznia-stan.spec.ts`,
`F-09-zamowienia-b2b.spec.ts`, `F-10-alokacje.spec.ts`, `F-13-trasy-porzadkowanie.spec.ts`,
`e2e/fikstury/` według planu), karty F-NN z listy wyżej, `src/integrations/supabase/types.ts` tylko
przy nowym obiekcie bazy i według ADR-028. Bez zmian: istniejące migracje, `supabase/functions/`,
`supabase/seed.sql`, `src/hooks/useInventory.ts`, `src/hooks/useAdminB2BOrders.ts`.

Poza zakresem:

- limit alokacji przy edycji zamówienia przez administratora (W-50 R8) i zmiany zakładki „Alokacje”;
- wydanie kilku partii jednym zapisem; zmiany zwrotów i strat;
- zmiany funkcji serwerowych `admin-users` i `update-b2b-order`; komunikaty błędów w innych oknach;
- data raportu suchego, filtr wieku, obsługa błędu kafelka pulpitu;
- dodawanie i usuwanie pozycji w edycji zamówienia;
- dostępność całego panelu admina (backlog T-12);
- zmiany w starej bazie w chmurze, publikacja w Lovable.

## Wymagania

### W-49: Wydanie towaru z mroźni z wybraną ilością (musi)

Jako magazynier chcę wpisać ilość wydania z partii, aby wydać tyle kuwet, ile potrzebuje odbiorca, a
resztę zostawić w mroźni.

- Given partia z 10 szt., when magazynier wydaje 4 do punktu z kierowcą X, then mroźnia ma 6, auto X
  ma 4, a kierowca ma punkt trasy na dziś (B-401).
- Given ilość 0 albo 11 przy stanie 10, when magazynier próbuje wydać, then komunikat „Podaj ilość od
  1 do 10 szt.” i nic nie zapisane.

### W-50: Limit alokacji pilnowany przy składaniu zamówienia hurtowego (musi)

Jako administrator chcę, żeby baza nie przyjęła zamówienia ponad limit alokacji klienta, aby limit
działał niezależnie od stanu katalogu w przeglądarce.

- Given alokacja Śmietanki 10 na tydzień, when klient zamawia 11, then zamówienie odrzucone z
  komunikatem o limicie i nic nie zapisane (B-114).
- Given zamówione 4 w tym tygodniu, when klient zamawia 6, then zapis; when 7, then odmowa.
- Given anulowane zamówienie 8 w tym tygodniu, when klient zamawia 10, then zapis.

### W-51: Komunikaty odmowy w zarządzaniu użytkownikami (musi)

Jako administrator chcę zobaczyć powód odmowy serwera, aby wiedzieć, dlaczego operacja na koncie się
nie udała.

- Given administrator usuwa własne konto, when serwer odmawia, then widzi „Nie możesz usunąć swojego
  konta” (B-301).

### W-52: Kolumna „Dostępne” w Mroźni nie przekracza stanu PEŁNE (musi)

Jako administrator chcę widzieć w „Mroźni” tę samą dostępność co klient hurtowy, aby nie obiecywać
towaru, którego nie ma.

- Given PEŁNE 3, B2B Widoczne 6, rezerwacje 2, when „Mroźnia”, then „Dostępne” 1 (B-320).

### W-53: Braki magazynu suchego z najnowszego raportu każdego punktu (musi)

Jako administrator chcę widzieć braki z najnowszego raportu każdego punktu, aby nie zamawiać towaru
już uzupełnionego.

- Given starszy raport punktu z brakiem i nowszy bez braku, when „Mag. Suchy” → „Braki”, then punktu
  nie ma w tabeli, a kafelek „Braki Suche” ma tę samą liczbę co zakładka (B-321).

### W-54: Po edycji zamówienia hurtowego lista pokazuje nowe ilości (musi)

Jako administrator chcę zobaczyć nową ilość zaraz po zapisie, aby nie zmieniać zamówienia drugi raz.

- Given pozycja 5 szt, when zmiana na 3 i zapis, then wiersz pokazuje „3 szt × 40.00 PLN” bez
  przeładowania (B-322).

### W-55: Archiwizacja z za krótkim powodem (może)

Jako administrator chcę, żeby karta funkcji i ekran archiwizacji mówiły to samo, aby testy i odbiór
sprawdzały prawdziwe zachowanie.

- Wariant A: Given powód „ab”, when okno archiwizacji, then przycisk nieaktywny, a karta F-13 opisuje
  to zachowanie (B-340).
- Wariant B: Given powód „ab”, when kliknięcie, then „Powód archiwizacji musi mieć min. 3 znaki” pod
  polem.

### W-56: Testy N10 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy B-401, B-114, B-301, B-320, B-321, B-322 i B-340 były zwykłymi
zielonymi testami, aby powrót błędu czerwienił CI.

- W-56/K1: Given `e2e/operacje/F-15-magazyn.spec.ts`, `supabase/tests/rpc_b2b.sql`,
  `e2e/admin/F-03-uzytkownicy.spec.ts`, `F-07-mroznia-stan.spec.ts`, `F-06-konfiguracja-pos.spec.ts`,
  `F-09-zamowienia-b2b.spec.ts` i `F-13-trasy-porzadkowanie.spec.ts`, when zmiana jest gotowa, then
  nie mają `test.fail`/`todo` z B-401, B-114, B-301, B-320, B-321, B-322 ani B-340, a testy są zielone
  (numery błędów zostają w nazwach testów; przy wariancie A test B-340 sprawdza nowe kryterium F-13).
- W-56/K2: Given testy N7 (W-41), N8 (W-45) i N9 (W-48), when zmiana jest gotowa, then zielone bez
  zmian oczekiwań; po N10 w repo nie zostaje żadne aktywne oznaczenie oczekiwanej porażki:
  `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src` daje pusty
  wynik. Wzorzec obejmuje tylko wywołania na początku linii (także wieloliniowe `test.fail(` z opisem
  B-NNN w następnej linii), a pomija komentarze z tymi słowami w plikach spoza zakresu N10, których
  ADR-005 nie pozwala zmieniać: `e2e/operacje/F-17-logistyka-auto.spec.ts:20`,
  `e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts:27`, `tests/integracja/anon.test.ts:18`
  (i `tests/jednostkowe/data-dostawy-b2b.test.ts:11`). Na `origin/main` przed N10 to polecenie
  zwraca dokładnie osiem linii: oznaczenia B-401, B-321, B-340, B-301 (dwa), B-322, B-320 i B-114.
- W-56/K3: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, `lint:prog` nie
  przekracza progu, a `db advisors` bez nowych ostrzeżeń względem ostatniego przebiegu `baza` na
  `main`.
- W-56/K4: Given `git diff origin/main`, when zmiana jest gotowa, then w `src/` zmieniają się tylko
  pliki z tabeli „Pliki do zmiany” (i `types.ts` według ADR-028), w `supabase/migrations/` są tylko
  nowe pliki N10, a istniejące migracje, `supabase/functions/` i `supabase/seed.sql` są bez zmian.
- W-56/K5: Given nowa migracja, when `shctl db reset` i job `baza` na czystej bazie, then przechodzi,
  a jej komentarz opisuje cofnięcie (poprzednia treść `submit_b2b_order` z migracji
  `20261205122310_n2_…`, usunięcie nowego zestawienia).
- W-56/K6: Given karty stanu obecnego F-15, F-10, F-25, F-03, F-07, F-06, F-02, F-09 i F-13, when
  zmiana jest gotowa, then mają wypełnione „Było → ma być” z kryteriami W-49–W-55.
- W-56/K7: Given macierz zgodności z „Ryzyk”, when zmiana jest gotowa, then dokumentacja wydania N10
  ją opisuje, a wiersz „nowy ekran / stara baza” ma dowód: testy jednostkowe zapasu W-53/K4 i
  komunikatu W-50/K6.
- W-56/K8: Given `supabase/tests/katalog.sql`, when zmiana jest gotowa, then zmienia się tylko md5
  `submit_b2b_order` (dowód w raporcie: wartość przed i po) i wpisy nowego obiektu bazy według
  ADR-028; suma pozostałych funkcji, listy SECURITY DEFINER i `search_path` bez innych zmian;
  `rls_macierz.sql` bez zmian oczekiwań dla istniejących tabel.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-49 | `funkcje/W-49.md` | pelna (formularz wieloetapowy, walidacja, obie bazy) | brak designu; „Wydanie Towaru” (F-15) z nowym polem |
| W-50 | `funkcje/W-50.md` | pelna (reguła w bazie, migracja, uprawnienia klienta) | brak designu; katalog i koszyk (F-25) bez zmian wyglądu |
| W-51 | `funkcje/W-51.md` | skrocona (tekst błędu) | brak designu; „Użytkownicy” (F-03) |
| W-52 | `funkcje/W-52.md` | skrocona (jedna wartość w tabeli) | brak designu; „Mroźnia” (F-07) |
| W-53 | `funkcje/W-53.md` | pelna (migracja, dwa ekrany, obie bazy) | brak designu; „Mag. Suchy” (F-06), pulpit (F-02) |
| W-54 | `funkcje/W-54.md` | skrocona (odświeżenie listy) | brak designu; „B2B” (F-09) |
| W-55 | `funkcje/W-55.md` | skrocona (jeden warunek albo poprawka karty) | brak designu; okno „Archiwizacja rekordu” (F-13) |
| W-56 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w kilku plikach `src/`, jednej
nowej migracji (albo dwóch, według planu), testach i kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (job `baza`: limit alokacji, zestawienie raportów, uprawnienia, `katalog.sql`); Vitest jednostkowy (job `test`: walidacja ilości, komunikaty, `callAdminApi`, dostępność, zapas B-321, kopia pozycji); e2e Playwright (job `e2e`, chromium i webkit): F-15, F-03, F-07, F-06, F-02, F-09, F-10, F-13; integracja (job `integracja`) jako regresja |
| Dodatkowe punkty DoD | Brak `test.fail`/`todo` siedmiu błędów; migracja zgodna wstecz (ta sama sygnatura, nowy obiekt bez zmian tabel); `src/` tylko w plikach z tabeli |
| Ograniczenia runnera | Lokalnie lint, typy, testy jednostkowe, build i `shctl db test` poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`. Pięć napraw tylko na ekranie (B-401, B-301, B-320, B-322, B-340), dwie z migracją: nowa treść `submit_b2b_order` (B-114) i zestawienie najnowszych raportów suchych w bazie z zapasem na ekranie (B-321) | Reguła limitu musi być w bazie, bo ekran da się obejść (raport M1); zestawienie w bazie nie pobiera historii raportów do przeglądarki; zapas na ekranie daje poprawny wynik po publikacji na starej bazie |
| Alternatywa | B-114 tylko na ekranie (sprawdzenie przed wysłaniem); B-321 tylko na ekranie (pobranie wszystkich raportów i wybór najnowszego w przeglądarce) | B-114 na ekranie nie zamyka obejścia (test B-114 sprawdza bazę i zostałby czerwony). B-321 na ekranie działa bez migracji, ale pobiera całą historię raportów, która rośnie z każdym dniem |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002).

## Design

Nie dotyczy: bez nowych ekranów. Widoczne zmiany: pole „Ilość (szt.)” w „Wydaniu Towaru” (W-49),
komunikaty o limicie w koszyku klienta (W-50), powody odmowy w „Użytkownikach” (W-51), poprawne
liczby w „Mroźni”, „Mag. Suchy” i na pulpicie (W-52, W-53), odświeżona lista zamówień (W-54), przy
wariancie B komunikat pod polem powodu (W-55). Właściciel nic nie dostarcza do
`docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej, w tym decyzja B-340), checkpoint specyfikacji i planu; odbiór
  na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Zmiany ekranów N10 trafią do Lovable przez synchronizację;
  publikacja tylko decyzją właściciela.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | do ustalenia | Minimum M. ADR w 04-plan: ADR-028 (część o uprawnieniach). Wiadomo: `submit_b2b_order` zachowuje kontrolę roli (N2), SECURITY DEFINER i granty; czyta alokacje i zamówienia tylko wołającego klienta. Nowe zestawienie raportów suchych nie może dać więcej niż tabele raportów (SELECT: `admin`, `ceo`, `logistics`, `pos_leader`). Plan rozstrzyga: widok `security_invoker` czy funkcja, granty (`anon` bez dostępu), `search_path`, wpis w `katalog.sql` i w testach uprawnień |
| Płatności | nie | — |
| Dane osobowe | nie | Bez nowych danych; zestawienie bez autora raportu |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | Minimum M. ADR w 04-plan: ADR-028 „Migracja N10 zgodna wstecz: limit alokacji i zestawienie najnowszych raportów suchych”. Wiadomo: tylko B-114 i B-321 wymagają bazy; `create or replace` `submit_b2b_order` z tą samą sygnaturą (`types.ts` bez zmian dla funkcji); nowy obiekt dla B-321 bez zmian tabel; tylko lokalnie i w CI. Macierz: stary ekran / stara baza — jak dziś (siedem błędów otwartych do publikacji); stary ekran / nowa baza — limit alokacji działa (stary ekran pokaże ogólny komunikat „Nie udało się złożyć zamówienia. Spróbuj ponownie.”), reszta jak dziś; nowy ekran / stara baza — W-49, W-51, W-52, W-54, W-55 naprawione, B-321 naprawione zapasem na ekranie, katalog liczy limit bez anulowanych, ale baza nie pilnuje limitu (B-114 otwarte do nowej bazy); nowy ekran / nowa baza — wszystko naprawione. Plan rozstrzyga: blokadę przy równoległych zamówieniach (R6 W-50), kody i treść błędu alokacji (test oczekuje „alloc|alokac”), okres `date_trunc` w Europe/Warsaw, jedna czy dwie migracje i podział na zadania, wykrywanie braku zestawienia na starej bazie (`PGRST205`/`PGRST202`) |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): do publikacji w Lovable produkcja działa ze
starymi ekranami, a do przejścia na nową bazę limit alokacji pilnuje tylko katalog (B-114 otwarte na
produkcji).

Ryzyko zmiany zachowania klienta hurtowego: po W-50 klient, który dziś obchodzi limit (albo zamawia
smak bez alokacji), dostanie odmowę; anulowane zamówienia przestają zjadać limit. Dowód: W-50/K1–K7.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 3–4 (propozycja dla planu: migracja i ekran B-114; migracja i ekrany B-321; ekrany B-401, B-301, B-320, B-322, B-340); plan rozstrzyga podział |
| Czas kalendarzowy | 1–2 dni robocze z review i CI |
| Czas właściciela | ok. 20 min (paczka 7 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-07T07:14Z): zmiana obejmuje migrację funkcji bazy i nowe zestawienie
(obszar „migracje bazy produkcyjnej” na „tak”, „Auth i RLS” do ustalenia) oraz ekrany czterech ról,
więc proces wymaga trybu M, jak N1–N9; to nie jest tryb L (siedem znanych błędów, 3–4 zadania).

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-49–W-55 | Naprawa wymaga zmiany plików aplikacji i jednej nowej zmiany bazy (limit alokacji i zestawienie braków suchych). Czy zgadzasz się na listę z tabeli „Pliki do zmiany” | Tak: nowa zmiana bazy dla B-114 i B-321, ekrany wydania towaru, katalogu i koszyka hurtowego, użytkowników, mroźni, magazynu suchego i pulpitu, edycji zamówienia hurtowego oraz (według pytania 7) karta F-13 albo okno archiwizacji; bez zmian funkcji serwerowych, seeda i starej bazy | Bez zgody nie da się zdjąć oznaczeń błędów; bez zmiany bazy B-114 zostaje otwarte |
| 2 | W-50 | Jak liczyć wykorzystanie limitu alokacji: jaki okres i które zamówienia | Tydzień od poniedziałku do niedzieli i miesiąc kalendarzowy według czasu polskiego, według chwili złożenia zamówienia; liczą się wszystkie zamówienia klienta poza anulowanymi i odrzuconymi (zarchiwizowane się liczą); katalog liczy tak samo | Anulowanie zwalnia limit; „liczyć też anulowane” zostawia dzisiejsze zachowanie katalogu i karze klienta za anulowanie |
| 3 | W-50 | Klient z alokacjami widzi w katalogu tylko smaki z alokacją. Czy baza ma odrzucać zamówienie smaku bez alokacji | Tak, z komunikatem „Smak „Pistacja” nie jest objęty Twoimi limitami. Usuń go z koszyka.” | Katalog i baza mówią to samo; „nie” pozwala obejść katalog dla smaków bez alokacji |
| 4 | W-50 | Jaki komunikat zobaczy klient przy przekroczeniu limitu | „Przekroczony limit smaku „Śmietanka” na ten tydzień: możesz zamówić jeszcze 6, w koszyku 11. Zmniejsz ilość w koszyku.” (dla limitu miesięcznego „na ten miesiąc”) | Klient wie, ile może zamówić; krótszy tekst bez liczb wymaga zajrzenia do katalogu |
| 5 | W-49 | Jak ma działać ilość przy wydaniu z mroźni | Po wyborze partii pole „Ilość (szt.)” z całym stanem partii; można wpisać od 1 do stanu partii; jedno wydanie to jedna partia (kolejność partii od najstarszej bez zmian); przy złej wartości „Podaj ilość od 1 do N szt.” i przycisk nieaktywny | Dzisiejsze wydanie całej partii zostaje jednym kliknięciem; „pole puste na start” wymusza wpisanie ilości przy każdym wydaniu |
| 6 | W-53 | Co to jest „najnowszy raport” punktu w zestawieniu braków suchych i co liczy kafelek „Braki Suche” | Ostatnio zapisany raport magazynu suchego każdego punktu, bez względu na wiek; kafelek i zakładka „Braki” liczą to samo zestawienie | Lista i kafelek pokazują aktualne braki; „tylko raporty z ostatnich N dni” ukrywa punkty, które dawno nie raportowały |
| 7 | W-55 | B-340: karta mówi o komunikacie przy powodzie archiwizacji krótszym niż 3 znaki, a ekran trzyma przycisk nieaktywny. Co poprawiamy | A: poprawiamy kartę F-13 na „przycisk nieaktywny, dopóki powód ma mniej niż 3 znaki”; ekran bez zmian | A: zero zmian w aplikacji, zachowanie jak dziś. B: przycisk aktywny i komunikat „Powód archiwizacji musi mieć min. 3 znaki” pod polem; mała zmiana okna używanego w kilku zakładkach |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-49, W-50, W-51, W-52, W-54 (Z1), W-55 (Z2) | Lista plików i zmiana bazy | Tak, tabela „Pliki do zmiany” (W-53 Z1 w wierszu 15) | pytanie 1 |
| 2 | W-50 (Z2) | Okres i liczenie limitu | Tydzień od poniedziałku i miesiąc, czas polski, chwila złożenia; bez anulowanych i odrzuconych | pytanie 2 |
| 3 | W-50 (Z3) | Smak bez alokacji | Odmowa z komunikatem | pytanie 3 |
| 4 | W-50 (Z4) | Komunikat o limicie | Tekst z pytania 4 | pytanie 4 |
| 5 | W-49 (Z2) | Ilość wydania | Domyślnie cały stan partii, od 1 do stanu, jedna partia, komunikat i przycisk nieaktywny | pytanie 5 |
| 6 | W-53 (Z2) | Najnowszy raport i kafelek | Ostatni raport punktu bez limitu wieku; kafelek = zakładka | pytanie 6 |
| 7 | W-55 (Z1) | B-340 | Wariant A: poprawka karty F-13 | pytanie 7 |
| 8 | W-49 (Z3) | Miejsce pola ilości | Pod wybraną partią, przed wyborem kierowcy | luka bez pytania |
| 9 | W-49 (Z4) | Kolejność partii | Bez zmian (od najstarszej) | luka bez pytania |
| 10 | W-50 (Z5) | Edycja zamówienia przez administratora | Bez limitu alokacji | luka bez pytania |
| 11 | W-50 (Z6) | Katalog po zmianie | Ta sama reguła co baza | luka bez pytania |
| 12 | W-50 (Z7) | Zamówienie konta zarządu | Bez limitu | luka bez pytania |
| 13 | W-51 (Z2) | Tekst przy odmowie | Tekst serwera; bez tekstu „Błąd serwera” | luka bez pytania |
| 14 | W-52 (Z2) | Reguła „Dostępne” | Jak katalog klienta i baza | luka bez pytania |
| 15 | W-53 (Z1) | Gdzie naprawiamy B-321 | Zestawienie w bazie i zapas na ekranie dla obecnej bazy | pytanie 1 |
| 16 | W-53 (Z3) | Produkt wyłączony po raporcie | Zostaje do następnego raportu | luka bez pytania |
| 17 | W-53 (Z4) | Punkty innego rodzaju | Zestawienie obejmuje każdy punkt z raportem | luka bez pytania |
| 18 | W-54 (Z2) | Zamknięcie okna bez zapisu | Zmiany porzucone | luka bez pytania |
| 19 | specyfikacja | Numer pierwszej karty N10 | W-49 (W-48 to wymaganie testowe N9) | luka bez pytania |
| 20 | specyfikacja | Priorytet B-340 | „może” (waga ⚪ w raporcie M1) | luka bez pytania |
| 21 | W-50 (Z8) | Kilka alokacji tego samego smaku u klienta | Każda musi być spełniona; katalog pokazuje najmniejszy pozostały limit | luka bez pytania (przypadek brzegowy, odwracalny; dziś katalog bierze przypadkowo jedną alokację) |
