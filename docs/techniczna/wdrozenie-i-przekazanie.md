# Wdrożenie i przekazanie do eksploatacji

[Spis treści](README.md)

## Środowiska

| Środowisko | Stan |
|---|---|
| Lokalne | Supabase w Dockerze, dane syntetyczne ([Uruchomienie](uruchomienie.md)) |
| CI | Lokalny Supabase w runnerze GitHuba ([Testy i CI](testy-i-ci.md)) |
| Staging | Nie istnieje; właściciel planuje go razem z produkcją |
| Produkcja obecna | Aplikacja publikowana z Lovable, stara baza (Lovable Cloud) |
| Produkcja docelowa | Ta sama aplikacja w Lovable, baza w nowym projekcie Supabase na koncie właściciela |

Lovable sam podaje aplikacji zmienne `VITE_SUPABASE_*` bazy Lovable Cloud, a sekrety ustawione w Lovable nie
trafiają do frontendu. Dlatego adres i klucz publiczny bazy docelowej są w kodzie, w
`src/integrations/supabase/bazaProdukcyjna.ts`, a `client.ts` wybiera bazę przy starcie aplikacji:

| Klucz w module | Host | Baza |
|---|---|---|
| Pusty (stan początkowy) | Dowolny | Z `VITE_SUPABASE_*` |
| Wpisany | `lovable.app`, `lovableproject.com` i ich subdomeny, domeny z `DOMENY_WLASNE` | Docelowa, z modułu |
| Wpisany | Każdy inny, np. `localhost`, `127.0.0.1`, CI | Z `VITE_SUPABASE_*` |

Podgląd Lovable też działa na domenie Lovable, więc po wpisaniu klucza łączy się z bazą docelową jeszcze
przed publikacją. Zapisy zrobione w podglądzie trafiają wtedy do tej bazy. Lovable Cloud zostaje podpięte
do projektu i nieużywane.

`client.ts` to plik generowany przez Lovable. Gdy Lovable wygeneruje go od nowa i zgubi wybór bazy, test
`bazaProdukcyjna.test.ts` jest czerwony: przed publikacją trzeba przywrócić wywołanie `wybierzBaze`.

**Stara baza w chmurze nie ma migracji z tego repo od początku prac (M1).** Poprawki uprawnień,
matryca widoków, zmiany na żywo i współrzędne działają w pełni dopiero na nowej bazie. Z tego powodu
aplikacja ma [zapis zapasowy](architektura.md).

Wyjątek od N16: „Załaduj” zamówienia hurtowego i potwierdzenie dostawy przez odbiorcę nie mają zapisu
zapasowego. Aplikacja z N16 opublikowana na starej bazie nie załaduje zamówienia hurtowego ani nie
potwierdzi dostawy. Publikacja tej wersji wymaga najpierw migracji w bazie docelowej
([wydanie N16](../cykle/M17-n16-dostawy-logistyka/wydanie/techniczna/wydanie-N16.md)).

Od N17 aplikacja nie zna roli `ceo` (Prezes). Opublikowana na bazie bez migracji N17 wpuściłaby konta
prezesa tylko na „Brak dostępnych widoków”, bo rejestr widoków nie daje tej roli żadnego panelu. Kolejność
przy produkcji: migracje N16, potem migracja N17 (zamiana `ceo` → `admin`), dopiero potem publikacja
aplikacji ([wydanie N17](../cykle/M18-n17-poprawki-przed-produkcja/wydanie/techniczna/wydanie-N17.md#migracje-i-kolejność-przy-produkcji)).

Od N18 aplikacja po logowaniu pyta bazę o stan hasła i zmienia hasła przez funkcję `konto-haslo`, więc nie
zadziała na bazie bez migracji N18. Migracja z kolei nadaje wszystkim istniejącym kontom, także administratorom,
hasło tymczasowe, a starsza aplikacja nie ma ekranu „Ustaw własne hasło”. Dlatego migracja N18, trzy funkcje
brzegowe i publikacja aplikacji idą **w jednym kroku**, zanim pracownicy dostaną dostęp
([wydanie N18](../wydanie/techniczna/wydanie-N18.md#migracje-i-kolejność-przy-produkcji)).

## Kto co może

- Produkcję wdraża wyłącznie właściciel, ze swojego urządzenia.
- Publikację w Lovable wykonuje wyłącznie właściciel. Synchronizacja Lovable z GitHubem zostaje
  włączona, a zmiany kodu idą przez PR w repo.
- Migracji proponowanych przez Lovable nie zatwierdza się bez decyzji właściciela.
- W repo, na serwerze i w GitHub Secrets nie ma poświadczeń produkcyjnych.

## Pierwsze uruchomienie nowej bazy

Plan do osobnego zlecenia. Kolejność ma znaczenie.

1. **Projekt**: nowy projekt Supabase w regionie UE. Klucze i hasło bazy trzyma właściciel.
2. **Migracje**: wszystkie pliki z `supabase/migrations/`, po kolei, na pustej bazie. `seed.sql` tylko
   lokalnie, nigdy w chmurze.
3. **Konta techniczne**: na pustej bazie migracja `20260423124558` zakłada 8 kont bez haseł, a
   `20260423124559` nadaje im role. Trzeba je usunąć, zanim ktokolwiek zacznie korzystać z systemu.
4. **Dane**: przenoszone po migracjach, nie przed nimi. Dwie migracje historyczne
   (`20260414222807`, `20260429081307`) kasują dane operacyjne. Przeniesienie najpierw sprawdza się na
   kopii.
5. **Auth** (panel Supabase): adres aplikacji, rejestracja wyłączona, hasło co najmniej 8 znaków, wymagane
   litery i cyfry, bezpieczna zmiana hasła włączona. Przekierowania i wysyłka e-maili nie są potrzebne: od N18
   aplikacja nie wysyła wiadomości.
6. **Pierwszy administrator**: wyzwalacz N18 odrzuca konto bez zgody, także zakładane w panelu Supabase. W SQL
   Editor wykonaj `select public.konto_zgoda_zalozenia('ADRES');` i w ciągu 5 minut załóż w panelu konto na ten
   adres, z potwierdzonym e-mailem. Potem dodaj wiersz `admin` w `user_roles`. Hasło z panelu jest tymczasowe:
   administrator ustawi własne przy pierwszym logowaniu. Tej drogi nie sprawdzano w chmurze. Kolejne konta
   zakłada się już w aplikacji, bo `admin-users` wymaga roli `admin`. Administratorów może być kilku; roli Prezes
   (`ceo`) od N17 nie da się nadać.
7. **Edge functions**: tylko `admin-users`, `konto-haslo` i `update-b2b-order`.
8. **Aplikacja**: przełączenie przez `src/integrations/supabase/bazaProdukcyjna.ts`, bez zmiennych w Lovable.
   1. Sprawdź, że `URL_BAZY` to adres nowego projektu. Aplikacja na własnej domenie wymaga też wpisania jej do
      `DOMENY_WLASNE` (dokładna nazwa hosta).
   2. Wpisz klucz publiczny (publishable albo `anon`) do `KLUCZ_PUBLICZNY` i wprowadź zmianę na `main`. Klucz
      `service_role` i hasło bazy nigdy nie trafiają do repo.
   3. Otwórz podgląd w Lovable i zaloguj się kontem z nowej bazy. W narzędziach przeglądarki (zakładka
      „Sieć”) zapytania mają iść na adres z `URL_BAZY`.
   4. Właściciel publikuje aplikację w Lovable. Powtórz tę samą kontrolę na opublikowanym adresie.
9. **Kontrola**: lista niżej.

## Skrypt wdrożenia

`scripts/deploy-prod.sh` jest przygotowany na docelowy hosting (Vercel) i nie był jeszcze użyty w tym
projekcie. Na serwerze agentów sam odmawia działania.

```sh
scripts/deploy-prod.sh vX.Y.Z [--dry-run] [--target prod|staging] [--tylko-aplikacja]
```

| Krok | Działanie |
|---|---|
| 1 | Sprawdza, że tag jest na `main`, a CI tego commita jest zielone |
| 2 | Znajduje gotowe wdrożenie preview i bieżącą wersję |
| 3 | Pokazuje migracje do wykonania i czeka na wpisanie tagu |
| 4 | Robi kopię bazy, potem wykonuje migracje |
| 5 | Promuje aplikację |
| 6 | Sprawdza odpowiedź strony, a przy błędzie cofa aplikację; baza zostaje |

Potrzebne zmienne i narzędzia opisuje nagłówek skryptu. Wartości podaje właściciel w swoim terminalu.
Pierwsze użycie: z `--dry-run`, potem na stagingu.

**Przed wdrożeniem uruchom workflow „CI” ręcznie na wdrażanym commicie.** Skrypt sprawdza tylko, czy
ostatni przebieg jest zielony, a po scaleniu na `main` pełne testy są pomijane
([Testy i CI](testy-i-ci.md)).

Skrypt nie wdraża edge functions. Gdy wydanie je zmienia, właściciel robi to osobno.

## Cofnięcie

| Co | Jak |
|---|---|
| Aplikacja | Poprzednia wersja na hostingu; migracje są zgodne wstecz, więc działa na nowej bazie |
| Połączenie z bazą docelową | Pusty `KLUCZ_PUBLICZNY` w `bazaProdukcyjna.ts` na `main` i ponowna publikacja w Lovable; aplikacja wraca do `VITE_SUPABASE_*`, czyli Lovable Cloud |
| Migracja | Nowa migracja odwracająca, plan w [Migracjach](migracje.md) |
| Dane | Kopia sprzed wdrożenia; zapisy zrobione po niej przepadają |
| Edge function | Ponowne wdrożenie z poprzedniego tagu |

Powrót do Lovable Cloud nie przenosi danych: zapisy zrobione w bazie docelowej zostają w niej. Użytkownicy
logują się ponownie, kontami ze starej bazy. Aplikacja od N18 nie działa na bazie bez migracji N18
([Środowiska](#środowiska)), więc gdy stara baza ich nie ma, razem z pustym kluczem trzeba opublikować
wersję aplikacji sprzed N16.

## Lista kontrolna przed oddaniem użytkownikom

- [ ] Wszystkie migracje z repo są na docelowej bazie
- [ ] Kopie zapasowe są włączone, a odtworzenie sprawdzone
- [ ] Konta techniczne i testowe są usunięte
- [ ] Na projekcie są tylko trzy edge functions, bez `qa-*`
- [ ] W panelu Supabase rejestracja jest wyłączona, a zasada hasła ustawiona
- [ ] Konto z hasłem tymczasowym widzi tylko „Ustaw własne hasło”, a po ustawieniu swój panel
- [ ] Są co najmniej dwa konta administratora, bo zapomniane hasło administratora resetuje drugi
- [ ] Każda rola loguje się i widzi swój panel, a konto bez roli stronę oczekiwania
- [ ] Przeszedł pełny łańcuch: partia, zamówienie, załadunek, dostawa, odbiór
- [ ] Zmiana w jednym panelu pojawia się w drugim bez odświeżania
- [ ] Limit połączeń Realtime wystarcza na liczbę użytkowników
- [ ] Ruch na mapach mieści się w zasadach OpenStreetMap albo wybrano płatnego dostawcę
- [ ] Punkty i klienci mają przypisane osoby i pinezki, a kierowcy auta
- [ ] Matryca uprawnień jest ustawiona i sprawdzona przez właściciela
- [ ] Doradcy bezpieczeństwa Supabase nie zgłaszają nowych problemów

## Utrzymanie

| Czynność | Gdzie |
|---|---|
| Konta, role, reset hasła | `/admin`, „Użytkownicy” |
| Widoczność ekranów | `/admin`, „Uprawnienia” |
| Archiwizacja starych rekordów | `/admin`, „Porządkowanie” |
| Błędy edge functions i bazy | Logi w panelu Supabase |
| Podatności zależności | Job `audit` w CI |
| Treść instrukcji | `docs/uzytkownik/`, przez PR i kolejne wdrożenie |

### Najczęstsze zgłoszenia

| Zgłoszenie | Sprawdź |
|---|---|
| „Widzę tylko stronę oczekiwania” | Konto nie ma roli |
| Nie pamięta hasła | Administrator: „Użytkownicy” → „Resetuj” |
| Dane nagle zniknęły z otwartego panelu | Hasło zresetowano albo zmieniono na innym urządzeniu; odśwież stronę i zaloguj się ponownie |
| „Za dużo prób” przy ustawianiu hasła | Limit logowań Supabase Auth, np. gdy wiele osób robi to naraz; odczekaj kilka minut |
| „Brak dostępnych widoków” | Matryca wyłącza wszystkie widoki roli |
| Punkt albo kierowca ma puste ekrany | Brak przypisania do lokalizacji |
| „Niewystarczający stan magazynowy” | Próba wydania ponad stan partii; historia w dzienniku ruchów |
| Dane odświeżają się co pół minuty | Kanał Realtime jest rozłączony ([Zmiany na żywo](zmiany-na-zywo.md)) |
| Nie działa wyszukiwanie adresu | Niedostępny Nominatim; miejsce można wskazać ręcznie |

## Prace po przejściu na nową bazę

1. Usunąć zapis zapasowy (`PGRST202`) z hooków i z `update-b2b-order`.
2. Uzupełnić pinezki punktów i klientów.
3. Wykonać etap porządkowania schematu (contract), gdy nic nie czyta starych obiektów; z N17: wartość
   `ceo` w `app_role`, nazwa `is_admin_or_ceo` i pary `ceo` w `uprawnienia_widokow` (decyzja właściciela,
   ADR-041).
4. Wyłączyć starą bazę po decyzji właściciela.

## Co przejmuje osoba utrzymująca

- Repozytorium z historią, dokumentacją i CI.
- Tę dokumentację i [instrukcje użytkownika](../uzytkownik/README.md).
- [Decyzje architektoniczne](../04-plan/adr/ADR-001-menedzer-pakietow.md) (`docs/04-plan/adr/`, 43
  pliki) i [rejestr decyzji](../decyzje.md).
- [Listę drobnych prac](../backlog-drobne.md).
- Dostępy do Supabase, hostingu, domeny i Lovable: wyłącznie od właściciela, poza repo.
