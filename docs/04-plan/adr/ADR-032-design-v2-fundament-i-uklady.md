# ADR-032: Design v2: fundament i układy (tokeny, lokalna czcionka, rejestr widoków, boczne menu i układ dotykowy) (N12)

Status: proponowana
Data: 2026-12-08

## Kontekst

- Specyfikacja N12 (rewizja `b102489`), karty W-62–W-68; akceptacja właściciela 2026-12-08
  (`docs/decyzje.md`, odpowiedzi 3 i 4): v2 zmienia tylko wygląd i układ istniejących funkcji, nowe
  funkcje prototypu idą do backlogu; boczne menu w panelach biurowych; kierowca w panelu Logistyki v2;
  trzy kamienie M15–M17. Założenia kart: telefon w panelach biurowych (W-62 Z3), czcionka z plików
  aplikacji (Z4), ekrany bez v2 bez zmian (Z5).
- Obszar specyfikacji **Zmiana wyglądu wszystkich paneli (regresja przepływów)**: `do ustalenia`,
  rozstrzyga ten ADR. Stack bez zmian (kontrakt `AGENTS.md`, ADR-029): React 18, Vite 5, Tailwind,
  shadcn/ui, lucide-react; bez nowych zależności.
- Materiał: `docs/00-intake/zrodla/design-v2/` — `tokens/*.css` (zgodne 1:1 z `src/index.css` i
  `tailwind.config.ts`), `fonts/Inter-latin.woff2`, `fonts/Inter-latin-ext.woff2`, `readme.md` (zasady),
  `ui_kits/craftos/ShellV2.jsx` (`SidebarShell`, `NavItemV2`, `TaskCard`, `StatTile`, `SectionTitle`),
  `MobileShell.jsx` (`MobileApp`, `MSheet`, `BigStepper`, `MToast`), ekrany ról `*V2.jsx`. Komponenty
  prototypu mają styl inline i działają na Babel w przeglądarce — to wzorzec wyglądu, nie kod.
- Dziś: `src/index.css` importuje Inter z Google Fonts; `src/components/DashboardLayout.tsx` to nagłówek
  bez nawigacji; każdy panel ma własne zakładki (Radix Tabs albo przyciski), stan zakładki tylko w
  pamięci komponentu; e2e nawigują przez `e2e/admin/nawigacja.ts`, `e2e/pos-b2b/nawigacja.ts` (także
  krok kierowcy w `/logistics`) i lokalne kliknięcia zakładek w `e2e/operacje/F-14`, `F-15`.
- Plan wymaga, żeby pięć paneli ról (M17) szło równolegle po fundamencie M15: wspólne pliki muszą mieć
  jednego właściciela.

## Decyzja

1. **Czcionka lokalna (W-62/K1):** `src/assets/fonts/Inter-latin.woff2` i `Inter-latin-ext.woff2`
   skopiowane z designu (licencja SIL OFL 1.1, informacja w `src/assets/fonts/LICENSE.txt`),
   `@font-face` w `src/index.css` z `font-display: swap` i `unicode-range` jak w
   `tokens/fonts.css`; usunięty `@import` Google Fonts. Vite dołącza pliki do `dist/assets/`. Bez
   zmian `index.html` (obrazki `og:image` zostają).
2. **Tokeny:** dzisiejsze zmienne `src/index.css` bez zmian wartości; nowe nazwane tokeny kolorów stanów
   zamówień (`--status-*`) i kategorii smaków z `tokens/colors.css` jako zmienne CSS i klasy w
   `tailwind.config.ts` (`theme.extend.colors`). Bez trybu ciemnego, bez nowego logo.
3. **Rejestr widoków `src/lib/widoki.ts`** — jedno źródło dla menu, tras, przekierowań i matrycy
   (ADR-031 pkt 1): dla każdego widoku klucz, panel, trasa panelu, etykieta v2, grupa menu, kolejność,
   ikona lucide, role z dostępem do danych, flaga „tylko administrator”. Grupy i etykiety według designu
   (W-63: Operacje, Stany, Katalog, Kontrola, System; W-64: Mroźnia, Ruchy; W-65: Dzień, Ruchy; W-66:
   Produkcja, Katalog, Historia; W-67, W-68: pozycje paska). Rejestr powstaje w całości w zadaniu
   fundamentu; zadania paneli go czytają i nie zmieniają.
4. **Hook `src/hooks/useWidokiRoli.ts`:** `useWidokiRoli(panel)` zwraca widoki panelu dostępne dla
   zalogowanej roli. W M15 — dzisiejsze uprawnienia z rejestru (bez bazy); zadanie W-69 podmienia
   źródło na matrycę (ADR-031 pkt 5) bez zmiany interfejsu, więc panele M17 nie zależą od M16.
5. **Widok w adresie:** aktywny widok panelu w parametrze `?widok=<zakładka>` (np.
   `/warehouse?widok=straty`), zsynchronizowany przez wspólny hook `useAktywnyWidok(panel)` w
   `src/hooks/useWidokiRoli.ts`; brak albo nieznany parametr → pierwszy dostępny widok. Daje link do
   zakładki (W-69/K3) bez nowych tras w `App.tsx`.
6. **Układy w `src/components/uklad/`** na shadcn/ui (`Sheet`, `Button`, `Badge`, `ScrollArea`) i
   lucide-react:
   - `UkladBiurowy` (Admin, Magazyn, Logistyka, Produkcja): nagłówek `DashboardLayout` jak dziś (nazwa,
     rola, imię, Wyloguj) i boczne menu z grupami (`MenuBoczne`, `PozycjaMenu` z licznikiem pomijanym
     przy zerze, `aria-current="page"`) od 1024 px; poniżej 1024 px przycisk „Menu” otwierający listę od
     dołu (`Sheet side="bottom"`; W-62 Z3). Logistyka i kierowca na telefonie (< 768 px): dolny pasek
     z pozycjami menu (W-65 Z3) — wariant `UkladBiurowy` z `pasekNaTelefonie`;
   - `UkladDotykowy` (Punkt sprzedaży, Klient B2B): dolny pasek do 767 px, szyna nawigacji z boku od
     768 px (szeroki ekran = układ tabletu, W-67 Z2), `ArkuszDolny` (odpowiednik `MSheet`),
     `DuzyLicznik` (plus i minus co najmniej 48 px, odpowiednik `BigStepper`);
   - drobne: `KartaZadania`, `KafelLiczby`, `TytulSekcji`, `NaglowekStrony` (odpowiedniki `TaskCard`,
     `StatTile`, `SectionTitle`, `PageHero`).
   Każda pozycja nawigacji ma `data-widok="<klucz>"` (kontrakt dla e2e, pkt 8). Komunikaty dalej przez
   dzisiejszy toaster.
7. **Zasady zadań paneli (M16, M17):** panel przechodzi na układ z pkt 6, menu bierze z
   `useWidokiRoli`, a treść każdej zakładki to dzisiejszy komponent z tą samą logiką, hookami,
   zapytaniami, mutacjami, walidacją i tekstami komunikatów; zmienia się tylko układ i klasy. Bez
   migracji, bez zmian RPC i hooków danych (poza wyświetlaniem i licznikami z danych już pobieranych).
   Elementy prototypu oznaczone w kartach „poza N12” nie powstają. Komponent współdzielony z innym
   panelem (np. `src/components/pos/POSContainersSummary.tsx` w panelu administratora) zmienia tylko
   zadanie panelu, do którego należy katalog, i bez zmiany propsów.
8. **Nawigacja e2e (wspólny plik ma jednego właściciela):** zadanie fundamentu dodaje
   `e2e/wspolne/menu.ts` z `otworzWidok(page, klucz)`: gdy na stronie jest `[data-widok=klucz]`, klika
   go (na wąskim ekranie najpierw „Menu”); inaczej klika dzisiejszą zakładkę, kafelek albo przycisk
   według mapy dzisiejszych etykiet w tym pliku. `e2e/admin/nawigacja.ts` i `e2e/pos-b2b/nawigacja.ts`
   (także `kierowcaPotwierdzaDostawe`) delegują do `otworzWidok` z tym samym API dla specyfikacji.
   Dzięki temu panele przechodzą na v2 w dowolnej kolejności, a zadania paneli zmieniają tylko własne
   specyfikacje (selektory treści), nie pomocniki. Mapę dzisiejszych etykiet usuwa przyszły cykl, gdy
   wszystkie panele mają v2.
9. **Rozmiary w e2e:** testy układu ustawiają okno w specyfikacji (`test.use({ viewport })`: 390×844,
   1024×768, 1280×800); `playwright.config.ts` bez zmian (projekty chromium i webkit).
10. **Ekrany bez v2** (logowanie, oczekiwanie, aktywacja, nie istnieje) bez zmian (W-62/K5); nowa
    strona „Brak dostępnych widoków” (W-69) w stylu tych ekranów.
11. **Lovable:** bez nowych zależności, bez zmian `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`;
    czcionka i ikony z repo i paczek już obecnych, więc build Lovable działa jak dziś. Pliki z
    `docs/00-intake/zrodla/design-v2/` nie są importowane przez aplikację.
12. **Jakość:** nowy kod bez nowych błędów `lint:prog` (W-70/K4); dostępność według kart (nawigacja
    klawiaturą, `aria-current`, etykiety przycisków ikon, cel dotyku co najmniej 48 px w układzie
    dotykowym).
13. **Cofnięcie:** rewert PR panelu wraca do dzisiejszego wyglądu tego panelu (pomocnik e2e działa w obu
    stanach, pkt 8); rewert PR fundamentu wymaga wcześniejszego rewertu paneli. Dane bez zmian.

## Rozważane opcje

- **Przeniesienie komponentów prototypu (`components/*.jsx`, `_ds_bundle.js`, klasy `.ldw-*`):**
  odrzucone w specyfikacji (drugi system komponentów obok shadcn, styl inline, gorsze dla Lovable).
- **Nowe trasy zamiast parametru `?widok=`** (np. `/warehouse/straty`): odrzucone — zmiana `App.tsx` i
  `ProtectedRoute` w każdym zadaniu panelu (wspólny plik); parametr daje link bez zmian routingu.
- **Każde zadanie panelu zmienia wspólne pomocniki e2e:** odrzucone — konflikt plików przy równoległych
  zadaniach M17; jeden właściciel pomocnika z mechanizmem zgodnym z oboma wyglądami.
- **Rejestr widoków dopisywany przez zadania paneli:** odrzucone z tego samego powodu; rejestr powstaje
  w całości w M15.
- **Wariant „grupy u góry” zamiast bocznego menu:** odrzucone odpowiedzią 4.
- **`@fontsource/inter`:** odrzucone — nowa zależność; pliki z designu wystarczą.

## Konsekwencje

- Panele mogą przechodzić na v2 równolegle po M15; regresję pilnuje pełne e2e (chromium, webkit) z
  oczekiwaniami danych bez zmian (W-70/K1).
- Aplikacja nie pobiera czcionki z Google (działa też offline).
- Jedna lista widoków dla menu, tras i matrycy; nowa zakładka = wpis w rejestrze i wiersze matrycy
  (ADR-031 pkt 5).
- Mapa dzisiejszych etykiet w pomocniku e2e jest długiem do usunięcia w kolejnym cyklu.
- Dowody: test jednostkowy czcionki w `dist/` (K1), testy komponentów menu i układu dotykowego, e2e
  rozmiarów okna, pełne CI.
