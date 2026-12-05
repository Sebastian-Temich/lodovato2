# Specyfikacja: N1 usunięcie funkcji serwerowych bez autoryzacji

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-05T08:02Z.

## Cel i kontekst

Problem: w repo (publicznym) są funkcje serwerowe Supabase, które działają z kluczem `service_role`
bez sprawdzenia, kto je wywołuje: akcja `bootstrap_users` w `admin-users` (ustawia dowolne hasło
dowolnemu kontu, zakłada konta, przepina role) i trzy funkcje testowe `qa-*` (zakładają, usuwają
konta i ustawiają im stałe hasła). Funkcje `qa-*` mają w kodzie adresy e-mail kont i stałe hasła, a
dwa dokumenty w `docs/` zawierają dane logowania kont. Stan obecny opisują: karta
`docs/00-analiza/funkcje/F-03.md`, eskalacja `docs/07-realizacja/escalations/E-001.md` i raport
`docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (B-605, B-208–B-212 i B-214, zlecenie N1).
Poprzedni cykl: `docs/cykle/M1/` (M1 nie zmieniał aplikacji, tylko testował; ADR-003).

Rezultat: kod w repo nie ma już furtki do zmiany haseł bez logowania ani funkcji testowych z danymi
kont; testy, które w M1 dokumentowały te luki jako oczekiwane porażki, są zwykłymi zielonymi testami
i pilnują, żeby luka nie wróciła. Panel admina (zakładka „Użytkownicy”) działa jak dziś.

Ustalenia wejściowe (`docs/decyzje.md`, 2026-12-05, właściciel): stara baza w chmurze i hasła bez
zmian, repo publiczne, bez publikacji w Lovable; nowa baza produkcyjna to osobne zlecenie.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Administrator, Prezes | Zarządza kontami w „Użytkownicy” (lista, dodanie, usunięcie, reset hasła, rola) | Wszystkie akcje usługi kont (dziś role `admin` i `ceo`) |
| Pozostałe role (magazyn, produkcja, logistyka, kierowca, punkt, klient B2B), konto bez roli | Brak dostępu do zarządzania kontami | Każda akcja usługi kont odrzucona |
| Osoba niezalogowana (adres usługi i publiczny klucz są w kodzie strony) | Brak | Każda akcja usługi kont odrzucona; funkcje `qa-*` nie istnieją |

## Zakres

W zakresie:

- usunięcie akcji `bootstrap_users` z `supabase/functions/admin-users/index.ts` (W-01);
- testy uprawnień wszystkich pozostałych akcji `admin-users` (W-01);
- usunięcie katalogów `supabase/functions/qa-create-driver`, `qa-cleanup-users`, `qa-reset-passwords`
  i danych logowania kont z dokumentacji repo (W-02);
- przepisanie testów B-208–B-212 i B-214 (i B-605, który pokrywają) z oczekiwanej porażki na zwykłe testy,
  usunięcie fikstury czytającej dane z kodu `qa-*` (W-03).

Poza zakresem:

- zmiany w starej bazie Supabase w chmurze: usunięcie wdrożonych tam funkcji `qa-*` i starej wersji
  `admin-users`, zmiana haseł kont (decyzja właściciela 2026-12-05);
- przepisywanie historii git (hasła i adresy zostają w historii publicznego repo; decyzja właściciela,
  B-212 w raporcie M1);
- publikacja w Lovable i wdrożenie funkcji do chmury;
- nowa baza produkcyjna bez funkcji `qa-*` i bez 8 kont technicznych z migracji 20260423124558
  (osobne, późniejsze zlecenie);
- inne błędy z raportu M1 (N2–N11), w tym `update-b2b-order` i RPC (N4);
- zmiana zestawu ról z dostępem do usługi kont i macierz uprawnień ustawiana przez admina (wpis
  „do rozważenia” w `decyzje.md`, 2026-12-04).

## Wymagania

### W-01: Usługa kont bez furtki „bootstrap” (musi)

Jako administrator chcę, żeby usługa kont wykonywała każdą akcję wyłącznie dla zalogowanego
administratora, aby nikt bez logowania nie mógł zmienić hasła ani roli żadnego konta.

- Given konto fikstury z hasłem startowym, when ktokolwiek (bez nagłówka, kluczem anon, sesją roli
  bez uprawnień, sesją admina) wysyła akcję `bootstrap_users`, then żądanie jest odrzucone, hasło,
  role i profil konta są bez zmian i nie powstaje nowe konto.
- Given akcje `list_users`, `create_user`, `delete_user`, `reset_password`, `update_role`, when
  wywołuje je osoba niezalogowana albo rola bez uprawnień, then są odrzucone bez skutku, a sesją admina
  działają jak dziś.

### W-02: Repo bez funkcji testowych i danych logowania kont (musi)

Jako właściciel chcę, żeby w publicznym repo nie było funkcji testowych `qa-*` ani danych logowania
kont, aby z bieżącego kodu nie dało się ich wdrożyć ani odczytać.

- Given gałąź po zmianie, when sprawdzamy `supabase/functions/`, then są tam tylko `admin-users` i
  `update-b2b-order`.
- Given dokumentacja w `docs/`, when szukamy danych logowania kont, then żaden plik nie zawiera hasła
  konta ani adresu e-mail konta z funkcji `qa-*`.

### W-03: Testy B-208–B-212 i B-214 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk z E-001 były zwykłymi zielonymi testami, aby powrót luki
czerwienił CI.

- Given `tests/integracja/`, when szukamy oznaczeń oczekiwanej porażki z B-605, B-208, B-209, B-210,
  B-211, B-212, B-214, then nie ma żadnego `test.fails` z tymi numerami, a testy z nazwą B-NN istnieją
  jako zwykłe testy i są zielone w jobie CI `integracja`.
- Given testy „skutek B-208…B-211”, które dokumentowały skutki luk, when zmiana jest gotowa, then są
  usunięte albo zastąpione asercją braku skutku (W-01/K1, „Do potwierdzenia” nr 4).
- Given fikstura `tests/integracja/fikstury/konta-qa.ts`, when zmiana jest gotowa, then żaden plik
  testów nie czyta kodu funkcji `qa-*` ani nie zawiera adresów i haseł z tych funkcji; wspólne
  pomocnicze (zakładanie i usuwanie kont fikstury, hasło startowe, liczba ról) zostają dla testów
  `b2b-wspolbieznosc`, `rejestracja` i `anon`.
- Given B-212, when zmiana jest gotowa, then test B-212 sprawdza brak katalogów `qa-*` w
  `supabase/functions/` i brak usuniętych dokumentów z danymi logowania („Do potwierdzenia” nr 5), bez zapisywania w
  repo wartości haseł, adresów ani ich skrótów.
- Given pełny przebieg CI na PR, when jobs `lint`, `typecheck`, `test`, `integracja`, `e2e`,
  `gitleaks` kończą się, then wszystkie są zielone (w tym e2e F-03 panelu „Użytkownicy”).

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-01 | `funkcje/W-01.md` | pelna (uprawnienia) | brak designu; zakładka „Użytkownicy” bez zmian (F-03) |
| W-02 | `funkcje/W-02.md` | skrocona | nie dotyczy: brak ekranu |
| W-03 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana tylko w edge functions, testach i
dokumentacji.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest integracyjny przeciw `supabase functions serve` na lokalnym Supabase (job CI `integracja`); regresja e2e F-03 (Playwright, job `e2e`) |
| Dodatkowe punkty DoD | Brak `test.fails` z B-605, B-208–B-212 i B-214; gitleaks zielony; brak danych logowania w `docs/` |
| Ograniczenia runnera | Testy integracyjne i e2e tylko w CI (sandbox); lokalnie lint, typy, testy jednostkowe |
| Kroki ręczne właściciela | Checkpoint specyfikacji i odbiór; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md` (React + Vite, Supabase, edge functions w Deno, Vitest) | Zmiana usuwa kod i przepisuje testy; nie potrzebuje nowych narzędzi |
| Alternatywa | Przeniesienie zarządzania kontami z edge function do RPC w Postgresie | Odrzucona dla N1: większa zmiana i migracja, a zlecenie dotyczy tylko usunięcia furtki |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Zmiana nie
jest wdrażana do chmury w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia ekranów. Zakładka „Użytkownicy” działa jak w F-03; właściciel nic nie
dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Checkpoint specyfikacji (lista „Do potwierdzenia” niżej) i odbiór zlecenia.
- Nic w panelu Supabase ani w Lovable (decyzja 2026-12-05). Funkcje `qa-*` i stara wersja
  `admin-users` zostają wdrożone w starej bazie w chmurze do czasu nowej bazy produkcyjnej (ryzyko
  przyjęte przez właściciela).

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: koniec zasady M1 „bez napraw” dla zakresu N1 i zmiana pkt 6 ADR-003 (fikstury `qa-*`). Wiadomo: `admin-users` sprawdza sesję i rolę `admin`/`ceo` dla wszystkich akcji poza `bootstrap_users`; testy z M1 pokrywają tylko `list_users`. Plan rozstrzyga: zakres testów uprawnień pozostałych akcji (pozytywne i negatywne) i oczekiwane odpowiedzi po usunięciu funkcji `qa-*` |
| Płatności | nie | — |
| Dane osobowe | tak | Minimum M. ADR w 04-plan: usunięcie danych kont z bieżącego kodu i dokumentacji bez przepisywania historii git. Wiadomo: adresy e-mail (w tym prywatny) i hasła są w kodzie `qa-*` i w dwóch dokumentach `docs/`; historia zostaje (decyzja właściciela). Plan rozstrzyga: jak test B-212 sprawdza brak danych bez ich zapisywania („Do potwierdzenia” nr 5) |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | nie | Bez migracji; stara baza w chmurze bez zmian |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; sekrety tylko lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (poza zakresem): funkcje bez autoryzacji nadal działają w starej
bazie w chmurze, a hasła i adresy zostają w historii publicznego repo.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (W-01–W-03 zmieniają te same pliki testów i fikstury; podział zwiększyłby konflikty) |
| Czas kalendarzowy | 1 dzień roboczy z review i CI |
| Czas właściciela | ok. 30 min (checkpoint specyfikacji, planu i odbiór) |

## Tryb procesu

Tryb M (zlecono 2026-12-05T08:02Z): zmiana dotyczy uprawnień i danych osobowych (obszary ryzyka na
„tak”), a proces wymaga dla nich trybu M bez podziału na S.

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-01 (Z1) | Kto poza Administratorem ma dostęp do zarządzania kontami? Zlecenie mówi „tylko admin”, a dziś usługa wpuszcza też Prezesa | Bez zmian: Administrator i Prezes; zmiana ról to osobne zlecenie | luka, pytanie do checkpointu |
| 2 | W-01 (Z2) | Co dostaje administrator, który wyśle starą akcję „bootstrap”? | Odmowę jak przy każdej nieznanej akcji („Nieznana akcja”), bez zmian kont | luka, pytanie do checkpointu |
| 3 | W-02 (Z1) | Co z dokumentami z danymi logowania kont (lista kont testowych z hasłem, plan testów punktu sprzedaży z loginem i hasłem)? | Listę kont usuwamy w całości; z planu testów punktu usuwamy tylko dane logowania i wpisujemy „konto kierownika punktu z lokalnych danych testowych” | luka, pytanie do checkpointu |
| 4 | W-03 (specyfikacja) | Jak mają wyglądać testy B-209–B-211, skoro funkcji testowych już nie będzie? | Wywołanie usuniętej funkcji (bez logowania i jako admin) kończy się odpowiedzią „nie znaleziono” i nie zmienia żadnego konta; testy „skutek B-NN” są usuwane | luka, pytanie do checkpointu |
| 5 | W-03 (specyfikacja) | Jak test B-212 ma sprawdzać brak haseł i adresów, nie zapisując ich w repo? | Test sprawdza brak katalogów funkcji testowych i brak usuniętych dokumentów; wycieki pilnuje skan sekretów w CI; żadnych wartości ani skrótów haseł w repo | luka, pytanie do checkpointu |
| 6 | W-01 (Z3) | Karta stanu obecnego F-03 opisuje furtkę jako znany problem | Zadanie N1 aktualizuje „Znane problemy” i „Było → ma być” w F-03 | luka bez pytania (zdecyduj sam) |
| 7 | W-03 (specyfikacja) | Wspólne pomocnicze z fikstury `qa-*` używane przez inne testy | Przenieść do neutralnej fikstury kont (bez danych z kodu `qa-*`) | luka bez pytania (zdecyduj sam) |
