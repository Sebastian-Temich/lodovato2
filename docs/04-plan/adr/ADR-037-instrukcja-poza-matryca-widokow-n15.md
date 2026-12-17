# ADR-037: „Instrukcja” jako widok poza matrycą, ostatni w każdym wariancie nawigacji (N15)

Status: proponowana
Data: 2026-12-17

## Kontekst

- Specyfikacja N15 (rewizja `c6b234f`), karta `docs/00-intake/funkcje/W-82.md`; decyzje właściciela
  2026-12-16 (odpowiedzi 2, 3, 7): pozycja zawsze widoczna dla każdej roli, poza matrycą uprawnień,
  bez migracji; przełącznik ról tylko administrator i prezes; pozycja ostatnia w menu, także na
  telefonie. Obszar ryzyka **Auth i role**: `do ustalenia`.
- ADR-031: jeden rejestr widoków `src/lib/widoki.ts` (klucze `panel.zakladka`) dla menu, tras i
  matrycy; pary (widok, rola) w tabeli `uprawnienia_widokow` z migracji; wyjątek poza matrycą już
  istnieje: `admin.uprawnienia` (`tylkoAdministrator`). Widoki roli liczy `widokiRoli` w
  `src/types/auth.ts`, menu i `?widok=` obsługuje `useAktywnyWidok` (`src/hooks/useWidokiRoli.ts`).
- ADR-032: układy `UkladBiurowy` (menu boczne od 1024 px, przycisk „Menu” z arkuszem poniżej, dolny
  pasek do 767 px dla logistyki i kierowcy) i `UkladDotykowy` (pasek lub szyna, najwyżej 5 pozycji,
  reszta w „Więcej”). Panel logistyki ma 6 widoków; z „Instrukcją” pasek miałby 7 pozycji bez obsługi
  przepełnienia (uwaga z review PR #202, `docs/backlog-drobne.md`).

## Decyzja

1. **Widok w rejestrze, poza matrycą.** Każdy z 6 paneli dostaje ostatni wpis `PANEL.instrukcja`
   („Instrukcja”, ikona lucide `BookOpenText`) z nową flagą `pozaMatryca: true`. Taki widok:
   - jest dostępny dla wszystkich ról panelu i administratora niezależnie od matrycy (`widokiRoli`
     dokłada go na końcu listy panelu, gdy rola ma w tym panelu co najmniej jeden widok matrycy;
     ścieżka startowa i ekran „Brak dostępnych widoków” go pomijają, punkt 5);
   - nie występuje na ekranie „Uprawnienia” ani w parach matrycy (`AdminUprawnienia` i porównanie
     rejestru z migracjami pomijają `pozaMatryca`); liczba par i widoków matrycy się nie zmienia;
   - nie wymaga migracji ani zmian w RLS: treść instrukcji nie pochodzi z bazy.
   `admin.uprawnienia` zostaje jak jest (`tylkoAdministrator`); obie flagi się wykluczają.
2. **Kolejność.** „Instrukcja” jest ostatnim widokiem panelu w rejestrze, więc ostatnią pozycją w
   każdym wariancie: menu boczne (pod grupami, w osobnej grupie „Pomoc” na końcu), arkusz „Menu”,
   pasek i szyna `UkladDotykowy`, lista „Więcej”.
3. **Przepełnienie paska `UkladBiurowy` (logistyka, kierowca do 767 px).** Pasek dostaje tę samą
   regułę co `UkladDotykowy`: najwyżej 5 pozycji (`POZYCJE_PASKA`); przy większej liczbie widoków
   cztery pierwsze zostają w pasku, a piąta pozycja to „Więcej” z arkuszem (`ArkuszDolny`) z resztą
   widoków, „Instrukcja” na końcu listy. Kierowca z mniejszą liczbą widoków (matryca) widzi
   „Instrukcję” jako ostatnią pozycję paska. Kryterium W-82/K1 dla paska logistyki i kierowcy
   sprawdza ostatnią pozycję paska albo listy „Więcej”, zależnie od liczby widoków.
4. **Treść według roli zalogowanej, nie panelu.** Widok `PANEL.instrukcja` w każdym panelu pokazuje
   instrukcję roli użytkownika (prezes w panelu punktu widzi instrukcję prezesa). Przełącznik „Pokaż
   instrukcję roli” renderuje się tylko dla `admin` i `ceo`; wybór trzymany w stanie komponentu, bez
   zapisu w adresie ani pamięci przeglądarki (Z2). Inna rola nie ma przełącznika, a parametr adresu
   wskazujący inną rolę jest ignorowany (W-82/K4).
5. **Ścieżka startowa i „Brak dostępnych widoków” bez zmian (W-69 R8).** `sciezkaStartowa`
   (`src/types/auth.ts`) i sprawdzenie „rola nie ma widoków” w `BrakWidokow.tsx` oraz
   `ProtectedRoute.tsx` liczą tylko widoki matrycy (bez `pozaMatryca`). Rola, której matryca wyłącza
   wszystkie widoki, nadal trafia na `/brak-widokow` i widzi „Brak dostępnych widoków”, a nie samą
   „Instrukcję”; po logowaniu nikt nie ląduje na „Instrukcji” jako pierwszym widoku. „Instrukcja”
   jest dołożona tylko do listy menu w panelu, do którego rola ma dostęp. Test jednostkowy w
   `tests/jednostkowe/widoki.test.ts`: rola z matrycą bez widoków → `sciezkaStartowa` zwraca
   `/brak-widokow`; rola z jednym widokiem → trasa tego widoku, nie `instrukcja`.
6. **Strona w panelach.** Każdy z 6 dashboardów (`src/pages/*Dashboard.tsx`) renderuje dla zakładki
   `instrukcja` wspólny komponent `src/components/instrukcja/StronaInstrukcji.tsx` (ładowany leniwie,
   `React.lazy`), w granicy błędów układu (#181).

## Rozważane opcje

- **Para w matrycy dla każdej roli (migracja).** Spójne z ADR-031, ale pozwala wyłączyć „Instrukcję”,
  co przeczy decyzji właściciela (odpowiedź 2), i wymaga migracji. Odrzucona.
- **Pozycja poza rejestrem (osobny link w układach).** Bez zmian w matrycy, ale łamie zasadę jednej
  listy widoków (menu, trasy, testy e2e przez `otworzWidok`) i wymaga osobnej obsługi w 3 wariantach
  nawigacji. Odrzucona.
- **Przepełnienie paska logistyki przez przewijanie poziome albo węższe pozycje.** Na 390 px 7 pozycji
  daje cele dotyku poniżej 44 px albo ukryte pozycje bez wskazówki. Odrzucona na rzecz „Więcej” znanego
  z punktu sprzedaży.

## Konsekwencje

- Zmiana w `src/lib/widoki.ts`, `src/types/auth.ts` (`widokiRoli`, `sciezkaStartowa`),
  `src/pages/BrakWidokow.tsx` i `src/components/ProtectedRoute.tsx` (sprawdzenie bez `pozaMatryca`), `src/components/uklad/UkladBiurowy.tsx`
  (pasek z „Więcej”), `MenuBoczne.tsx` (grupa „Pomoc” na końcu), `AdminUprawnienia.tsx` (filtr) i w
  6 dashboardach; testy rejestru (`tests/jednostkowe/widoki*.test.ts`) dostają przypadek `pozaMatryca`.
- Dowody (Auth i role): test pozytywny (każda z 8 ról z co najmniej jednym widokiem matrycy ma
  „Instrukcję” jako ostatnią pozycję menu), test „Brak dostępnych widoków” (matryca bez widoków roli
  daje `/brak-widokow`, punkt 5), negatywny (pracownik bez przełącznika i z
  ignorowanym parametrem innej roli), pgTAP `n12_uprawnienia_widokow.sql` bez zmian liczb.
- Kierowca i logistyka na telefonie widzą „Więcej” w pasku (zmiana nawigacji W-65 Z3); e2e
  logistyki na telefonie przechodzą przez `otworzWidok` bez zmian kroków poza „Więcej”.
- Cofnięcie: usunięcie wpisów `instrukcja` i flagi; bez migracji.
