# Role i matryca widoków

[Spis treści](README.md)

## Role

Osoba ma jedną rolę w `user_roles`. Przypisuje ją zarząd w widoku „Użytkownicy”. Nowe konto nie ma roli
i widzi stronę oczekiwania.

| Rola w bazie | Nazwa w aplikacji | Własny panel | Plik instrukcji |
|---|---|---|---|
| `admin` | Administrator | `/admin` i wszystkie inne | `administrator.md` |
| `ceo` | Prezes | `/admin` i wszystkie inne | `prezes.md` |
| `production_manager` | Produkcja | `/production` | `produkcja.md` |
| `warehouse` | Magazyn | `/warehouse` | `magazyn.md` |
| `logistics` | Logistyka | `/logistics` | `logistyka.md` |
| `driver` | Kierowca | `/logistics` | `kierowca.md` |
| `pos_leader` | Punkt sprzedaży | `/pos` | `punkt-sprzedazy.md` |
| `b2b_client` | Klient B2B | `/b2b` | `klient-b2b.md` |

Niektóre role potrzebują też przypisania do lokalizacji (`pos_locations.leader_id`): kierownik do
punktu, klient do swojego miejsca dostaw, kierowca i logistyk do auta. Bez niego część ekranów jest
pusta.

### Kierowca z uprawnieniami logistyka (N16)

Rola `driver` zostaje osobną rolą, ale w bazie ma te same uprawnienia co `logistics`: polityki, straże i
RPC panelu logistyki pytają `private.ma_uprawnienia_logistyki(uid)`. Kierowca widzi więc tablicę
„Kompletacja” ze wszystkimi czynnościami i „Trasy” wszystkich kierowców (filtr „Kierowca”). Widok „Auto”
dalej pokazuje tylko auto zalogowanej osoby. Ani logistyk, ani kierowca nie potwierdza dostawy: robi to
odbiorca ([Baza i RLS](baza-i-rls.md)). Powody:
[ADR-040](../04-plan/adr/ADR-040-kierowca-z-uprawnieniami-logistyka-n16.md).

## Rejestr widoków

`src/lib/widoki.ts` to jedyna lista widoków. Korzystają z niej menu, trasy i ekran „Uprawnienia”.
Klucz widoku ma postać `panel.zakladka`, np. `logistyka.trasy`.

| Panel | Widoki (zakładki) | Role |
|---|---|---|
| `admin` | `pulpit`, `zamowienia_b2b`, `zamowienia_pos`, `trasy`, `mroznia`, `stan_pos`, `stan_globalny`, `magazyn_suchy`, `produkty`, `lokalizacje`, `mapa_punktow`, `alokacje`, `dziennik`, `korekty`, `bezpieczenstwo`, `porzadkowanie`, `uzytkownicy`, `konfiguracja_pos` | `ceo` |
| `admin` | `uprawnienia` | Tylko `admin`, poza matrycą |
| `produkcja` | `zasilenie`, `mroznia`, `smaki`, `historia` | `production_manager`, `ceo` |
| `magazyn` | `stan`, `wydanie`, `zwroty`, `straty` | `warehouse`, `ceo` |
| `logistyka` | `pulpit`, `kompletacja`, `auto`, `trasy`, `zwroty`, `mroznia` | `logistics`, `driver`, `ceo` |
| `pos` | `start`, `stan`, `inwentaryzacja`, `dostawy`, `braki`, `magazyn_suchy`, `historia` | `pos_leader`, `ceo` |
| `b2b` | `start`, `katalog`, `zamowienia`, `dostawy` | `b2b_client`, `ceo` |
| Każdy | `instrukcja` | Każda rola panelu, poza matrycą |

`admin` widzi zawsze wszystko, więc nie ma go w matrycy. Matryca obejmuje 43 widoki i 74 pary widok i
rola. Migracja N16 (`20261218132957_n16_kierowca_logistyka.sql`) jednorazowo włączyła każdą parę widoku
panelu `logistyka` z rolą `driver` i zapisała to w `uprawnienia_widokow_historia` bez autora (`kto` =
NULL); liczba par się nie zmieniła.

## Matryca uprawnień

Administrator włącza i wyłącza widoki ról w `/admin`, widok „Uprawnienia”.

- **Dane**: tabela `uprawnienia_widokow` z kluczem (`widok`, `rola`) i polem `dozwolony`.
- **Zapis**: tylko przez RPC `zapisz_uprawnienia_widokow(zmiany, wersja)`. Dostęp ma wyłącznie `admin`,
  a każda zmiana trafia do `uprawnienia_widokow_historia`.
- **Równoległa edycja**: ekran wysyła wersję, którą odczytał. Gdy ktoś zapisał wcześniej, funkcja
  zwraca `KONFLIKT_WERSJI`. Pozostałe kody to `NOT_AUTHORIZED` i `NIEDOZWOLONE` (para spoza matrycy).
- **Odczyt**: rola widzi tylko swoje wiersze, `admin` całą tabelę.

Reguły po stronie aplikacji (`widokiRoli` w `src/types/auth.ts`):

1. Rola dostaje tylko widoki dozwolone w rejestrze. Matryca może je wyłączyć, nie może dodać nowych.
2. Widok bez wiersza w bazie jest włączony.
3. Gdy matrycy nie da się odczytać (stara baza, błąd), obowiązuje sam rejestr.
4. Adres wyłączonego widoku przekierowuje na pierwszy dostępny widok panelu, a wyłączonego panelu na
   ścieżkę startową roli.
5. Rola bez żadnego włączonego widoku trafia na `/brak-widokow`.

**Matryca steruje widocznością ekranów, nie dostępem do danych.** Wyłączenie widoku nie zmienia
polityk RLS. Jeśli rola ma stracić dostęp do danych, potrzebna jest migracja
([Baza i RLS](baza-i-rls.md)).

## „Instrukcja” poza matrycą

Każdy panel kończy się widokiem „Instrukcja” w grupie „Pomoc”. W rejestrze ma on flagę `pozaMatryca`,
co daje takie skutki:

- nie ma go na ekranie „Uprawnienia” ani w tabeli `uprawnienia_widokow`, więc nie da się go wyłączyć;
- rola widzi go w panelu, w którym ma co najmniej jeden widok z matrycy;
- nie liczy się przy ścieżce startowej ani przy wejściu do panelu, więc rola bez włączonych widoków
  dalej widzi „Brak dostępnych widoków”;
- `admin` i `ceo` mogą na stronie przełączyć się na instrukcję innej roli, pozostałe role widzą swoją.

Treść pochodzi z `docs/uzytkownik/<rola>.md`, wczytanego podczas budowania aplikacji. Dokument w repo i
strona w aplikacji mają więc zawsze ten sam tekst. Wyświetla go `src/lib/markdown.ts`, który nie
przepuszcza surowego HTML. Zmiana pliku jest widoczna dla użytkowników po kolejnym wdrożeniu.

Na telefonie dolny pasek mieści 5 pozycji. Przy większej liczbie ostatnią pozycją jest „Więcej”, a
„Instrukcja” jest w tym menu na końcu.

Powody: [ADR-037](../04-plan/adr/ADR-037-instrukcja-poza-matryca-widokow-n15.md) i
[ADR-038](../04-plan/adr/ADR-038-jedna-tresc-instrukcji-i-zrzuty-z-ci-n15.md).

## Nowy widok

1. Dodaj wpis w `src/lib/widoki.ts`: panel, zakładka, etykieta, ikona, grupa i role.
2. Wyświetl komponent w stronie panelu (`src/pages/`).
3. Dodaj migrację z wierszami `uprawnienia_widokow` dla każdej roli poza `admin`. Wzór:
   [n14_widok_mapa_punktow](../../supabase/migrations/20261215132354_n14_widok_mapa_punktow.sql).
   Zgodność rejestru z migracjami sprawdza `tests/jednostkowe/widoki-rejestr.test.ts`.
4. Dodaj rozdział w `docs/uzytkownik/<rola>.md` każdej roli tego panelu.
5. W testach e2e otwieraj widok przez `otworzWidok` z `e2e/wspolne/menu.ts`.

Powody: [ADR-031](../04-plan/adr/ADR-031-matryca-uprawnien-do-widokow.md).
