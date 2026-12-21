# Raport QA: M27 Jedna rola, tablica i menu B2B

Data: 2026-12-21T14:31Z
Commit: b3a5061

## Zakres

Kamień M27 zlecenia N17 (cykl M18-n17-poprawki-przed-produkcja). Zamknięte zadania (wszystkie COMPLETED):

- #242 Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja (T69, PR #248)
- #243 Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok (T70, PR #246)
- #244 Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu (T71, PR #247)
- #250 Tablica logistyki na całą szerokość ekranu (T73, PR #251)
- #245 Instrukcje, zrzuty i dokumentacja wydania N17 (T72, PR #252)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- O-1–O-7 z `docs/04-plan/plan.md` (scenariusze odbioru).
- Przepływ między funkcjami M27 i N16 (nowy test `e2e/qa/M27-tablica-menu-b2b-przeplyw.spec.ts`):
  1. Logistyk na 1024 px widzi tablicę w jednym rzędzie, która przewija się w bok.
  2. Logistyk ładuje zamówienie z kolumny „Do załadunku” na auto kierowcy.
  3. Klient B2B na telefonie 390 px otwiera „Dostawy” jednym kliknięciem z dolnego paska bez „Więcej” i potwierdza dostawę.
  4. U logistyka karta trafia do ostatniej kolumny „Dostarczone”, a kontener tablicy przewija się do niej.
  5. Towar przechodzi z auta do odbiorcy.
- Dawne konto prezesa jako administrator: panel, „Uprawnienia”, „Użytkownicy” i „Instrukcja” z przełącznikiem bez Prezesa. Pokrywają to istniejące testy W-89, W-82 i M23-M24.

## Wyniki testów

Wszystkie wyniki pochodzą z runu 50823423970 (PR #253, commit `7dc3159` = `b3a5061` + test QA).

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass 216/216 | `pnpm test:e2e`, job `e2e`. Obejmuje W-89, W-90, W-91, W-82, M23-M24 i nowy test QA M27 |
| E2E webkit | pass 216/216 | Ten sam run. Jeden test niestabilny: F-15/K4 zielony w powtórce (znany z backlogu, poza M27) |
| E2E łańcuch | pass 1/1 | Projekt `lancuch` (chromium), z kontem dawnego prezesa jako administratorem |
| Integracja | pass 93/93 (13 plików) | `pnpm test:integracja`, job `integracja`. Obejmuje `tests/integracja/edge-admin-users.test.ts` (zapis `ceo` z pominięciem ekranu odrzucony, ochrona ostatniego administratora) |
| Testy jednostkowe | pass | `pnpm test`, job `test`. Obejmuje `w89-listy-rol.test.tsx`, `AdminUprawnienia.test.tsx`, `LogisticsPickingQueue.test.tsx`, `uklad.test.tsx`, `instrukcja-pokrycie.test.ts` |
| Baza (pgTAP) | pass | Job `baza` na PR #248 (migracja N17): `supabase/tests/n17_jedna_rola.sql`, reset od zera, `db lint`, `db advisors`. Na PR #253 pominięty, bo `supabase/` się nie zmienia |
| Testy QA (`e2e/qa/`) | pass 2/2 | `M27-tablica-menu-b2b-przeplyw.spec.ts` w chromium (5,0 s) i webkit (7,3 s) |
| Lint, typy, build, audit | pass | Joby `lint`, `typecheck`, `build`, `audit` |
| qa-staging | nie dotyczy | Brak `staging_url`. Staging jest częścią zlecenia produkcyjnego z właścicielem |

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-89 jedna rola administratora | spełnione | K1: pgTAP `n17_jedna_rola.sql` (konta `ceo` → `admin`, konto z obiema rolami traci `ceo`). K2: e2e `W-89-jedna-rola.spec.ts` (oba konta administratora, „Uprawnienia”, „Użytkownicy”). K3: `w89-listy-rol.test.tsx`, e2e W-89 (lista ról bez Prezesa), integracja `edge-admin-users` i pgTAP (zapis `ceo` odrzucony). K4: `AdminUprawnienia.test.tsx`, e2e `W-69-uprawnienia.spec.ts` (brak kolumny Prezes). K5: integracja `edge-admin-users` i e2e `F-03-uzytkownicy.spec.ts` (ostatni administrator). K6: e2e `W-82-strona.spec.ts` i `M23-M24-instrukcja-przeplyw.spec.ts` (7 ról w przełączniku), `instrukcja-pokrycie.test.ts` |
| W-90 tablica w jednym rzędzie | spełnione | K1: e2e `W-90-tablica.spec.ts` na 390, 768, 1024, 1280, 1536 i 1920 px oraz test QA M27 na 1024 px (5 kolumn na jednej wysokości). K2: e2e W-90 i test QA (przewijanie w bok, nagłówek zostaje). K3: e2e W-90 (min 280 px, 85% poniżej 768 px, wypełnienie kontenera, bez ucięcia). K4: e2e W-90 (klawiatura) i `LogisticsPickingQueue.test.tsx` |
| W-91 menu klienta B2B | spełnione | K1: e2e `W-91-menu-b2b.spec.ts` (6 pozycji bez „Więcej” na 360, 390, 768 i 1280 px) i test QA M27. K2: e2e W-91 i test QA („Dostawy” jednym kliknięciem z dolnego paska). K3: e2e W-91 (etykiety bez ucięcia). K4: e2e W-91 (POS z „Więcej”) i `uklad.test.tsx` |

Scenariusze odbioru:

- O-1–O-6 pokrywają testy z tabeli.
- O-7: `git diff --name-status f9af5fb b3a5061` pokazuje zmiany wyłącznie w plikach z „Zakresu autoryzacji”:
  - jedna nowa migracja (`A`) i żadna istniejąca migracja nie jest zmieniona;
  - spośród funkcji brzegowych zmieniona tylko `admin-users`;
  - bez zmian: `package.json`, `pnpm-lock.yaml`, `.github/`, konfiguracje;
  - `prezes.md` usunięty;
  - zrzuty zaktualizowane w PR #252;
  - `docs/wydanie/techniczna/wydanie-N17.md` ma sekcję „Migracje i kolejność przy produkcji”.

Sekrety i dane osobowe:

- `gitleaks git --redact --no-banner --log-opts=f9af5fb..b3a5061 .`: 33 commity, brak wycieków.
- Test QA używa kont z fikstury z unikalnym znacznikiem i nie wypisuje haseł.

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

- (przyczyna: test) `e2e/operacje/F-15-magazyn.spec.ts` F-15/K4 w webkit znów niestabilny (run
  50823423970, zielony w powtórce). Problem znany z backlogu (wiersz T-221, 2026-12-18), poza zakresem
  M27; bez nowego wiersza, jeśli tamten jest jeszcze otwarty.
- (przyczyna: test) Job `baza` nie uruchamia się na PR bez zmian w `supabase/`, więc wynik pgTAP dla QA
  pochodzi z PR #248 (`main` ma od tego czasu tylko zmiany dokumentacji i e2e). Możliwy pełny przebieg
  `baza` na PR `stage/08-qa` (propozycja dla systemu).

## Przyczyny

Liczba zgłoszeń wszystkich wag; orkiestrator przepisuje ten wiersz do „Przyczyn uwag” w `docs/metryki.md`.

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M27 | 0 | 0 | 2 | 0 | 0 |

## Werdykt

PASS. W-89, W-90 i W-91 są spełnione z dowodem w CI w chromium i webkit, przepływ między funkcjami M27 i N16 działa, a zgłoszeń 🔴 i 🟡 brak.
