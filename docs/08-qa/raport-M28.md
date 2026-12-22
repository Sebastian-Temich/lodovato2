# Raport QA: M28 Hasła i konta

Data: 2026-12-22T09:16Z
Commit: cfb724f

## Zakres

Kamień M28 zlecenia N18 (cykl M19-n18-hasla-i-konta). Zamknięte zadania (wszystkie COMPLETED):

- #260 Hasło tymczasowe i blokada w bazie, rejestracja wyłączona (T75, PR #265)
- #261 Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions (T76, PR #266)
- #262 Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila (T77, PR #267)
- #263 „Zmień hasło” obok „Wyloguj” w każdym panelu (T78, PR #268)
- #264 Instrukcje, zrzuty i dokumentacja wydania N18 (T79, PR #269)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- O-1–O-9 z `docs/04-plan/plan.md` (scenariusze odbioru).
- Nowy test `e2e/qa/M28-cykl-hasla-konta.spec.ts` sprawdza dwa przepływy przez kilka funkcji N18:
  1. Klient B2B od założenia konta do zmiany hasła (O-1, O-2, O-3, O-7):
     - ekran logowania bez „Zarejestruj się”;
     - administrator zakłada konto: słabe hasło zostaje odrzucone, hasło z „Wygeneruj” jest tymczasowe;
     - pierwsze logowanie i adres panelu wracają na „Ustaw własne hasło”;
     - po ustawieniu własnego hasła otwiera się panel roli, a hasło tymczasowe przestaje działać;
     - drugie urządzenie loguje się własnym hasłem;
     - „Zmień hasło” na pierwszym urządzeniu: pierwsze zostaje w panelu, drugie traci dostęp;
     - działa tylko najnowsze hasło.
  2. Zapomniane hasło (O-8, O-4):
     - „Zapomniałeś hasła?” bez żadnego żądania do Auth;
     - administrator nadaje hasło tymczasowe przez „Resetuj”;
     - pracownik loguje się hasłem tymczasowym, ustawia własne i trafia do panelu roli;
     - hasło sprzed resetu i hasło tymczasowe nie działają.
- Poszczególne funkcje sprawdzają osobno testy zadań:
  - e2e: `W-92-dodaj-konto`, `W-93-reset`, `W-93-ustaw-haslo`, `W-94-zmien-haslo`, `W-95-zapomniane-haslo`, `F-01-logowanie`;
  - integracja: `rejestracja`, `edge-admin-users`, `edge-konto-haslo`, `edge-update-b2b-order`, `n18-blokada`, `w94-dwa-urzadzenia`;
  - pgTAP: `supabase/tests/n18_hasla.sql`.

## Wyniki testów

Wyniki pochodzą z runu 51020459780 (PR #270, commit `1b7a387` = `cfb724f` + test QA), poza wierszem „Baza”.

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass 236/236 | `pnpm test:e2e`, job `e2e` (473 testy w trzech projektach, 472 zielone za pierwszym razem). Obejmuje wszystkie testy e2e N18 i nowy test QA M28 |
| E2E webkit | pass 236/236 | Ten sam run. Jeden test niestabilny z N17: `e2e/operacje/W-90-tablica.spec.ts:198` (W-90/K2) za pierwszym razem pada na `page.goto("/login")` z błędem „WebKit encountered an internal error”, w powtórce jest zielony. Opis w „Drobnych uwagach” |
| E2E łańcuch | pass 1/1 | Projekt `lancuch` (chromium), cały łańcuch na kontach seeda po migracji N18 |
| Integracja | pass 132/132 (16 plików) | `pnpm test:integracja`, job `integracja`. Obejmuje rejestrację odrzuconą bez zgody, `admin-users`, `konto-haslo`, `update-b2b-order`, blokadę N18 i dwa urządzenia |
| Testy jednostkowe | pass | `pnpm test`, job `test`. Obejmuje `haslo.test.ts`, `Login`, `UstawHaslo`, `AuthContext`, `PendingApproval`, `AddUserModal`, `ResetPasswordModal`, `ZmianaHasla`, `DashboardLayout`, `BrakWidokow`, `instrukcja-pokrycie` |
| Baza (pgTAP) | pass | Job `baza` na PR #265 (migracja N18, run 50931376239): reset od zera, `n18_hasla.sql`, `db lint`, `db advisors`. Na PR #270 pominięty, bo `supabase/` się nie zmienia |
| Testy QA (`e2e/qa/`) | pass 4/4 | `M28-cykl-hasla-konta.spec.ts`, oba testy w chromium (6,0 s i 3,4 s) i w webkit (15,1 s i 8,4 s), za pierwszym razem |
| Lint, typy, build, audit, zakres | pass | Joby `lint`, `typecheck`, `build`, `audit`, `zakres`, `check-dod`, `gitleaks` |
| qa-staging | nie dotyczy | Brak `staging_url`. Staging jest częścią zlecenia produkcyjnego z właścicielem |

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-92 konta zakłada administrator | spełnione | K1: `Login.test.tsx`, e2e `F-01-logowanie.spec.ts`, test QA. K2: integracja `rejestracja.test.ts` (`signUp` kluczem publicznym odrzucony, konto nie powstaje) i pgTAP (straż zakładania kont). K3: integracja `edge-admin-users`, e2e `W-92-dodaj-konto.spec.ts`, test QA (konto z rolą Klient B2B i hasłem tymczasowym). K4: `AddUserModal.test.tsx`, e2e W-92, test QA. K5: integracja `edge-admin-users` (wymuszony błąd zapisu roli usuwa konto). K6: `PendingApproval.test.tsx`, `AuthContext.test.tsx` (brak trasy `/aktywacja`) |
| W-93 hasło tymczasowe z wymuszoną zmianą | spełnione | K1: `UstawHaslo.test.tsx`, `AuthContext.test.tsx`, e2e `W-93-ustaw-haslo.spec.ts` (adres każdego panelu), test QA. K2: pgTAP `n18_hasla.sql` (każda rola i każda tabela public z RLS, RPC, stan po zakończeniu zmiany), integracja `n18-blokada`. K3: `UstawHaslo.test.tsx`, integracja `edge-konto-haslo`, e2e W-93. K4: e2e W-93 i oba testy QA. K5: integracja `edge-admin-users`, e2e `W-93-reset.spec.ts`, e2e W-93 (O-4), test QA 2. K6: pgTAP `n18_hasla.sql` (konta techniczne z migracji tymczasowe, konta seeda nie; `oznacz_istniejace_konta`), reset od zera w jobie `baza`. K7: integracja `edge-admin-users` i `edge-update-b2b-order` (403 przy haśle tymczasowym, działanie po zmianie). K8: integracja `edge-admin-users` z atrapą błędu, `ResetPasswordModal.test.tsx` |
| W-94 zmiana hasła | spełnione | K1: `DashboardLayout.test.tsx`, `BrakWidokow.test.tsx`, e2e `W-94-zmien-haslo.spec.ts` (administrator, logistyka, punkt sprzedaży, klient B2B na 390 i 1280 px). K2: `ZmianaHasla.test.tsx`, integracja `edge-konto-haslo`, e2e W-94. K3: integracja `edge-konto-haslo`, e2e W-94, test QA 1 (klient B2B). K4: integracja `w94-dwa-urzadzenia` (odświeżenie sesji drugiego urządzenia odrzucone od razu, pierwsze zostaje zalogowane) i test QA 1 (drugie urządzenie traci panel w przeglądarce) |
| W-95 zapomniane hasło bez e-maila | spełnione | K1: `Login.test.tsx`, e2e `W-95-zapomniane-haslo.spec.ts`, test QA 2. K2: `Login.test.tsx` z atrapą klienta Supabase, e2e W-95 i test QA 2 (zero żądań `/auth/v1/`) |
| W-96 zasada hasła (bez karty) | spełnione | `src/lib/haslo.test.ts` (8–72 znaki, litera i cyfra); ten sam moduł w edge functions (`_shared/haslo.ts`) sprawdzają integracja `edge-admin-users` i `edge-konto-haslo`; komunikat w e2e W-92, W-93, W-94 i teście QA 1 |

Scenariusze odbioru:

- O-1–O-8 pokrywają testy z tabeli.
- O-9: `git diff --name-status cfdae0f~1 cfb724f` pokazuje zmiany wyłącznie w plikach z „Zakresu autoryzacji”:
  - jedna nowa migracja (`20261221230500_n18_haslo_tymczasowe.sql`, `A`), żadna istniejąca migracja nie jest zmieniona;
  - zmienione funkcje brzegowe tylko `admin-users` i `update-b2b-order`, nowe `konto-haslo` i `_shared`;
  - bez zmian: `supabase/config.toml`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.github/`, konfiguracje Vite, Vitest, ESLint i Playwright;
  - instrukcje wszystkich ról i zrzuty zaktualizowane w PR #269; test pokrycia instrukcji jest zielony;
  - `docs/wydanie/techniczna/wydanie-N18.md` ma kolejność migracji i ustawienia Auth na produkcji.

Sekrety i dane osobowe:

- `gitleaks git --redact --no-banner .`: 934 commity, brak wycieków.
- Test QA zakłada konta z unikalnym adresem `@example.test` i usuwa je na końcu. Hasła generuje w trakcie testu i nigdzie ich nie wypisuje.
- Hasło konta tymczasowego z seeda w `e2e/logowanie/W-93-ustaw-haslo.spec.ts` to syntetyczna wartość tylko dla lokalnej bazy, jak `HASLO_TESTOWE` (ADR-003 pkt 5).

## Zgłoszenia

Tylko 🔴 krytyczne i 🟡 istotne; każde staje się issue `typ:qa` przez `shctl task create`.
Przyczyna: `wymaganie` (luka lub sprzeczność w specyfikacji albo karcie), `kod`, `test` (brak albo zły
test), `design` (brak lub niespójność designu).

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Zgłoszenia ⚪ drobne, bez issue; orkiestrator przenosi je do `docs/backlog-drobne.md`. Każda pozycja
zaczyna się od przyczyny, np. `- (przyczyna: design) odstęp nagłówka`.

- (przyczyna: test) `e2e/operacje/W-90-tablica.spec.ts:198` (W-90/K2, N17) w webkit za pierwszym razem
  padł na `page.goto("/login")` z błędem przeglądarki „WebKit encountered an internal error” (run
  51020459780), w powtórce zielony. Błąd przeglądarki przy nawigacji, a nie asercja testu; test i kod
  M28 go nie zmieniają. Jeśli powtórzy się w kolejnych runach, warto dodać obsługę tego błędu w
  `wypelnijLogowanie` albo zgłosić go jako niestabilny.
- (przyczyna: test) Job `baza` dalej nie uruchamia się na PR `stage/08-qa`, więc wynik pgTAP pochodzi z
  PR #265 (ta sama uwaga co w QA M27; `supabase/` od tego czasu zmieniały tylko PR-y zadań M28 z
  zielonym `baza`).

## Przyczyny

Liczba zgłoszeń wszystkich wag; orkiestrator przepisuje ten wiersz do „Przyczyn uwag” w `docs/metryki.md`.

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M28 | 0 | 0 | 2 | 0 | 0 |

## Werdykt

PASS. W-92–W-96 są spełnione z dowodem w CI w chromium i webkit, oba przepływy między funkcjami N18 działają za pierwszym razem, a zgłoszeń 🔴 i 🟡 brak.
