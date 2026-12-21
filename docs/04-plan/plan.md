# Plan: N18 Hasła i konta

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `193731f`. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Kolejny cykl (`M19-n18-hasla-i-konta`): plan opisuje zmianę względem architektury po N17
(`docs/cykle/M18-n17-poprawki-przed-produkcja/04-plan/plan.md` i wcześniejsze cykle). Numeracja:
ADR-043, kamień M28, zadania T75–T79 (N17 skończyło na ADR-042, M27, T74).

Decyzje właściciela (2026-12-21, `decyzje.md`): konta zakłada wyłącznie administrator; przy pierwszym
logowaniu i po resecie przez administratora wymuszona zmiana hasła przed wejściem do panelu;
użytkownik zmienia hasło sam; hasło co najmniej 8 znaków z literą i cyfrą; bez e-maili (SMTP firmowy
później), więc „Zapomniałeś hasła?” odsyła do administratora; odpowiedzi 1–7 z intake zaakceptowane.

## Architektura

Krótko: tyle, ile potrzeba do rozpisania zadań. Szczegóły w ADR-043.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| Logowanie bez rejestracji, „Zapomniałeś hasła?” z informacją | `/login` (`src/pages/Login.tsx`, `src/contexts/AuthContext.tsx`) | Ekran logowania designu v2: `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`, bez nowych ekranów; teksty z kart W-92, W-95 | W-92, W-95 |
| Ekran oczekiwania bez rejestracji, usunięta strona aktywacji | `/oczekiwanie` (`PendingApproval.tsx`); trasa `/aktywacja` (`ActivationSuccess.tsx`) usunięta z `src/App.tsx` | Jak wyżej | W-92 |
| Dodanie konta przez administratora z „Wygeneruj” | `/admin?widok=admin.uzytkownicy` → „Dodaj użytkownika” (`AddUserModal.tsx`, `UsersList.tsx`); edge function `admin-users` (`create_user`) | Panel administratora designu v2 (`AdminV2.jsx`), okno jak dziś + przycisk „Wygeneruj”; stany z karty W-92 | W-92, W-96 |
| „Resetuj hasło” przez administratora | `/admin?widok=admin.uzytkownicy` → „Resetuj” (`ResetPasswordModal.tsx`); `admin-users` (`reset_password`) | Jak wyżej; stany okna z karty W-93 | W-93, W-96 |
| „Ustaw własne hasło” (hasło tymczasowe) | `/ustaw-haslo` (nowa `src/pages/UstawHaslo.tsx`, trasa w `src/App.tsx`, straż w `AuthContext`); edge function `konto-haslo` (nowa) | Styl ekranu logowania designu v2 (karta na środku, logo); brak osobnego ekranu w designie (decyzja: układ logowania) | W-93, W-96 |
| Blokada konta z hasłem tymczasowym na serwerze | Polityki RLS, pomocniki ról, RPC; edge functions `admin-users`, `update-b2b-order`; migracja `supabase/migrations/<ts>_n18_haslo_tymczasowe.sql` | — | W-93 |
| Rejestracja wyłączona na serwerze | Wyzwalacz `BEFORE INSERT` na `auth.users` (ta sama migracja) | — | W-92 |
| „Zmień hasło” | Przycisk obok „Wyloguj”: `src/components/DashboardLayout.tsx`, `src/components/uklad/UkladDotykowy.tsx`, `src/pages/BrakWidokow.tsx`; okno `src/components/konto/ZmianaHasla.tsx` (nowe); `konto-haslo` | Okna panelu administratora designu v2 (styl `ResetPasswordModal`); ikona kłódki w pasku dotykowym | W-94, W-96 |

### Model danych

Zasada bez zmian: migracje zgodne wstecz (expand/contract), istniejących plików migracji nie
zmieniamy. Jedna migracja N18 (ADR-043 pkt 1–3, 7):

- tabela `private.stan_hasla` (`user_id`, `haslo_tymczasowe`, `sesje_wazne_od`, `zmieniono_o`), bez
  praw dla `authenticated`; wiersz dla nowego konta z wyzwalacza `AFTER INSERT` na `auth.users`
  (tymczasowe, gdy konto zakłada Supabase Auth; nie, gdy wstawia je `postgres`: seed, pgTAP);
- tabela `private.zgody_zalozenia` (jednorazowa zgoda na adres, 5 min) i wyzwalacz `BEFORE INSERT`
  `private.straz_zakladania_kont` (dla `session_user = 'supabase_auth_admin'` konto tylko ze zgodą,
  więc `signUp` odpada);
- funkcja `private.sesja_zablokowana()` (przypadki brzegowe w ADR-043 pkt 2); RPC dla `authenticated`:
  `public.stan_mojego_hasla()` (osobno `haslo_tymczasowe` i `token_aktualny`, także przy blokadzie),
  `public.czy_sesja_zablokowana()`; RPC tylko dla `service_role` (wołane przez edge functions, schemat
  `private` nie jest w API): `public.konto_zgoda_zalozenia(text)`, `public.konto_cofnij_zgode(text)`,
  `public.haslo_oznacz_tymczasowe(uuid)`, `public.haslo_zakoncz_zmiane(uuid)`,
  `public.konto_usun_sesje(uuid)`;
- `create or replace` pomocników ról z tą samą sygnaturą (odmowa dla zablokowanej sesji wołającego);
- polityki `AS RESTRICTIVE` na każdej tabeli `public` z RLS;
- dane: `private.oznacz_istniejace_konta()` oznacza każde istniejące konto jako tymczasowe (W-93 R5;
  przy `db reset` to 8 kont technicznych bez hasła z migracji `20260423124558`, dowód K6 w pgTAP).

Seed: konta testowe nietymczasowe z wyzwalacza (bez zmian w ich wierszach), jedno nowe konto testowe
z hasłem tymczasowym (dane tylko w seedzie). Istniejące pliki pgTAP bez zmian (konta wstawiane jako
`postgres`, tokeny bez `iat`). Kontrakcja nie jest potrzebna.

### Integracje

Brak zewnętrznych. Nowa edge function `konto-haslo` (Supabase Auth admin API, klucz `service_role` z
środowiska funkcji, jak `admin-users`). Bez e-maili.

### Bezpieczeństwo

- Dostęp do danych zależy od stanu hasła i świeżości tokenu (ADR-043 pkt 2): konto z hasłem
  tymczasowym nie czyta ani nie zapisuje żadnych danych, nie wykona RPC ani edge function z kontrolą
  roli; token sprzed „Resetuj” albo „Zmień hasło” traci dostęp od razu. Testy pozytywne i negatywne
  dla każdej roli (pgTAP, testy integracyjne).
- Konta zakłada tylko administrator (`admin-users`); `signUp` odrzuca baza. Bez sekcji `[auth]` w
  `config.toml` (ADR-002 pkt 3 bez zmian).
- Zasada hasła W-96 sprawdzana w `admin-users` i `konto-haslo` (wspólny moduł) i na ekranie.
  Znane ograniczenie: bezpośrednie wywołanie Auth z kluczem publicznym omija zasadę lokalnie i w CI;
  na produkcji zamyka je ustawienie właściciela w panelu Supabase (zadanie właściciela). Takie
  wywołanie nie zdejmuje hasła tymczasowego.
- Administrator nie zna haseł pracowników po ich zmianie; hasło tymczasowe widać tylko w otwartym
  oknie. Hasła nie trafiają do logów, odpowiedzi, dokumentów ani zrzutów.
- Dane osobowe: bez nowych pól (adres e-mail, imię i nazwisko jak dziś). Testy, dokumenty i zrzuty bez
  haseł, PIN-ów i adresów kont z seeda i `docs/tested_users.md`.
- Sekrety: bez nowych (funkcje używają zmiennych środowiska Supabase jak dziś).

### Środowiska i droga na produkcję

| Środowisko | Opis w tym projekcie |
|---|---|
| LOCAL | `shctl db` (porty 55521–55529), bez zmian; `functions serve` obejmuje `konto-haslo` |
| PREVIEW | Brak (bez zmian, ADR-002) |
| STAGING | Przy produkcji, razem z właścicielem; N18 nic nie wdraża |
| PROD | Bez dostępu agentów; produkcja w Lovable i stara baza w chmurze bez zmian |

Migracja N18 działa tylko lokalnie i w CI. Przy produkcji (nowy projekt Supabase, ADR-002) wchodzi po
migracjach N17, razem z wdrożeniem `konto-haslo` i publikacją aplikacji jednym krokiem, przed
udostępnieniem aplikacji pracownikom (ADR-043 pkt 7); kolejność opisuje dokumentacja wydania N18.

### Decyzje

- ADR-043 Hasła i konta: stan hasła w `private.stan_hasla`, blokada w pomocnikach ról, politykach
  restrykcyjnych i edge functions, rejestracja wyłączona wyzwalaczem bez `[auth]`, zmiana hasła przez
  `konto-haslo`, kolejność „Resetuj”, istniejące konta tymczasowe.
- Obowiązują: ADR-002 (lokalny Supabase, bez `[auth]`, bez prod), ADR-007 i ADR-014 (role w
  politykach), ADR-031–032 (matryca, design v2), ADR-037–038 (instrukcja, zrzuty), ADR-040 (kierowca),
  ADR-041–042 (jedna rola administratora, układy).

## Kamienie milowe

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M28 | Hasła i konta | Konta zakłada tylko administrator (z „Wygeneruj”), rejestracji nie ma także na serwerze; nowe konto i konto po „Resetuj” logują się hasłem tymczasowym i muszą ustawić własne, zanim zobaczą dane; serwer blokuje takie konto i stare sesje; każdy zmienia hasło sam przez „Zmień hasło”; „Zapomniałeś hasła?” odsyła do administratora; zasada hasła wszędzie; instrukcje, zrzuty i dokumentacja wydania N18. Zadania T75–T79. Odbiór właściciela po kamieniu | W-92, W-93, W-94, W-95, W-96 | Plan zaakceptowany |

Zarys zadań (szczegóły w `06-zadania`), sekwencyjnie:

| ID | Tytuł | Kamień | Kryteria | Zależy | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T75 | Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | M28 | Pierwszy krok: próba wyzwalacza zgody na lokalnym Supabase (ADR-043 pkt 3, wynik w raporcie); W-93/K2, K6 (część bazy); W-92/K2; pgTAP pozytywne i negatywne dla każdej roli i grantów RPC; zakładanie kont przez `admin-users` działa po merge'u (istniejące testy `create_user` zielone); `shctl db reset` od zera, zgodność wstecz, `db lint` i `db advisors` | — | tak | `supabase/migrations/<ts>_n18_haslo_tymczasowe.sql`, `supabase/tests/n18_hasla.sql` (nowy), `supabase/tests/katalog.sql`, `supabase/seed.sql`, `supabase/functions/admin-users/index.ts` (tylko wywołanie `konto_zgoda_zalozenia` w `create_user`), `tests/integracja/fikstury/konta.ts`, `srodowisko.ts`, `tests/integracja/rejestracja.test.ts`, `edge-admin-users.test.ts` (tylko stan hasła kont z testów), `tests/integracja/n18-blokada.test.ts` (nowy), `e2e/fikstury/konta.ts`, `dane-admin.ts`, `dane-operacje.ts`, `dane-pos-b2b.ts`, `dane-lancuch.ts` (tylko zgoda i stan hasła), `src/integrations/supabase/types.ts` |
| T76 | Konta i reset hasła przez administratora | M28 | W-92/K3–K5; W-93/K5, K7, K8; W-96 (serwer i okna) | T75 | nie | `supabase/functions/admin-users/index.ts`, `supabase/functions/update-b2b-order/index.ts` (tylko straż 403), `supabase/functions/_shared/haslo.ts` (nowy), `src/lib/haslo.ts` (nowy, + test), `src/components/admin/AddUserModal.tsx`, `ResetPasswordModal.tsx`, `UsersList.tsx` (+ testy), `tests/integracja/edge-admin-users.test.ts`, `edge-update-b2b-order.test.ts`, `edge-qa-usuniete.test.ts` (tylko lista katalogów `supabase/functions/`: `_shared`), `e2e/admin/W-92-*.spec.ts`, `W-93-reset-*.spec.ts` (nowe) |
| T77 | Logowanie bez rejestracji i „Ustaw własne hasło” | M28 | W-92/K1, K6; W-93/K1, K3, K4; W-95/K1–K2; trasa `/ustaw-haslo` w routingu | T76 | nie | `supabase/functions/konto-haslo/index.ts` (nowa), `src/pages/Login.tsx`, `src/pages/UstawHaslo.tsx` (nowa), `src/pages/PendingApproval.tsx`, `src/pages/ActivationSuccess.tsx` (usunięta), `src/App.tsx`, `src/contexts/AuthContext.tsx` (+ testy), `tests/integracja/edge-konto-haslo.test.ts` (nowy), `edge-qa-usuniete.test.ts` (tylko lista katalogów: `konto-haslo`), `e2e/logowanie/F-01-logowanie.spec.ts`, `e2e/logowanie/W-93-*.spec.ts`, `W-95-*.spec.ts` (nowe) |
| T78 | „Zmień hasło” w nagłówku każdego panelu | M28 | W-94/K1–K4 | T77 | nie | `src/components/konto/ZmianaHasla.tsx` (nowy, + test), `src/components/DashboardLayout.tsx`, `src/components/uklad/UkladDotykowy.tsx`, `src/components/uklad/uklad.test.tsx`, `src/pages/BrakWidokow.tsx`, `BrakWidokow.test.tsx`, `src/components/pos/PanelPunktu.test.tsx` (tylko przycisk), `e2e/logowanie/W-94-*.spec.ts` (nowy) |
| T79 | Instrukcje, zrzuty i dokumentacja wydania N18 | M28 | wszystkie (granice); test pokrycia instrukcji; zrzuty z workflow `zrzuty` | T75–T78 | nie | `docs/uzytkownik/*.md`, `docs/uzytkownik/zrzuty/`, `e2e/zrzuty/` (logowanie, „Ustaw hasło”, „Zmień hasło”, okna administratora), `docs/techniczna/` (Auth, baza i RLS, funkcje brzegowe, N18 w tabeli), `docs/wydanie/techniczna/wydanie-N18.md`, `docs/wydanie/produktowa/N18.md`, `README.md` |

Pliki wspólne: wspólny moduł zasady (`src/lib/haslo.ts`, `supabase/functions/_shared/haslo.ts`) ma
tylko T76; T77 i T78 go importują (zależność). `AuthContext.tsx` i `App.tsx` tylko T77.
`UkladDotykowy.tsx`, `DashboardLayout.tsx` i `BrakWidokow.tsx` tylko T78. Fikstury kont
(`e2e/fikstury/`, `tests/integracja/fikstury/`) tylko T75. `admin-users/index.ts` zmienia T75 (jedna
linia zgody w `create_user`, żeby zakładanie kont działało po merge'u), potem T76 (reszta; zależność).
`edge-admin-users.test.ts` zmienia T75 (stan hasła), potem T76. `edge-qa-usuniete.test.ts` (test B-212,
lista katalogów `supabase/functions/`) zmienia T76 (`_shared`), potem T77 (`konto-haslo`). `konto-haslo` tworzy T77, a T78 tylko go woła. Zadania idą po
kolei, bo każde następne korzysta z poprzedniego.

## Zadania właściciela

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu | `06-zadania` | Wiadomość do orkiestratora |
| Odbiór M28 i N18 (test lokalny: dodanie konta, pierwsze logowanie z „Ustaw własne hasło”, „Resetuj”, „Zmień hasło”, „Zapomniałeś hasła?”) | wydaniem N18 | Test lokalny właściciela |
| Ustawienia Auth w nowym projekcie Supabase: rejestracja wyłączona, minimalna długość hasła 8, wymaganie liter i cyfr, bezpieczna zmiana hasła | produkcją (razem z właścicielem) | Panel Supabase, krok w dokumentacji wydania N18; agent nie ma dostępu |
| Poinformowanie pracowników o haśle tymczasowym przy pierwszym logowaniu po wdrożeniu i przekazanie haseł tymczasowych | produkcją | Hasła przekazuje administrator poza aplikacją |
| Konta prod, staging, `STAGING_DB_URL`, domena, zmienne prod; uzupełnienie `docs/tested_users.md` o hasła po zmianie | produkcją (razem z właścicielem) | Bez zmian; poza N18 (plik prywatny właściciela, agent go nie zmienia) |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Polityka restrykcyjna albo zmiana pomocnika blokuje zwykłe konta | Pracownicy bez dostępu do danych | ADR-043 pkt 2; pgTAP pozytywny dla każdej roli po ustawieniu hasła, pełne e2e w CI | orkiestrator |
| Tabela lub RPC bez blokady (nowa tabela, SECURITY DEFINER bez pomocnika) | Konto tymczasowe czyta dane | Pętla po tabelach z RLS w migracji, pgTAP sprawdza każdą tabelę `public` i próbkę RPC z `rls_macierz.sql`; nowa tabela w kolejnych zleceniach dostaje politykę (zasada w `docs/techniczna/`) | orkiestrator |
| `iat` w tokenie i zegar: token wydany w tej samej sekundzie co `sesje_wazne_od` | Odmowa świeżej sesji albo przepuszczenie starej | Porównanie w sekundach z zaokrągleniem w dół `sesje_wazne_od`; test integracyjny drugiego klienta (W-94/K4) | orkiestrator |
| Bezpośrednie `updateUser` omija zasadę hasła lokalnie i w CI | Słabe hasło ustawione z pominięciem ekranu | Znane ograniczenie (ADR-043 pkt 4); na produkcji zamyka je ustawienie właściciela w panelu | właściciel |
| Migracja oznacza wszystkie konta jako tymczasowe przed publikacją nowej wersji | Pracownicy nie wejdą do panelu w starej wersji | Migracja i publikacja jednym krokiem przy produkcji (ADR-043 pkt 7, dokumentacja wydania) | właściciel |
| Testy e2e i integracyjne zakładają konta przez Auth admin API | Czerwony job `e2e` albo `integracja` | T75 dodaje zgodę i stan hasła do fikstur i linię zgody w `admin-users`; lista celowych zmian w raporcie | orkiestrator |
| Wyzwalacz na `auth.users` nie widzi roli Supabase Auth tak, jak zakłada ADR | Rejestracja nie zablokowana albo zakładanie kont zepsute | Próba na lokalnym Supabase jako pierwszy krok T75, wariant zapasowy w ADR-043 pkt 3; testy integracyjne `signUp` i `create_user` | orkiestrator |

## Scenariusze odbioru

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Brak rejestracji | Ekran logowania; próba `signUp` z pominięciem ekranu (test integracyjny) | Brak „Zarejestruj się”; konto nie powstaje | W-92/K1, K2 | M28 |
| O-2 | Administrator dodaje konto | „Dodaj użytkownika” z „Wygeneruj”, zapis; próba hasła krótszego niż 8 znaków | Konto z rolą powstaje; słabe hasło odrzucone z komunikatem | W-92/K3–K5, W-96 | M28 |
| O-3 | Pierwsze logowanie | Logowanie nowym kontem hasłem tymczasowym, próba wejścia na widok panelu, ustawienie hasła | Tylko „Ustaw własne hasło”; po zapisie panel roli; dane niedostępne przed zapisem także z pominięciem ekranu | W-93/K1–K4 | M28 |
| O-4 | „Resetuj” w trakcie pracy | Pracownik zalogowany; administrator „Resetuj”; pracownik odświeża widok | Dane niedostępne od razu; po zalogowaniu hasłem tymczasowym „Ustaw własne hasło” | W-93/K5, K8 | M28 |
| O-5 | Edge functions przy haśle tymczasowym | Konto administratora z hasłem tymczasowym wywołuje `admin-users`; klient B2B wywołuje `update-b2b-order` (testy integracyjne) | Odmowa | W-93/K7 | M28 |
| O-6 | Istniejące konta po migracji | `shctl db reset`; konto spoza seeda testowego sprzed migracji | Konto tymczasowe; konta testowe działają bez zmian | W-93/K6 | M28 |
| O-7 | „Zmień hasło” | Pracownik punktu, klient B2B i administrator: złe obecne hasło, słabe nowe, poprawna zmiana; drugie urządzenie | Komunikaty z karty; po zmianie stare hasło nie działa, drugie urządzenie traci dostęp | W-94/K1–K4 | M28 |
| O-8 | Zapomniane hasło | „Zapomniałeś hasła?” na ekranie logowania | Informacja o kontakcie z administratorem, „Wróć do logowania”, bez wysyłki e-maila | W-95/K1, K2 | M28 |
| O-9 | Granice N18 i dokumentacja | `git diff` po T79; instrukcje wszystkich ról; test pokrycia | Zmienione tylko pliki z „Zakresu autoryzacji”; zrzuty aktualne; dokument wydania z kolejnością migracji i ustawieniami Auth | W-92–W-96 | M28 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M28 zlecenia N18 (zadania T75–T79 i ewentualne QA kamienia).
- Zakres: W-92–W-96 w granicach ADR-043. Zmiany wyłącznie w plikach z kolumny „Pliki (własne)” zarysu
  zadań oraz w nowych plikach testów kryteriów swojego zadania (Vitest obok komponentu, `tests/`,
  `supabase/tests/`, `e2e/`), z nazwą w raporcie; istniejące testy tylko tam, gdzie sprawdzają
  rejestrację, logowanie, zakładanie kont, reset hasła albo przyciski nagłówka, z opisem celowych zmian
  oczekiwań w raporcie; fikstury kont i testy zakładające konta przez Auth admin API albo `admin-users`
  (w tym istniejące pliki pgTAP z wstawieniem do `auth.users`, gdyby próba z T75 pokazała, że jednak
  ich dotyczy) wyłącznie w zakresie zgody na założenie i stanu hasła; `tests/integracja/edge-qa-usuniete.test.ts`
  wyłącznie lista katalogów `supabase/functions/` (nowe `_shared` i `konto-haslo`); jedna nowa migracja N18; `supabase/seed.sql` tylko stan hasła kont testowych i
  jedno nowe konto testowe z hasłem tymczasowym; edge functions `admin-users`, `update-b2b-order`
  (straż) i nowa `konto-haslo`; zrzuty PNG w `docs/uzytkownik/zrzuty/`; `docs/uzytkownik/`,
  `docs/techniczna/`, `docs/wydanie/*/N18*`, `README.md`, raporty `docs/07-realizacja/T-NR.md`. Bez
  zmian: istniejące pliki migracji, `supabase/config.toml` (bez `[auth]` i `[functions]`), porty,
  wersje zależności (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`), konfiguracje Vite,
  Vitest, ESLint i Playwright, workflow CI, pliki spoza listy. Dostępy: lokalny Supabase i runnery
  GitHuba. Płatne usługi: brak.
- Do kiedy: do odbioru zlecenia N18 przez właściciela.
- Wymaga nowej decyzji właściciela: wysyłka e-maili (SMTP, odzyskiwanie hasła e-mailem); sekcja
  `[auth]` w `config.toml`; samodzielna rejestracja; zmiana roli przy zakładaniu konta poza dzisiejszą
  listą; nowa zależność; dostęp do bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-21T22:12Z (UTC): 0 błędów. Docker działa, gh, git, claude i codex
zalogowane, wolne 41 GB, `porty.md` jest. Uwagi bez wpływu na plan: Obsidian lodovato różni się od
`origin` (widok, orkiestrator), repo `sh-test-adopt` do usunięcia. E2E i zrzuty tylko w CI; lokalna
baza przez `shctl db`.

## Pytania do właściciela

Brak nowych pytań. Decyzje do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Rejestrację i zasadę hasła wymusza baza i nasze funkcje, bez zmiany ustawień Auth w pliku konfiguracji; na produkcji ustawienia Auth ustawiasz w panelu Supabase (zadanie właściciela) | Ustawienia w pliku mogłyby przez Lovable zmienić starą bazę w chmurze, której nie ruszamy | Ustawienia w pliku: zmiana ADR-002 i ryzyko dla starej bazy |
| 2 | Po wdrożeniu wszystkie istniejące konta mają hasło tymczasowe; migracja i publikacja idą jednym krokiem | Zgodnie z kartą W-93 (zmiana haseł przy pierwszym logowaniu); stara wersja aplikacji nie ma ekranu ustawienia hasła | Migracja bez publikacji: pracownicy bez dostępu do panelu do czasu publikacji |

## Następny krok

Właściciel akceptuje plan (ADR-043; kamień M28 z odbiorem; zadania T75–T79) wiadomością do
orkiestratora „akceptuję plan N18”.
