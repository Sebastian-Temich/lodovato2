# Specyfikacja: N15 Dokumentacja

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-16T21:43Z.

## Cel i kontekst

Aplikacja przeszła zlecenia N1–N14 (stan obecny: specyfikacje i karty w `docs/cykle/*/00-intake/`,
ostatni cykl `docs/cykle/M15-n14-mapa/`). Przed testem lokalnym właściciela i przed produkcją potrzebna
jest pełna dokumentacja w trzech postaciach:

1. techniczna, dla programisty i wdrożenia produkcji;
2. użytkowa, ze wszystkimi funkcjami, przejściami między ekranami i obsługą platformy, ze zrzutami
   ekranu;
3. „Instrukcja” w menu aplikacji, dla roli zalogowanego użytkownika.

Sytuacja wyjściowa: krótkie instrukcje ról w `docs/uzytkownik/` (8 plików i `README.md`, bez zrzutów),
dokumenty techniczne rozproszone w wydaniach N1–N14 (`docs/cykle/*/wydanie/techniczna/`), `README.md`,
`docs/db.md`. Rezultat: jedno miejsce startowe dla każdego czytelnika i instrukcja dostępna w aplikacji,
bez rozjazdu z dokumentem (jedno źródło treści, odpowiedź na pytanie 1).

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Administrator | Instrukcja całego panelu; sprawdzenie, co widzi każda rola | Instrukcja swojej roli i przełączanie na każdą rolę |
| Prezes (CEO) | Jak administrator, w zakresie swoich widoków | Instrukcja swojej roli i przełączanie na każdą rolę |
| Produkcja, magazyn, logistyka, kierowca, punkt sprzedaży (lider), klient B2B | Instrukcja obsługi swoich ekranów | Tylko instrukcja swojej roli |
| Programista, wdrożenie | Architektura, baza, uruchomienie, testy, migracje, wdrożenie | Repo (dokumentacja techniczna) |
| Właściciel, klient | Opis wszystkich funkcji ze zrzutami do odbioru i szkolenia | Repo (dokumentacja użytkowa) |

## Zakres

W zakresie:

- W-82: pozycja „Instrukcja” jako ostatnia w menu każdej roli, z instrukcją dla roli zalogowanej;
- W-83: dokumentacja użytkowa dla 8 ról, ze zrzutami robionymi automatycznie w CI;
- W-84: zbiorczy dokument techniczny stanu po N1–N14.

Poza zakresem:

- PDF, strona www z dokumentacją i wyszukiwarka w dokumentacji;
- tłumaczenia na inne języki, filmy instruktażowe;
- zmiany funkcji aplikacji poza pozycją „Instrukcja” (błędy znalezione przy zrzutach trafiają do
  backlogu albo osobnego zlecenia);
- odłożone do akceptacji klienta (decyzja właściciela 2026-12-14): kilku pracowników punktu poza
  liderem, dodawanie widoków do ról;
- produkcja, staging, publikacja w Lovable.

## Wymagania

### W-82: Instrukcja w menu (musi)

Jako użytkownik dowolnej roli chcę mieć w menu pozycję „Instrukcja”, aby w aplikacji przeczytać, jak
obsługiwać swoje ekrany.

- Given zalogowany użytkownik dowolnej z 8 ról, when otwiera menu, then ostatnią pozycją jest
  „Instrukcja”.
- Given kierowca otwiera „Instrukcję”, when strona się wczytuje, then widzi instrukcję kierowcy ze
  zrzutami i nie ma przełącznika innych ról.
- Given administrator albo prezes w „Instrukcji”, when wybiera inną rolę, then widzi instrukcję tej
  roli.
- Given administrator na ekranie „Uprawnienia”, when przegląda matrycę, then pozycji „Instrukcja” nie
  ma i nie da się jej wyłączyć.

### W-83: Dokumentacja użytkowa ze zrzutami (musi) (bez karty: dokument, treść wspólna z W-82)

Jako właściciel chcę dokumentację użytkową wszystkich funkcji, przejść i obsługi platformy ze
zrzutami, aby odebrać aplikację i szkolić pracowników.

- Given dokumentacja użytkowa, when właściciel otwiera rozdział roli, then każdy widok tej roli z
  listy widoków aplikacji ma opis, przejścia do innych widoków i co najmniej jeden zrzut.
- Given zmiana ekranu aplikacji, when uruchomione jest polecenie zrzutów w CI, then zrzuty powstają
  od nowa z danych syntetycznych, bez ręcznej pracy.
- Given dowolny zrzut, when właściciel go ogląda, then nie zawiera prawdziwych danych osobowych ani
  haseł (tylko dane z `supabase/seed.sql` i testów).
- Given kierowca, punkt sprzedaży i klient B2B, when dokumentacja pokazuje ich ekrany, then zrzuty są
  w widoku telefonu (dla punktu sprzedaży i klienta B2B także tabletu, gdzie menu jest paskiem z boku);
  pozostałe role w widoku komputera.

### W-84: Dokumentacja techniczna (musi) (bez karty: dokument techniczny)

Jako programista albo osoba wdrażająca chcę jeden dokument techniczny stanu aplikacji, aby uruchomić,
rozwijać i wdrożyć ją bez szukania w dokumentach wydań.

- Given dokument techniczny, when programista go czyta, then znajduje: architekturę, bazę i RLS, role i
  matrycę widoków, funkcje brzegowe (edge functions), zmiany na żywo, mapy, uruchomienie lokalne,
  testy i CI, listę migracji z planem cofnięcia, wdrożenie i przekazanie do eksploatacji.
- Given polecenia z rozdziału „Uruchomienie”, when wykonane na czystym klonie, then aplikacja startuje
  na lokalnym Supabase (sprawdzone w CI tymi samymi komendami).
- Given dokumenty wydań N1–N14, when dokument techniczny je przywołuje, then zostają bez zmian jako
  historia, z odnośnikami.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-82 | `funkcje/W-82.md` | pelna (uprawnienia, wiele ról) | Menu boczne i układ dotykowy designu v2 (`docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`, ShellV2); strona instrukcji: brak w designie, Z1 |
| W-83 | bez karty: dokument | | |
| W-84 | bez karty: dokument | | |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. N15 nie potrzebuje nowych kont,
kluczy ani materiałów (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Web (przejęta SPA z Lovable, backend Supabase), bez zmian.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest (widok instrukcji, reguła przełącznika ról), Playwright 1.61.1 chromium + webkit (wejście z menu każdej roli), Playwright w CI do zrzutów |
| Dodatkowe punkty DoD | Zrzuty bez danych osobowych; ta sama treść w dokumencie i w aplikacji |
| Ograniczenia runnera | Przeglądarki nie startują w sandboxie: zrzuty i E2E tylko w CI, zrzuty wracają jako artefakt i commit w PR |
| Kroki ręczne właściciela | Brak; odbiór dokumentacji |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt bez zmian: treść w Markdown w repo, wyświetlana w aplikacji prostym wbudowanym rendererem (nagłówki, listy, obrazy, spis treści), zrzuty Playwrightem w CI | Bez nowych zależności (odpowiedź na pytanie 4), jedna treść dla dokumentu i aplikacji |
| Alternatywa | Biblioteka Markdown (np. react-markdown) | Pełniejsze formatowanie, ale nowa zależność wymaga ADR; odrzucona odpowiedzią na pytanie 4 |

## Hosting

Bez zmian (`docs/konfiguracja.md`, pole `hosting`). Dokumentacja jest w repo i w aplikacji.

## Design

Pozycja menu korzysta z istniejącego designu v2 (N12): menu boczne z grupami (`ShellV2.jsx`,
`src/components/uklad/MenuBoczne.tsx`) i układ dotykowy z paskiem i „Więcej”
(`src/components/uklad/UkladDotykowy.tsx`). Strony instrukcji nie ma w designie: założenie Z1 w karcie
W-82 (styl kart i nagłówków v2). Właściciel niczego nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Akceptacja specyfikacji i planu, odbiór dokumentacji (przeczytanie rozdziałów ról i zrzutów).
- Brak kont, kluczy, publikacji.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | do ustalenia | ADR w 04-plan: „Instrukcja” poza matrycą widoków (ADR-031). Wiadomo: pozycja zawsze widoczna dla każdej roli, bez migracji, bez wiersza na ekranie „Uprawnienia” (odpowiedź 2); przełącznik ról tylko dla administratora i prezesa (odpowiedź 3). Plan rozstrzyga: miejsce w rejestrze `src/lib/widoki.ts` (wyjątek od matrycy), trasa i test negatywny (rola bez przełącznika) |
| Płatności | nie | — |
| Dane osobowe | nie | Zrzuty tylko z danych syntetycznych (`supabase/seed.sql`, dane testów); review sprawdza zrzuty i treść pod kątem loginów, haseł, PIN-ów i e-maili |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | nie | Bez migracji (odpowiedź 2) |
| Upload plików, integracje zewnętrzne | nie | Mapy na zrzutach z atrapą OSM jak w testach N14 |
| Płatne usługi, sekrety, nowe konta | nie | — |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | ok. 5: moduł „Instrukcja” (W-82), automat zrzutów w CI, dokumentacja użytkowa ról (W-83), dokumentacja techniczna (W-84), dokumentacja wydania |
| Czas kalendarzowy | 1–2 dni |
| Czas właściciela | ok. 1 h (akceptacje, odbiór) |

## Tryb procesu

Tryb M: nowa pozycja menu dla wszystkich ról zmienia wspólny rejestr widoków i zasadę matrycy
uprawnień, dochodzi automat zrzutów w CI, a zadań jest więcej niż 3. Zlecono 2026-12-16T21:43Z (UTC).

## Do potwierdzenia

Odpowiedzi właściciela na pytania 1–7 (2026-12-16) są w karcie W-82 i w specyfikacji jako ustalenia.
Założenia bez pytania:

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| Z1 | W-82 | Wygląd strony instrukcji (brak w designie) | Styl kart i nagłówków designu v2: spis treści rozdziałów na górze, potem sekcje z tekstem i zrzutami; na telefonie jedna kolumna | luka bez pytania |
| Z2 | W-82 | Domyślna rola w przełączniku administratora i prezesa | Na wejściu instrukcja własnej roli; wybór innej roli tylko na czas wizyty, bez zapisu | luka bez pytania |
| Z3 | W-82 | Tekst przełącznika i nagłówka | Nagłówek „Instrukcja: NAZWA ROLI”, przełącznik „Pokaż instrukcję roli” | luka bez pytania |
| Z4 | W-83 | Miejsce dokumentacji użytkowej | Rozbudowa `docs/uzytkownik/` (plik na rolę i spis w `README.md`), zrzuty w `docs/uzytkownik/zrzuty/` | luka bez pytania |
| Z5 | W-84 | Miejsce dokumentu technicznego | `docs/techniczna/README.md` ze spisem i rozdziałami w osobnych plikach tego katalogu | luka bez pytania |
