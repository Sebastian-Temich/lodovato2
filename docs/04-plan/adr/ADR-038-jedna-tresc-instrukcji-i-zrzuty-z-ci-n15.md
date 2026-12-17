# ADR-038: Jedna treść instrukcji w Markdown, wbudowany renderer i zrzuty ekranu z CI (N15)

Status: proponowana
Data: 2026-12-17

## Kontekst

- Specyfikacja N15 (rewizja `c6b234f`): W-82 (karta), W-83 i W-84 (bez karty); decyzje właściciela
  2026-12-16 (odpowiedzi 1, 4, 5, 6): jedna treść dla dokumentacji użytkowej i „Instrukcji”, bez nowej
  biblioteki do wyświetlania, zrzuty robione automatycznie w CI i widoczne także w aplikacji, jeden
  dokument techniczny. Założenia Z4, Z5: `docs/uzytkownik/` (plik na rolę) i `docs/techniczna/`.
- Obecne instrukcje ról: `docs/uzytkownik/{administrator,prezes,produkcja,magazyn,logistyka,kierowca,punkt-sprzedazy,klient-b2b}.md`
  i `README.md`, bez zrzutów. `package.json` nie ma biblioteki Markdown.
- Przeglądarki nie startują w sandboxie: zrzuty może zrobić tylko CI (Playwright 1.61.1, lokalny
  Supabase z `supabase/seed.sql`). Job `e2e` już wysyła zrzuty testu łańcucha jako artefakt
  (`lancuch-zrzuty`). Zasada repo publicznego: bez loginów, haseł, PIN-ów i e-maili kont z seeda
  w repo (także na obrazach).

## Decyzja

1. **Jedno źródło.** Treść instrukcji roli to plik `docs/uzytkownik/<rola>.md`. Aplikacja wczytuje go
   w buildzie przez `import.meta.glob("/docs/uzytkownik/*.md", { query: "?raw", import: "default" })`
   (mapa rola → plik w `src/components/instrukcja/tresc.ts`), a zrzuty przez
   `import.meta.glob("/docs/uzytkownik/zrzuty/**/*.png", { query: "?url", import: "default" })`
   (Vite kopiuje obrazy jako zasoby; ładowane przy wyświetleniu). Dokument w repo i strona w aplikacji
   pokazują ten sam tekst i te same obrazy.
2. **Format plików ról.** Nagłówek `# Instrukcja: NAZWA ROLI`, krótki wstęp, potem po jednym
   rozdziale na każdy widok **własnego panelu roli** z rejestru (`src/lib/widoki.ts`), w kolejności
   menu, z jawną kotwicą z klucza widoku: `## Etykieta menu {#panel-zakladka}` (np.
   `## Trasy {#logistyka-trasy}`). Etykiety i zakładki powtarzają się między panelami (np. „Trasy”,
   „Mroźnia”, „Pulpit”, „Zwroty” w panelu administratora i logistyki), dlatego kotwica pochodzi z
   klucza `panel.zakladka`, nie z etykiety; renderer usuwa `{#…}` z tekstu nagłówka i używa go jako
   `id`. Własny panel roli: administrator i prezes → `admin`; kierownik produkcji → `produkcja`;
   magazyn → `magazyn`; logistyka i kierowca → `logistyka` (kierowca tylko widoki swojej roli);
   kierownik punktu → `pos`; klient B2B → `b2b`. Administrator i prezes widzą też inne panele: ich
   pliki mają rozdział „Inne panele” z odnośnikami do plików ról tych paneli
   (`[Logistyka](logistyka.md)`), bez powtarzania treści. W rozdziale: do czego służy, jak wejść,
   czynności krok po kroku, przejścia do innych widoków (odnośniki `[Etykieta](#panel-zakladka)`) i
   co najmniej jeden zrzut `![opis ekranu](zrzuty/<panel>/<zakladka>.png)`. Dozwolona składnia: nagłówki `#`–`###`, akapity,
   listy `-` i `1.`, pogrubienie `**`, kod w linii, odnośniki, obrazy, tabele w prostym formacie.
3. **Wbudowany renderer bez zależności.** `src/lib/markdown.ts` zamienia ten podzbiór na drzewo
   elementów React (bez `dangerouslySetInnerHTML`, bez surowego HTML: znaczniki z pliku są tekstem),
   z kotwicami nagłówków do spisu treści (jawna kotwica `{#…}` z punktu 2; nagłówek bez niej dostaje
   kotwicę z tekstu). Odnośnik zewnętrzny dostaje `rel="noopener noreferrer"`,
   obraz `alt` z opisu i `loading="lazy"`. Nieznana składnia trafia jako zwykły tekst.
4. **Pokrycie sprawdzane testem.** `tests/jednostkowe/instrukcja-pokrycie.test.ts`: dla każdej roli
   każdy widok jej własnego panelu (punkt 2, poza `pozaMatryca` i `tylkoAdministrator`), do którego
   rola ma dostęp w rejestrze, ma w pliku roli rozdział `##` z kotwicą `{#panel-zakladka}` (klucz
   widoku, więc bez kolizji etykiet); pliki administratora i prezesa mają odnośnik do pliku roli
   każdego innego panelu; każdy obraz
   wskazany w plikach istnieje w `docs/uzytkownik/zrzuty/`; każdy odnośnik względny w
   `docs/uzytkownik/` i `docs/techniczna/` prowadzi do istniejącego pliku lub kotwicy.
5. **Zrzuty z CI.** Projekt Playwright `zrzuty` (`e2e/zrzuty/`, tylko chromium). Wykluczenie z
   `pnpm test:e2e` i joba `e2e`: `playwright.config.ts` dodaje projekt `zrzuty` do listy tylko przy
   zmiennej środowiskowej `ZRZUTY=1` (workflow zrzutów ją ustawia), a projekty `chromium` i `webkit`
   mają `testIgnore: "zrzuty/**"`. Projekt loguje się kontami testowymi każdej roli i robi zrzut
   każdego widoku: komputer 1280×800 dla administratora, prezesa, produkcji, magazynu i logistyki;
   telefon 390×844 dla kierowcy, punktu sprzedaży i klienta B2B oraz tablet 900×1200 dla punktu i
   klienta B2B. Uruchamia go osobny workflow `.github/workflows/zrzuty.yml` (na PR ze zmianą w
   `e2e/zrzuty/**` albo `docs/uzytkownik/**`, oraz ręcznie `workflow_dispatch` dla
   orkiestratora; profil workera nie ma `gh workflow`) na lokalnym Supabase z seedem i atrapą OSM, z
   artefaktem `zrzuty-dokumentacji` (ścieżki `docs/uzytkownik/zrzuty/<panel>/<zakladka>[-telefon|-tablet].png`,
   jednoznaczne, bo para `panel/zakladka` to klucz widoku). Jeden zrzut na widok panelu: konto roli
   własnego panelu (punkt 2; panel `admin` kontem administratora); kierowca i prezes korzystają ze
   zrzutów paneli `logistyka` (wariant `-telefon`) i `admin`.
   Worker pobiera artefakt (`gh run download`) i commituje PNG w PR. Odświeżenie po zmianach
   aplikacji: uruchomienie workflow i commit nowych plików.
6. **Bez danych osobowych na zrzutach.** Spec zrzutów zakrywa (`mask` w `page.screenshot`) elementy z
   adresem e-mail, loginem, telefonem i PIN-em (lista lokatorów w `e2e/zrzuty/maski.ts`, m.in. tabela
   użytkowników, profil, ekran bezpieczeństwa); dane na ekranach pochodzą tylko z seeda i testów.
   Stała data w przeglądarce (`page.clock`) daje powtarzalne zrzuty.
7. **Dokument techniczny.** `docs/techniczna/README.md` ze spisem i rozdziałami w osobnych plikach
   tego katalogu (architektura, baza i RLS, role i matryca, edge functions, zmiany na żywo, mapy,
   uruchomienie, testy i CI, migracje i cofnięcie, wdrożenie i przekazanie). Dokumenty wydań N1–N14
   (`docs/cykle/*/wydanie/`) zostają bez zmian, z odnośnikami.

## Rozważane opcje

- **Biblioteka Markdown (np. react-markdown).** Pełna składnia, ale nowa zależność wbrew odpowiedzi 4.
  Odrzucona.
- **Osobna treść w kodzie (TSX) dla aplikacji.** Rozjazd z dokumentem; wbrew odpowiedzi 1. Odrzucona.
- **Zrzuty w jobie `e2e` przy każdym PR.** Wydłuża każdy przebieg i zmienia pliki w repo bez potrzeby.
  Odrzucona na rzecz osobnego workflow na żądanie.
- **Zrzuty robione ręcznie przez właściciela.** Nie odświeżają się z aplikacją; wbrew odpowiedzi 5.

## Konsekwencje

- Build zawiera teksty instrukcji (kilkadziesiąt KB) w leniwym fragmencie strony instrukcji; obrazy
  pobierane dopiero przy otwarciu rozdziału.
- Nowy workflow i projekt Playwright w `playwright.config.ts`; job `e2e` bez zmian.
- Zmiana nazwy widoku w rejestrze wymaga zmiany rozdziału w pliku roli (test pokrycia to wymusza).
- Repo rośnie o zrzuty PNG (ok. 60–80 plików).
- Cofnięcie: usunięcie projektu `zrzuty`, workflow i katalogu zrzutów; teksty zostają jako dokumenty.
