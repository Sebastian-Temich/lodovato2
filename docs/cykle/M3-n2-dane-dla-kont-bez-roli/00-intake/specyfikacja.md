# Specyfikacja: N2 dane firmy i dane osobowe dla kont bez roli

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-05T11:52Z.

## Cel i kontekst

Problem: rejestracja w aplikacji jest otwarta (decyzja właściciela z 2026-12-04, `docs/decyzje.md`),
a polityki RLS wielu tabel wpuszczają każdego zalogowanego (`to authenticated using (true)`). Konto
bez roli, czekające na ekranie `/oczekiwanie`, czyta więc z bazy dane operacyjne firmy, adresy punktów
i alerty z imionami i e-mailami innych rejestracji, może złożyć zamówienie hurtowe i zmienić e-mail w
swoim profilu. Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-101,
B-201, B-110, B-202, B-108, B-203, B-113, B-204, B-107 i N2 w „Kolejności napraw”),
`docs/cykle/M1/wydanie/produktowa/M1.md` (punkt 3), karty `docs/00-analiza/funkcje/F-01.md`, `F-02.md`,
`F-03.md`, `F-25.md` oraz macierz `supabase/tests/rls_macierz.sql`. Poprzednie cykle:
`docs/cykle/M1/` (testy stanu obecnego, ADR-003) i `docs/cykle/M2-n1-funkcje-bez-autoryzacji/`
(N1, W-01–W-03; wyjątek od Zasady M1 dla napraw, ADR-005).

Rezultat: konto bez roli widzi tylko własny profil na ekranie oczekiwania; dane firmy czytają wyłącznie
konta z rolą, alerty tylko zarząd, zamówienie hurtowe składa klient hurtowy (i zarząd jak dziś), a
e-mail w profilu zmienia tylko system. Wszystkie role zachowują dzisiejszy dostęp. Testy, które w M1
dokumentowały te luki jako oczekiwane porażki, są zwykłymi zielonymi testami regresji.

Ustalenia wejściowe (`docs/decyzje.md`): otwarta rejestracja zostaje (2026-12-04); stara baza w
chmurze bez zmian, repo publiczne, bez publikacji w Lovable (2026-12-05); do rozważenia później
macierz uprawnień ustawiana przez admina (2026-12-04).

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia po zmianie |
|---|---|---|
| Konto bez roli (każda rejestracja) | Poczekać na rolę i zobaczyć, że rola została nadana | Własny profil i własny brak roli; żadnych danych firmy, alertów ani zamówień |
| Administrator, Prezes | Pełny wgląd i zarządzanie | Bez zmian; jedyni czytający alerty |
| Produkcja, magazyn, logistyka, kierowca, kierownik punktu | Dane operacyjne swojej pracy | Odczyt danych firmy bez zmian; tracą odczyt alertów (aplikacja go nie używa) i możliwość zakładania zamówień hurtowych z pominięciem ekranu |
| Klient hurtowy | Katalog, dostępność, zamówienia | Bez zmian; traci odczyt alertów |
| Osoba niezalogowana | Brak | Bez zmian (funkcje bez logowania to zlecenie N4) |

## Zakres

W zakresie:

- warunek „ma rolę” w politykach SELECT 11 tabel z danymi firmy i w `get_b2b_availability` (W-04);
- odczyt alertów tylko dla zarządu (W-05);
- zamówienie hurtowe tylko dla klienta hurtowego i zarządu, w polityce INSERT i w RPC (W-06);
- blokada zmiany e-maila w profilu przez użytkownika (W-07);
- jedna nowa migracja zgodna wstecz (istniejące pliki migracji bez zmian) i przepisanie testów pgTAP i
  integracyjnych tych B-NNN z oczekiwanej porażki na zwykłe testy (W-08);
- aktualizacja „Było → ma być” w kartach stanu obecnego F-01, F-02, F-25.

Poza zakresem:

- stosowanie migracji w starej bazie w chmurze i publikacja w Lovable (decyzja 2026-12-05;
  „Do potwierdzenia” nr 6);
- zawężanie dostępu poszczególnych ról (np. co widzi klient hurtowy) i macierz uprawnień ustawiana
  przez admina;
- zamknięcie rejestracji;
- zapis alertów przez logistykę (B-403, N5), polityki zapisu klienta hurtowego (N3), RPC bez
  logowania i granty `anon`, w tym B-117 na `get_b2b_availability` (N4);
- zmiany ekranów i frontendu.

## Wymagania

### W-04: Konto bez roli nie widzi danych firmy (musi)

Jako właściciel chcę, żeby konto bez roli nie czytało danych firmy, aby otwarta rejestracja nie
dawała wglądu w produkcję, stany i adresy punktów.

- Given konto bez roli, when czyta 11 tabel z danymi firmy albo wywołuje `get_b2b_availability`,
  then dostaje pusty wynik albo odmowę (B-110, B-202, B-108, B-203).
- Given każda z 8 ról, when czyta te tabele, then wynik jest taki jak przed zmianą, a konto bez roli
  widzi ekran oczekiwania ze swoim imieniem i e-mailem.

### W-05: Alerty z danymi osobowymi tylko dla zarządu (musi)

Jako właściciel chcę, żeby alerty z imionami i e-mailami rejestracji czytali tylko Administrator i
Prezes, aby nowa rejestracja nie ujawniała danych innych osób.

- Given konto bez roli albo rola inna niż `admin` i `ceo`, when czyta alerty, then 0 wierszy (B-101,
  B-201).
- Given rejestracja nowego konta, when admin otwiera panel, then widzi alert jak dziś.

### W-06: Zamówienie hurtowe tylko z konta klienta hurtowego (musi)

Jako właściciel chcę, żeby zamówienia hurtowe składał tylko klient hurtowy (i zarząd jak dziś), aby
fałszywe zamówienia nie rezerwowały towaru.

- Given konto bez roli albo rola operacyjna, when składa zamówienie przez RPC albo wprost, then
  odmowa bez żadnych zapisów (B-113, B-204).
- Given klient hurtowy, Administrator albo Prezes, when składa zamówienie, then działa jak dziś.

### W-07: E-mail w profilu zgodny z kontem logowania (powinno)

Jako administrator chcę, żeby e-mail w profilu pochodził z konta logowania, aby lista kont i zamówienia
pokazywały prawdziwy adres.

- Given zalogowany użytkownik, when zmienia e-mail we własnym profilu, then odmowa albo brak zmiany
  (B-107).
- Given zalogowany użytkownik, when zmienia imię we własnym profilu, then zmiana zapisana jak dziś.

### W-08: Testy N2 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk N2 były zwykłymi zielonymi testami, aby powrót luki czerwienił
CI, a regresja ról była widoczna.

- Given `supabase/tests/`, when szukamy `todo` z B-101, B-107, B-108, B-110, B-113, then nie ma
  żadnego, a asercje z tymi numerami istnieją jako zwykłe testy i są zielone w jobie `baza`.
- Given `tests/integracja/rejestracja.test.ts`, when szukamy `test.fails` z B-201, B-202, B-203,
  B-204, then nie ma żadnego, a testy są zielone w jobie `integracja`.
- Given `rls_macierz.sql`, when zmiana jest gotowa, then tabela `luki` nie ma wpisów B-101, B-108,
  B-110, B-113, wiersze macierzy opisują stan po zmianie, a komórki 8 ról dla tabel z W-04 są takie
  jak przed zmianą (W-04/K4).
- Given oznaczenia innych błędów (np. B-102, B-109, B-114, B-117), when zmiana jest gotowa, then
  zostają bez zmian.
- Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`,
  `gitleaks` się kończą, then wszystkie są zielone, a `db advisors` nie ma nowych ostrzeżeń
  względem stanu wyjściowego.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-04 | `funkcje/W-04.md` | pelna (uprawnienia) | brak designu; ekran `/oczekiwanie` bez zmian (F-01) |
| W-05 | `funkcje/W-05.md` | pelna (dane osobowe) | brak designu; panel zarządzania bez zmian (F-02) |
| W-06 | `funkcje/W-06.md` | pelna (uprawnienia) | brak designu; panel B2B bez zmian (F-25) |
| W-07 | `funkcje/W-07.md` | skrocona | nie dotyczy: brak ekranu |
| W-08 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana tylko w migracji SQL, testach i
kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest integracyjny (`rejestracja.test.ts`, job `integracja`); regresja e2e wszystkich paneli (Playwright, job `e2e`) |
| Dodatkowe punkty DoD | Brak `todo`/`test.fails` z numerami N2; macierz 8 ról bez zmian; nowa migracja bez zmiany istniejących plików |
| Ograniczenia runnera | Lokalnie `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Checkpoint specyfikacji i planu, odbiór; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`; polityki RLS i kontrola roli w RPC jedną nową migracją SQL z funkcją pomocniczą „ma rolę” | Zgodne z propozycją raportu M1 i z istniejącymi `has_role`/`is_admin_or_ceo`; jedna funkcja zamiast powtarzanego warunku |
| Alternatywa | Warunek `exists (select 1 from user_roles …)` wpisany w każdą politykę osobno albo zamknięcie rejestracji (konta tylko przez admina) | Pierwsza: więcej powtórzeń i ryzyko rekursji RLS na `user_roles`; druga sprzeczna z decyzją z 2026-12-04 |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia ekranów. Ekran oczekiwania, panel zarządzania i panel B2B działają jak
w F-01, F-02 i F-25; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Checkpoint specyfikacji (lista „Do potwierdzenia” niżej), planu i odbiór zlecenia.
- Nic w panelu Supabase ani w Lovable (decyzja 2026-12-05). Jeżeli Lovable po synchronizacji
  zaproponuje zastosowanie nowej migracji w bazie, nie zatwierdzać bez osobnej decyzji
  („Do potwierdzenia” nr 6).

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: funkcja „ma rolę” i wymiana polityk SELECT, INSERT `b2b_orders` i kontrola roli w `submit_b2b_order`/`get_b2b_availability`. Wiadomo: 11 tabel i `alerts` mają SELECT `to authenticated using (true)`; macierz `rls_macierz.sql` opisuje dzisiejszy dostęp 8 ról i `bez_roli`; widoki mają `security_invoker`; `/b2b` wpuszcza `b2b_client`, `admin`, `ceo`. Plan rozstrzyga: nazwę i SECURITY DEFINER funkcji (bez rekursji na `user_roles`), wzorzec `(select …)` dla `auth_rls_initplan`, wymianę polityk (drop/create w nowej migracji), dowód „bez regresji” (macierz 8 ról, e2e wszystkich paneli, F-01/K2 i F-03/K2 ekran oczekiwania) |
| Płatności | nie | — |
| Dane osobowe | tak | Minimum M. ADR w 04-plan: wspólny z Auth (alerty tylko zarząd, e-mail profilu). Wiadomo: alerty z rejestracji mają imię i e-mail; `profiles` konto bez roli czyta tylko własny. Plan rozstrzyga: grant kolumnowy czy trigger dla `profiles.email`; testy bez treści alertów w logach |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: nowa migracja zgodna wstecz, niestosowana w chmurze przez agentów. Wiadomo: migracje z repo trafiają do Lovable przez synchronizację GitHuba; nie wiadomo, czy Lovable stosuje w bazie chmurowej migracje przychodzące z repo (sam wdraża edge functions); frontend się nie zmienia, więc poprzednia wersja aplikacji działa na nowym schemacie. Plan rozstrzyga: zgodność wstecz (dzisiejszy frontend wszystkich ról), kolejność migracji po `20260513062910`, zapis ryzyka synchronizacji |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko do przyjęcia przez właściciela („Do potwierdzenia” nr 6): stara baza w chmurze z otwartą
rejestracją dalej wydaje dane firmy i alerty kontom bez roli, do czasu nowej bazy produkcyjnej.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (jedna migracja i te same pliki testów pgTAP i integracyjnych; podział dałby konflikty w `rls_macierz.sql`) |
| Czas kalendarzowy | 1 dzień roboczy z review i CI |
| Czas właściciela | ok. 30 min (checkpoint specyfikacji, planu i odbiór) |

## Tryb procesu

Tryb M (zlecono 2026-12-05T11:52Z): zmiana polityk RLS, danych osobowych i migracji to obszary ryzyka,
a proces wymaga dla nich trybu M bez podziału na S.

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-04 (Z1) | Co konto bez roli ma widzieć? | Tylko własny profil (imię i e-mail) na ekranie oczekiwania; żadnych danych firmy | luka, pytanie do checkpointu |
| 2 | W-04 (Z2) | Czy przy okazji zawężamy, co widzą poszczególne role? | Nie: wszystkie role zachowują dzisiejszy odczyt danych firmy; zawężenie per rola (np. klient hurtowy) to osobne zlecenie | luka, pytanie do checkpointu |
| 3 | W-05 (Z1) | Kto czyta alerty? | Tylko Administrator i Prezes; pozostałe role tracą odczyt, z którego aplikacja nie korzysta | luka, pytanie do checkpointu |
| 4 | W-06 (Z1) | Czy Administrator i Prezes mogą dalej składać zamówienia z panelu klienta hurtowego? | Tak, jak dziś; odcinamy konta bez roli i role operacyjne | luka, pytanie do checkpointu |
| 5 | W-07 (Z1) | Czy ktoś poza systemem zmienia e-mail w profilu? | Nie: blokada dla wszystkich zalogowanych, także zarządu; adres zapisują tylko rejestracja i usługa kont | luka, pytanie do checkpointu |
| 6 | W-04 (Z3) | Czy poprawka trafia do starej bazy w chmurze? | Nie: migracja tylko w repo i bazie lokalnej; stara baza zostaje z luką do nowej bazy produkcyjnej (ryzyko przyjęte jak w N1); gdy Lovable zaproponuje zastosowanie migracji, bez zgody nie zatwierdzać | luka, pytanie do checkpointu |
| 7 | W-05 (Z2) | Zapis alertów przez logistykę (B-403) | Zostaje w zleceniu N5 | luka bez pytania (zdecyduj sam) |
| 8 | W-06 (Z2) | Komunikat odrzuconego zamówienia | Ogólna odmowa „brak uprawnień” z bazy; bez nowego tekstu na ekranie | luka bez pytania (zdecyduj sam) |
| 9 | W-04 (Z4) | Karty stanu obecnego F-01, F-02, F-25 nie opisują tych luk | Zadanie dopisuje „Było → ma być” w F-01, F-02 i F-25 | luka bez pytania (zdecyduj sam) |
| 10 | W-08 (specyfikacja) | B-117 (`anon` wykonuje `get_b2b_availability`) dotyczy tej samej funkcji co B-110 | Zostaje w N4 zgodnie z kolejnością napraw; oznaczenie `todo` B-117 bez zmian | luka bez pytania (zdecyduj sam) |
