# Analiza projektu: lodovato

Repo: Sebastian-Temich/lodovato2 · Analiza: 2026-12-03T21:17Z – 2026-12-03T21:38Z (UTC) · Limit: 120 min

# Dla właściciela

## Stan w jednym akapicie

Lodovato (w kodzie „Lodowato CraftOS”) to wewnętrzny system manufaktury lodów. Obejmuje produkcję
partii, mroźnię, wydania i logistykę z kierowcami, punkty sprzedaży (inwentaryzacja,
zapotrzebowania, braki) oraz zamówienia klientów hurtowych. Ma sześć paneli według ról: zarząd,
produkcja, magazyn, logistyka i kierowca, punkt sprzedaży, klient hurtowy.

Aplikację zbudowano w Lovable między kwietniem a listopadem 2026. Kod się kompiluje, a większość
funkcji wygląda na kompletną. Nie ma jednak żadnych prawdziwych testów automatycznych.

Najważniejszy wniosek: zanim zaczniemy rozwijać funkcje, trzeba naprawić bezpieczeństwo, w dwóch
miejscach:
- na serwerze są cztery funkcje, które bez logowania pozwalają zmienić hasło dowolnego konta, w tym
  zarządu, albo usunąć konta;
- reguły dostępu do bazy pozwalają nowo zarejestrowanej osobie zobaczyć część danych firmy, a nawet
  przesuwać stany magazynowe.

Repo nie może być publiczne, dopóki tego nie naprawimy i nie usuniemy z niego haseł.

## Kierunek (Twoja decyzja z 3 grudnia)

Cały projekt uruchamiamy lokalnie: aplikację i własną, lokalną bazę Supabase, odtworzoną z zapisu
bazy w repo. Bazy w chmurze nie ruszamy. Na lokalnej kopii przeprowadzamy testy:
- funkcjonalne;
- bezpieczeństwa;
- weryfikację dotychczasowego kodu.

Dopiero gdy wszystko będzie gotowe, publikujemy w Lovable i decydujemy o produkcji.
Konsekwencje:
- Lokalna baza startuje pusta. Wypełnimy ją danymi testowymi, bez kopiowania prawdziwych danych
  firmy.
- Zapis bazy w repo nie odtworzy się od zera bez jednej poprawki (brakuje w nim roli logistyka).
  To pierwsza rzecz do naprawy.
- Przed publikacją trzeba będzie porównać bazę w chmurze z lokalną i przenieść do chmury zmiany z
  repo. Bez tego opublikowana strona nie zadziała z bazą w chmurze. Wtedy, a nie teraz, potrzebny
  będzie dostęp do bazy w chmurze.
- Luki w funkcjach serwerowych (E-001) dotyczą bazy w chmurze, która działa już dziś. Praca
  lokalna ich nie usuwa.

## Co działa

Ocena pochodzi z kodu, bez klikania na żywej bazie.
- Logowanie i kierowanie każdej roli do jej panelu.
- Zarządzanie użytkownikami i rolami, katalog smaków, lokalizacje i zespoły, konfiguracja punktów
  sprzedaży.
- Produkcja partii, mroźnia, stany, korekty, dziennik operacji i blokada partii.
- Magazyn: wydania, zwroty i straty.
- Logistyka: kompletacja i przypisanie kierowcy.
- Punkt sprzedaży: inwentaryzacja z automatycznym zapotrzebowaniem, braki, magazyn suchy.
- Klient hurtowy: katalog z dostępnością, składanie i anulowanie zamówień.
- Wersję produkcyjną da się zbudować (sprawdzone lokalnie). Jedyny test automatyczny przechodzi,
  ale niczego nie sprawdza.

## Czego brakuje

- Testów automatycznych funkcji (dziś jest zero) i automatycznego sprawdzania kodu przy każdej
  zmianie.
- Potwierdzenia odbioru dostawy przez punkt i klienta. Kierowca oznacza dostawę od razu jako
  odebraną, więc odbiorca nie ma czego potwierdzać.
- Ekranu ustawienia nowego hasła po kliknięciu linku „nie pamiętam hasła”.
- Raportu dziennego punktu (utarg), sprzedaży z PIN-em pracownika i ręcznych zgłoszeń. Te ekrany
  są w kodzie, ale nie da się do nich wejść.
- Odrzucania zamówienia hurtowego przez zarząd (jest tylko anulowanie). Limity przydziału dla
  klientów są pilnowane tylko na ekranie, a nie w bazie.
- Opisu, jak uruchomić projekt lokalnie, i aktualnej dokumentacji. Obecna jest częściowo
  nieaktualna.
- Pewności, że zapis bazy w repo zgadza się z bazą w chmurze. Widać co najmniej jedną rozbieżność
  w rolach użytkowników.

## Co wynika z rozmów z właścicielami (3 marca i 20 kwietnia)

Obie transkrypcje są w dokumentacji analizy. Obok nich leży osobny dokument z 64 wątkami: co
ustalono, co zmieniło się w kwietniu i jaki jest stan w kodzie. Najważniejsze:

- Pięć poprawek zapisanych na spotkaniu 20 kwietnia nadal nie ma w kodzie:
  - produkcja dodaje smak tak jak zarząd (z ceną i wagą);
  - usunięcie mylącego pola „opakowanie zwrotne” ze smaku;
  - porządek w stanie globalnym (bez zer, stała kolejność klasyków, wybór punktów);
  - połączenie ról kierowcy i logistyka w jedną;
  - data zapotrzebowania i przycisk „odrzuć” w kolejce logistyki.
- Potwierdzanie dostaw działa inaczej, niż pokazano w marcu. Miało być dwuetapowe (kierowca, potem
  odbiorca), a dziś kierowca od razu zamyka dostawę. Dostawa częściowa wygląda jak pełna.
- Kierownik punktu miał być tylko informacją, a dziś od niego zależy, czy punkt w ogóle działa w
  systemie.
- Raport dzienny punktu (utarg, gotówka, porcje) był punktem wyjścia w marcu, a dziś jest
  niedostępny.
- Brakuje też:
  - eksportu do arkusza;
  - numeru partii zgodnego z wymogami sanepidu;
  - przełącznika „zamawianie otwarte” dla B2B;
  - alokacji „na stałe”;
  - korekt mroźni dla produkcji.
- Dojrzewanie jest już ostrzeżeniem, a nie blokadą. Próg wynosi jednak 18 h, a w rozmowie padało
  6–10 h.
- Rozbieżności z wnioskami o bezpieczeństwie:
  - zakładaliście, że konta klientom hurtowym zakłada zarząd, a rejestracja jest otwarta dla
    każdego;
  - cena dla klienta hurtowego jest zamierzona, ale klient może dziś zapisać własną.

Dokument z wątkami zawiera też 10 pytań do Was o działanie funkcji, każde z propozycją
odpowiedzi. Przykłady: rola kierowcy, kto wydaje towar bez magazynu, próg dojrzewania, sposób
potwierdzania odbioru. Zadam je jako drugą paczkę po akceptacji kierunku. Testy w M1 sprawdzą
funkcje także względem tych ustaleń.

## Ryzyka

| Ryzyko | Waga | Co proponujemy |
|---|---|---|
| Cztery funkcje serwerowe bez logowania ustawiają znane hasło na kontach produkcyjnych (także zarządu) albo usuwają konta. Adres projektu jest jawny w kodzie strony. | 🔴 | Eskalacja E-001. Ty w panelu Supabase: usunąć funkcje testowe i zmienić hasła sześciu kont na unikalne. Zablokowanie trybu startowego w funkcji użytkowników to pierwsza naprawa po testach M1. |
| W repo jest wspólne hasło kont produkcyjnych, a w kodzie są stałe hasła testowe. | 🔴 | Zmiana haseł (jak wyżej). Usunięcie haseł z repo przed upublicznieniem. Historii nie przepisujemy, bo stare hasła przestaną działać. |
| Rejestracja jest otwarta, a e-mail potwierdza się automatycznie. Nowa osoba bez roli może czytać alerty z imionami i e-mailami innych rejestrujących się, widzi stany, partie i adresy punktów, może składać zamówienia hurtowe i wywołać funkcję przesuwającą stan magazynu (tę ostatnią nawet bez logowania). | 🔴 | Do czasu poprawek wyłączyć samodzielną rejestrację w panelu (pytanie 4). M1 potwierdza lukę testami na lokalnej bazie, a poprawki reguł dostępu idą jako pierwsze zadania po M1. |
| Klient hurtowy może sam dopisać pozycję zamówienia z własną ceną, zawyżyć rezerwację i dopisać ruch magazynowy na swoją lokalizację. Blokada ujemnego stanu wtedy nie działa. | 🔴 | Testy uprawnień w M1, poprawki reguł bazy i funkcji jako pierwsze zadania po M1. |
| Baza lokalna odtworzona z repo może się różnić od bazy w chmurze (już widać jedną różnicę). To, co działa lokalnie, może nie zadziałać po publikacji. | 🟡 | Przed publikacją porównanie ze zrzutem bazy z chmury, zmiany tylko przez przejrzane migracje zgodne wstecz, wprowadzane przez Ciebie (pytanie 1). |
| Edycja w Lovable równolegle z naszą pracą da konflikty. Publikacja w Lovable podmienia produkcję. | 🟡 | Nie edytujemy w Lovable. Synchronizacja z GitHubem zostaje. Publikujesz tylko Ty, po swojej decyzji (pytanie 6). |
| 16 podatności w bibliotekach, w tym 1 krytyczna i 13 wysokich. 204 błędy w automatycznym sprawdzaniu jakości kodu. | 🟡 | Automatyczne sprawdzanie przy każdej zmianie w M1, aktualizacja bezpiecznych wersji jako zadanie po M1. |
| Transkrypcje rozmów zawierały imiona i nazwiska, loginy, nazwy punktów i ulic oraz wątki prywatne. | 🟡 | W dokumentacji są już wersje zanonimizowane, oryginały masz tylko Ty. Pierwsza, niezanonimizowana wersja została w historii tej propozycji zmian na GitHubie; decyzję, co z nią zrobić, podejmiemy przy bramce przed upublicznieniem (pytanie 7). Liczby biznesowe zostały; przed upublicznieniem potwierdzisz, czy mogą być jawne. |
| W historii bazy są operacje, które czyszczą dane. Odtworzenie bazy od zera na produkcji byłoby groźne. | 🟡 | Nigdy nie odtwarzamy bazy produkcyjnej z migracji. Nowe migracje tylko przyrostowe. |

## Pytania do Ciebie

Odpowiedz numerem albo „zdecyduj sam” (wtedy obowiązuje propozycja).

Odpowiedzi z 4 grudnia: zgoda na propozycje 1–7 („1–7 zgoda, tak działamy”), z dwiema zmianami
podanymi tego samego dnia:
- Pytanie 4: rejestracji w obecnej produkcji na razie nie wyłączamy (ryzyko przyjęte razem z
  E-001).
- Pytania 1 i 4: produkcja docelowo powstanie jako nowy projekt Supabase w chmurze, do którego
  przeniesiemy bazę z wersji lokalnej. Obecnej bazy w chmurze nie porównujemy i nie zmieniamy.
  Otwarta sprawa na zadanie produkcyjne: przeniesienie prawdziwych danych firmy (zamówienia, stany,
  konta) ze starej bazy do nowej, bo dzisiejsza aplikacja ich używa. Zaplanujemy to w ostatnim
  zadaniu.

1. **Baza w chmurze przy publikacji.** Propozycja: teraz z niej nie korzystamy. Zrzut jej
   struktury, bez danych, robisz dopiero przed publikacją (instrukcję dostaniesz wtedy). Zmiany z
   repo wprowadzasz do chmury Ty, po przejrzeniu. Skutek: do publikacji nie potrzebujesz niczego
   robić w chmurze poza E-001. Przy publikacji dojdzie jeden krok porównania i przeniesienia zmian.
2. **Dane w lokalnej bazie.** Propozycja: dane wymyślone, w tym:
   - po jednym koncie na każdą rolę;
   - kilka smaków, punktów, partii i zamówień;
   - przykładowy klient hurtowy.

   Bez kopiowania prawdziwych danych firmy. Skutek: testy nie dotykają danych osobowych, a bazę
   można w każdej chwili odtworzyć od zera. Jeśli chcesz testować na prawdziwych słownikach
   (smaki, punkty), wyeksportujesz je z panelu i dostarczysz do skrzynki.
3. **Uruchamianie aplikacji przez agentów.** Propozycja: pozwalasz sesjom agentów na tym serwerze
   otwierać porty lokalne. To jedno ustawienie bezpieczeństwa, gotową komendę podam po akceptacji.
   Dzięki temu agenci sami uruchomią aplikację i lokalną bazę oraz przeprowadzą testy w
   przeglądarce. Skutek: bez tej zgody aplikację uruchamiasz Ty, a agenci testują tylko to, co
   działa bez przeglądarki.
4. **Samodzielna rejestracja do czasu poprawek bezpieczeństwa.** Propozycja: wyłączyć ją teraz w
   panelu. Nowe konta zakłada zarząd w panelu użytkowników, a rejestrację włączymy po poprawkach.
   Skutek: nowy klient hurtowy nie zarejestruje się sam przez ten czas.
5. **Tryb pracy.** Propozycja: pierwszy kamień w trybie M, czyli z planem, zadaniami, QA i
   odbiorem, bo dotyczy bezpieczeństwa i reguł bazy. Kolejne drobne zlecenia możemy prowadzić w
   trybie S. Skutek: pierwszy kamień ma dwa Twoje checkpointy (plan i odbiór).
6. **Lovable po przejęciu.** Propozycja: nikt nie edytuje projektu w Lovable, synchronizacja z
   GitHubem zostaje włączona, a „Publish” klikasz tylko Ty po odbiorze ostatniego zadania. Później
   przenosimy hosting na Vercel osobnym zleceniem. Skutek: Lovable pokaże nasze zmiany w podglądzie
   edytora, ale produkcja zmieni się dopiero po Twojej publikacji.
7. **Upublicznienie repo.** Propozycja: dopiero po naprawie funkcji serwerowych, zmianie haseł,
   usunięciu haseł z repo i bramce bezpieczeństwa. Skutek: do tego
   czasu repo zostaje prywatne.

## Proponowany pierwszy kamień milowy

**M1: Uruchomienie lokalne i testy stanu obecnego.**

Cel: cały projekt działa lokalnie (aplikacja i własna baza Supabase), a pełne testy pokazują, co
działa, co jest zepsute i gdzie są luki. Wynikiem jest raport z testów z listą błędów według wagi,
na podstawie którego dasz kolejne zadania.

Zakres:
- adaptacja repo do procesu (osobny krok po akceptacji analizy, bez kodu aplikacji);
- lokalna baza Supabase odtworzona z repo, z poprawką brakującej roli, dane testowe i lokalne
  funkcje serwerowe;
- instrukcja uruchomienia lokalnego jedną komendą i plik ustawień lokalnych, bez danych chmury;
- automatyczne sprawdzanie przy każdej zmianie: testy, budowanie, jakość kodu, wyszukiwanie
  sekretów;
- testy funkcjonalne najważniejszych przebiegów w przeglądarce, dla każdej roli, według kart
  funkcji;
- testy bezpieczeństwa: reguły dostępu do bazy (co każda rola może, a czego nie), funkcje
  serwerowe, rejestracja, podatności bibliotek;
- weryfikacja dotychczasowego kodu: przegląd jakości, spójności danych i znanych błędów z
  wcześniejszego audytu;
- raport z testów z listą błędów i propozycją kolejności napraw.

Nie obejmuje:
- napraw znalezionych błędów, w tym luk bezpieczeństwa: to kolejne zadania od Ciebie, a luki 🔴
  proponujemy naprawić jako pierwsze;
- nowych funkcji i przenosin na Vercel;
- zmian w bazie w chmurze i publikacji w Lovable (ostatnie zadanie, Twoja decyzja).

Szacunek poglądowy: 6–8 zadań, 3–4 dni kalendarzowe pracy agentów. Twój czas: ok. 1–2 h
(checkpointy, zgoda na porty, ewentualnie słowniki danych).

## Decyzja

Napisz orkiestratorowi „akceptuję analizę i kierunek” albo co zmienić. Do akceptacji nic w kodzie
aplikacji się nie zmienia, a repo zostaje w obecnej widoczności.

# Dla wykonawcy

## Stack i zależności

- React 18.3, Vite 5.4 (SWC), TypeScript 5.8, Tailwind 3.4, shadcn/ui (Radix), TanStack Query 5,
  react-router-dom 6.30, react-hook-form i zod 3, Recharts 2, Leaflet i react-leaflet 4,
  supabase-js 2.95.
- Testy: Vitest 3.2 z jsdom 20 i Testing Library.
- Edge functions: Deno, `esm.sh/@supabase/supabase-js`.
- Menedżery pakietów: w repo są jednocześnie `bun.lock`, `bun.lockb` i `package-lock.json`
  (Lovable). Analizę wykonano przez `npm ci` (Node 26.13, npm 11.20); bun nie jest zainstalowany.
  Ujednolicenie menedżera należy do zadania szkieletu (propozycja: npm, usunąć locki buna).
- Skrypty `package.json`: `dev`, `build`, `build:dev`, `lint`, `preview`, `test` (`vitest run`),
  `test:watch`.

`npm audit --omit=dev`: 16 podatności (1 krytyczna, 13 wysokich, 2 umiarkowane). Wszystkie z
`fixAvailable`, a poza `zod` (4.x) bez zmiany wersji głównej.

| Pakiet | Wersja | Najnowsza | Stan |
|---|---|---|---|
| cross-spawn (pośrednia) | 7.0.x | — | podatny, krytyczny (GHSA-ghv9-86vm-4v8m, Windows); `npm audit fix` |
| react-router-dom / @remix-run/router | 6.30.1 / ≤1.23.2 | 6.30.6 (gałąź 6) / 7.18.7 | podatny, wysoki (GHSA-2w69-qvjg-hvjx open redirect / XSS); 6.30.6 |
| zod | 3.25.76 | 4.6.7 | podatny, wysoki (GHSA-mrhx-c7xc-m3w5); poprawka tylko w 4.x (major), decyzja w planie |
| postcss | 8.5.6 | 8.5.34 | podatny, wysoki (narzędzie budowania) |
| lodash, nanoid, picomatch, minimatch, glob, brace-expansion, ws, source-map-js (pośrednie) | — | — | podatne, wysokie; `npm audit fix` |
| yaml, postcss-selector-parser (pośrednie) | — | — | podatne, umiarkowane |
| vite | 5.4.19 | 8.4.1 | przestarzały (5.4.21 w gałęzi) |
| vitest | 3.2.4 | 5.1.2 | przestarzały |
| @supabase/supabase-js | 2.95.3 | 2.120.0 | przestarzały (minor) |
| react / react-dom | 18.3.1 | 19.3.1 | przestarzały (major, bez pilności) |
| tailwindcss | 3.4.17 | 4.3.5 | przestarzały (major, bez pilności) |
| typescript | 5.8.3 | 7.0.2 | przestarzały (major) |
| jsdom | 20.0.3 | 31.0.1 | przestarzały (dev) |

Pozostałe paczki (Radix, react-query, react-hook-form i inne) są o kilka wersji minor do tyłu
(`npm outdated`). `caniuse-lite` ma 11 miesięcy.

## Architektura obecna

SPA w React 18 i Vite, wygenerowane w Lovable, rozmawia bezpośrednio z Supabase (Auth, Postgres,
Realtime, 5 edge functions). Nie ma własnego backendu.

**Routing** (`src/App.tsx`):
- publiczne trasy: `/login`, `/aktywacja`, `/oczekiwanie`; `/` przekierowuje na `/login`;
- sześć paneli ról: `/admin`, `/production`, `/warehouse`, `/pos`, `/b2b`, `/logistics`
  (dla logistics i driver);
- każdy panel jest w `ProtectedRoute` z `allowedRoles`; admin i ceo mają dostęp do wszystkich.

**Sesja i role:** `AuthContext` trzyma sesję i buduje użytkownika z `profiles` oraz jednego
wiersza `user_roles`. Brak roli kieruje na `/oczekiwanie`.

**Panele:** każdy panel to jedna strona z zakładkami (POS: siatka kafelków), złożona z
`src/components/<moduł>`.

**Dane:** hooki TanStack Query w `src/hooks`, po jednym dużym pliku na moduł (`useAdmin`,
`useLogistics`, `useB2B`, `usePOS*`, `useInventory`, `useBatches`). Ustawienia: `staleTime` 5 min,
tryb „soft offline”. Kanały Realtime unieważniają zapytania POS i B2B.

**Logika biznesowa** jest rozdzielona między dwa miejsca.
- Baza:
  - ledger `inventory_moves` tylko do zapisu (INSERT-only) i widoki stanów (`current_stock`,
    `location_effective_stock`, `freezer_summary`, `pos_location_summary`, z `security_invoker`);
  - RPC: `submit_b2b_order`, `get_b2b_availability`, `submit_pos_inventory_v2`,
    `get_pos_live_shortages`, `safe_dispatch_move`, `adjust_freezer_stock(_bulk)`,
    `verify_employee_pin`;
  - triggery: `block_negative_stock`, `trg_deactivate_reservations`, `guard_archive_*`,
    `trg_validate_production_move`, `handle_new_user`.
- Klient: wiele operacji wieloetapowych to sekwencje osobnych insertów bez transakcji, na przykład
  partia z ruchem, transfer, przypisanie trasy, potwierdzenie dostawy, statusy B2B i usuwanie
  lokalizacji.

**Edge functions z kluczem `service_role`:** `admin-users` (zarządzanie użytkownikami),
`update-b2b-order`, `qa-create-driver`, `qa-cleanup-users`, `qa-reset-passwords`.

**Pamięć Lovable:** `.lovable/memory/index.md` opisuje zasady domenowe, które trzeba zachować:
- ledger tylko do zapisu, korekty jako osobne wpisy;
- towar jest „w drodze”, dopóki odbiorca nie potwierdzi;
- dojrzewanie poniżej 18 h to ostrzeżenie, a nie blokada;
- kolory marki.

`north-star.md`: „Klienci B2B dostają zamówione lody do własnych zamrażarek”.

## Mapa funkcji

| Karta | Funkcja | Punkt wejścia | Testy | Stan |
|---|---|---|---|---|
| [F-01](funkcje/F-01.md) | Logowanie, rejestracja, aktywacja, oczekiwanie na rolę | `/login`, `/aktywacja`, `/oczekiwanie` | brak | częściowo |
| [F-02](funkcje/F-02.md) | Admin: pulpit – wskaźniki i alerty | `/admin` › Pulpit | brak | częściowo |
| [F-03](funkcje/F-03.md) | Admin: użytkownicy i role | `/admin` › Użytkownicy | brak | częściowo |
| [F-04](funkcje/F-04.md) | Katalog smaków (admin + produkcja) | `/admin` › Produkty, `/production` › Smaki | brak | działa |
| [F-05](funkcje/F-05.md) | Admin: lokalizacje i zespoły | `/admin` › Lokalizacje | brak | działa |
| [F-06](funkcje/F-06.md) | Admin: konfiguracja POS i magazyn suchy | `/admin` › Konfig. POS, Mag. Suchy | brak | działa |
| [F-07](funkcje/F-07.md) | Admin: mroźnia i macierz stanów | `/admin` › Mroźnia, Stan | brak | działa |
| [F-08](funkcje/F-08.md) | Admin: korekty stanów i dziennik operacji | `/admin` › Korekty, Dziennik | brak | działa |
| [F-09](funkcje/F-09.md) | Admin: obsługa zamówień B2B | `/admin` › B2B | brak | częściowo |
| [F-10](funkcje/F-10.md) | Admin: alokacje B2B | `/admin` › Alokacje | brak | częściowo |
| [F-11](funkcje/F-11.md) | Admin: zapotrzebowania i stan punktów | `/admin` › POS, Stan POS | brak | działa |
| [F-12](funkcje/F-12.md) | Admin: blokada partii | `/admin` › Bezpieczeństwo | brak | działa |
| [F-13](funkcje/F-13.md) | Admin: rejestr tras i porządkowanie (archiwizacja) | `/admin` › Trasy, Porządkowanie | brak | działa |
| [F-14](funkcje/F-14.md) | Produkcja: partie, mroźnia, historia | `/production` | brak | działa |
| [F-15](funkcje/F-15.md) | Magazyn: stan, wydanie, zwroty, straty | `/warehouse` | brak | działa |
| [F-16](funkcje/F-16.md) | Logistyka: panel, mroźnia, kompletacja, przypisanie kierowcy | `/logistics` › Panel, Mroźnia, Zamówienia | brak | działa |
| [F-17](funkcje/F-17.md) | Logistyka: auto i dostawa z podpisem | `/logistics` › Auto | brak | częściowo |
| [F-18](funkcje/F-18.md) | Kierowca: moja trasa, mapa, potwierdzenie, zwrot | `/logistics` › Moja Trasa | brak | częściowo |
| [F-19](funkcje/F-19.md) | Logistyka: zwroty i straty z auta | `/logistics` › Zwroty | brak | działa |
| [F-20](funkcje/F-20.md) | POS: ekran główny, stan punktu, historia | `/pos` | brak | działa |
| [F-21](funkcje/F-21.md) | POS: inwentaryzacja i automatyczne zapotrzebowanie | `/pos` › INWENTARYZACJA | brak | działa |
| [F-22](funkcje/F-22.md) | POS: braki i raport magazynu suchego | `/pos` › BRAKI, MAGAZYN SUCHY | brak | działa |
| [F-23](funkcje/F-23.md) | Potwierdzanie odbioru dostaw (POS i B2B) | `/pos` › DOSTAWY, `/b2b` › Dostawy | brak | częściowo |
| [F-24](funkcje/F-24.md) | POS: raport dzienny, sprzedaż z PIN-em, ręczne zgłoszenia (kod bez wejścia w UI) | brak (martwy kod) | brak | nie działa |
| [F-25](funkcje/F-25.md) | B2B: katalog i składanie zamówienia | `/b2b` › Katalog | brak | działa |
| [F-26](funkcje/F-26.md) | B2B: pulpit, zamówienia, anulowanie | `/b2b` › Pulpit, Zamówienia | brak | działa |

Stan oceniono z kodu. Aplikacji nie klikano, bo port lokalny był zablokowany w sandboxie, a dostępu
do produkcji nie było.

## Testy i CI

Stan wyjściowy `main` (commit `7e0d355`, 2026-11-05), sprawdzony 2026-12-03 lokalnie po
`npm ci --ignore-scripts`:

| Komenda | Wynik |
|---|---|
| `npx vitest run` (`npm test`) | ✅ 1 plik, 1 test (`src/test/example.test.ts`, `expect(true).toBe(true)`) |
| `npx tsc -p tsconfig.app.json --noEmit` | ✅ bez błędów (tsconfig nie jest `strict`) |
| `npx vite build` (`npm run build`) | ✅ zbudowane w 21 s; ostrzeżenie: jeden chunk ma 1,24 MB (342 kB gzip) |
| `npx eslint .` (`npm run lint`) | ❌ 204 błędy i 11 ostrzeżeń w 53 plikach: `no-explicit-any` 197, `react-refresh/only-export-components` 9, `prefer-const` 4, `no-empty-object-type` 2, `exhaustive-deps` 2, `no-require-imports` 1 |
| `npx vite --port 55526` (`npm run dev`) | nie sprawdzono: sandbox sesji blokuje otwieranie portów (`listen EPERM`); do sprawdzenia w zadaniu szkieletu |

CI: brak (`.github/workflows` nie istnieje, `gh run list` jest puste).

Kontrakt dla workerów:
- `npm test`, typecheck i `npm run build` zostają zielone;
- liczba błędów lint nie rośnie, dopóki zadanie nie wyczyści ich celowo.

Dokumenty testów ręcznych z poprzedniego wykonawcy są w `docs/test/` (scenariusze QA, bez
automatyzacji).

## Wdrożenie

- Produkcja: Lovable, https://lodovato2.lovable.app/ (publikacja przyciskiem „Publish” w Lovable;
  robi to tylko właściciel).
- Baza produkcyjna: Supabase Cloud, projekt `icjlymstlmbqojneyuuc`. Nie wiadomo, czy jest na koncie
  Supabase właściciela, czy w Lovable Cloud. Repo powstało jako remix innego projektu Lovable
  („Initial commit from remix”).
- Rozwój (decyzja właściciela z 2026-12-03 w `decyzje.md`):
  - lokalny Supabase w Dockerze, porty z bloku 55521–55529 (`porty.md`, `supabase/config.toml` w
    adaptacji);
  - baza z migracji w repo, seed z danymi syntetycznymi, `supabase functions serve` dla edge
    functions;
  - `.env.local` wskazuje lokalne API;
  - chmury nie dotykamy do zadania publikacji, które obejmuje zrzut schematu chmury, diff
    migracji i migrację wyrównującą wprowadzaną przez właściciela;
  - agenci w sandboxie nie mogą otwierać portów (`listen EPERM`), więc potrzebna jest zgoda
    właściciela na `sandbox.network.allowLocalBinding` albo uruchamianie przez właściciela.
- Edge functions wdraża Lovable. Lista wdrożonych funkcji nie jest znana (pytanie 1, E-001).
- Brak środowiska staging i podglądów. Planowane przeniesienie hostingu na Vercel (osobne
  zlecenie).
- Agenci nie mają dostępu do panelu Supabase ani do produkcji.

## Integracje

- Supabase Auth (e-mail i hasło), według `.lovable/plan.md` z auto-potwierdzeniem e-maila; reset
  hasła wysyła e-mail z Supabase.
- Supabase Realtime: `b2b_reservations`, `b2b_orders`, `flavors`, `pos_inventories`,
  `pos_inventory_items`.
- Leaflet z kafelkami OpenStreetMap (mapa trasy kierowcy).
- Brak płatności, zewnętrznego e-maila (poza Supabase), storage i webhooków.

## Zmienne środowiskowe

Tylko nazwy, bez wartości:
- frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`;
- edge functions: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`.

Plik `.env` jest śledzony w repo (alarm adopt). Zawiera tylko URL, ID projektu i klucz o roli
`anon` (`.env`, linia 2, JWT `anon`), czyli dane publiczne z założenia, i tak trafiają do kodu
strony. Unieważnianie nie jest potrzebne. Propozycja: przenieść do `.env.example` i `.env.local`
w zadaniu szkieletu, bo Lovable może wymagać `.env` przy synchronizacji, do sprawdzenia.

## Lovable i Supabase

**Lovable:**
- pliki: `.lovable/` (plan, memory, north-star), `lovable-tagger` w `vite.config.ts` i
  `package.json`, README z szablonu Lovable;
- synchronizacja z GitHubem aktywna: 60 commitów `gpt-engineer-app[bot]`, ostatni 2026-11-05;
- zasada: bez publikacji w Lovable bez decyzji właściciela i bez równoległej edycji w Lovable.

**Klient Supabase:** `src/integrations/supabase/client.ts`, klucz z env (`anon`). W repo nie ma
klucza `service_role`; edge functions biorą go z `Deno.env`.

**Katalog `supabase/`:**
- 66 migracji, od `20260206140828` do `20260513062910`;
- 5 edge functions: `admin-users`, `update-b2b-order`, `qa-create-driver`, `qa-cleanup-users`,
  `qa-reset-passwords`;
- brak seeda;
- `config.toml` ma tylko `project_id`, bez `[functions.*]`, więc `verify_jwt` jest domyślne. Klucz
  `anon` jest ważnym JWT, więc `verify_jwt` nie chroni przed wywołaniem.

**Funkcje serwerowe** (eskalacja E-001):

| Funkcja | Problem | Waga |
|---|---|---|
| `admin-users` | akcja `bootstrap_users` przed sprawdzeniem JWT (linie 23–98): tworzy konto albo ustawia hasło dowolnemu istniejącemu (`updateUserById`) i przepina `user_roles`/`profiles` | 🔴 |
| `qa-reset-passwords` | brak autoryzacji; stałe hasło w kodzie (linia 13) ustawiane 4 kontom i zwracane w odpowiedzi | 🔴 |
| `qa-cleanup-users` | brak autoryzacji; usuwa 5 kont, ustawia stałe hasło 6 kontom produkcyjnym (w tym `ceo`) i zwraca je w odpowiedzi; zawiera prawdziwe adresy e-mail | 🔴 |
| `qa-create-driver` | brak autoryzacji; tworzy konto kierowcy ze stałym hasłem w kodzie (linia 19) | 🔴 |
| `update-b2b-order` | autoryzacja poprawna (`getUser` + `is_admin_or_ceo`); DELETE i INSERT bez transakcji; brak walidacji ilości i ceny; martwy kod z interpolacją SQL; CORS `*` | 🟡 |

Hasła w repo: `docs/tested_users.md` (linia 5, wspólne hasło kont produkcyjnych) i stałe hasła w
`supabase/functions/qa-*` (podano wyżej plik i linię, bez wartości). Audyt poprzedniego wykonawcy
(`docs/Poprawki.md`) zgłosił `bootstrap_users` jako krytyczne; poprawki nie wdrożono.

**RLS:** przegląd stanu końcowego wszystkich 66 migracji. Skill `sh-kat-baza` nie jest
zainstalowany (zob. „Propozycje dla systemu”), więc zastosowano kryteria `backend-engineering`.
Wszystkie 33 tabele `public` mają włączone RLS i nie ma dostępu `anon` do tabel. Widoki mają
`security_invoker`. Nie ma storage. Skróty w tabeli: A = `is_admin_or_ceo`, PL = lider POS
lokalizacji, B2B = klient lokalizacji, auth = każdy zalogowany.

| Tabela | SELECT | INSERT | UPDATE | DELETE | Waga |
|---|---|---|---|---|---|
| profiles | własny, A, logistics/warehouse/driver wszystkie | A | własny (wszystkie kolumny, także `email`), A | A | 🟡 |
| user_roles | własne, A | A | A | A | OK |
| alerts | auth `true` | A (plus trigger rejestracji z imieniem i e-mailem) | A | A | 🔴 dane osobowe dla każdego zalogowanego |
| flavors, dry_products, ice_classics, pos_*_optimal_levels | auth `true` | A (flavors także PM) | A | A | ⚪ |
| pos_locations | auth `true` | A | A | A | 🟡 adresy dla każdego |
| production_batches, location_stocks | auth `true` | PM / warehouse, A | PM, warehouse, A | A | 🟡 |
| transfer_orders, transfer_order_items | auth `true` | warehouse, A | warehouse, A | A | 🟡 |
| inventory_moves | A, warehouse, logistics, PM, driver, pos_leader | PM, warehouse, driver, pos_leader, logistics, **b2b_client**, A: dowolne from/to/type | PM własne `production`, bez WITH CHECK | A | 🔴 |
| b2b_orders | klient własne, A, warehouse | każdy zalogowany jako `client_id=uid` | klient (anulowanie), A, warehouse wszystkie kolumny | A | 🟡 |
| b2b_order_items | przez zamówienie | **klient do własnego zamówienia, dowolna `price`, dowolny status** | A | A | 🔴 |
| b2b_reservations | przez zamówienie | klient | **klient, dowolne kolumny** | A, logistics | 🔴 |
| b2b_allocations | własne, A | A | A | A | OK |
| delivery_points | driver własne, A, warehouse, PL, B2B | A, warehouse | driver, PL, B2B, wszystkie kolumny (`recipient_confirmed`, podpis, `driver_id`) | A | 🟡 |
| delivery_items | przez delivery_points | A, warehouse | – | A | OK |
| pos_daily_reports, pos_shortage_reports | `FOR ALL reported_by=uid`, A | dowolna lokalizacja | jw. | jw. | 🟡 |
| pos_requests (+ items, shortage_items) | PL, A, logistics | twórca i PL | A, logistics | – | OK / ⚪ |
| pos_inventories (+ items, dry_items, shortage_results), dry_stock_reports (+ items) | PL, A, logistics | twórca i PL | – | – | OK |
| point_employees | A, PL (z `pin_hash`) | A | A | A | ⚪ |

**RPC i triggery z ustaleniami:**

| Element | Ustalenie | Waga |
|---|---|---|
| `safe_dispatch_move` (SECURITY DEFINER, `20260421153531`) | bez sprawdzenia auth i roli, bez REVOKE z PUBLIC (wywoła go anon); dowolny `_type`, `_to_location`, podrabiany `_created_by` | 🔴 |
| `block_negative_stock` / `check_negative_stock` (INVOKER, bez `search_path`) | dla roli bez SELECT na `inventory_moves` widzi sumę 0, więc blokada nie działa | 🟡 (skutek 🔴 z `inventory_moves`) |
| `submit_b2b_order` | sprawdza tylko zalogowanie, nie rolę `b2b_client`, i ignoruje `b2b_allocations` | 🟡 |
| `verify_employee_pin`, `get_pos_live_shortages` | DEFINER bez auth, wywoływalne przez anon (brute-force PIN, odczyt stanów) | 🟡 |
| `get_b2b_availability` | GRANT dla authenticated bez REVOKE z PUBLIC | 🟡 |
| `has_role`, `is_admin_or_ceo` | wywoływalne przez anon (sprawdzanie ról dowolnego UUID) | ⚪ |
| `handle_new_user` | nie nadaje roli; tworzy profil i alert z imieniem i e-mailem | — |

**Inne ustalenia:**
- migracje zawierają operacje destrukcyjne (TRUNCATE w `20260414222807`, DELETE w
  `20260429081307`) i prawdziwe adresy e-mail (`20260423124559`, `20260429081307`);
- rejestracja jest otwarta, więc każde ustalenie „każdy zalogowany” dotyczy też obcej osoby.

**Dane osobowe w bazie:**
- `profiles`: `name`, `email`;
- `alerts.message`;
- `point_employees`: `name`, `pin_hash`;
- `delivery_points`: `name`, `address`, `lat`, `lng`, `signature_data`;
- `inventory_moves`: `signature_url`, `employee_id`;
- `transfer_orders.recipient_name`;
- `pos_locations.address`;
- `b2b_orders.notes`.

**Schemat w chmurze:** nie porównano. Zgodnie z decyzją właściciela zrzut powstaje dopiero w zadaniu
publikacji (pytanie 1). Wykryte rozbieżności repo z chmurą:
- wartość `logistics` w `app_role` jest w `src/integrations/supabase/types.ts:1721` i w danych, ale
  nie ma jej w żadnej migracji, więc odtworzenie od zera wywraca się na `20260305230827`;
- `types.ts` nie zna tabel `b2b_*` i części RPC.

Propozycja:
- W M1 poprawić migracje tak, żeby `supabase db reset` lokalnie przechodził od zera: dodać
  `logistics` do enuma przed `20260305230827`. Taka poprawka nie zmienia zachowania w chmurze, gdzie
  wartość już istnieje.
- Wygenerować `types.ts` z lokalnej bazy.
- Stan RLS potwierdzić na lokalnej bazie (`pg_policies`, `pg_proc`) testami uprawnień.
- W zadaniu publikacji: zrzut chmury, diff, migracja wyrównująca (`IF NOT EXISTS`). Zasada:
  „źródłem prawdy są migracje w repo; zmiany w chmurze wprowadza właściciel”.

## Rozmowy z właścicielami

Źródła dostarczone przez właściciela 2026-12-04:
- `zrodla/2026-03-03-rozmowa-wlasciciele-transkrypcja.md`: transkrypcja serwisu transkrypcji; nagłówek podaje
  start 4.03.2026;
- `zrodla/2026-04-20-rozmowa-wlasciciele-transkrypcja.md`: transkrypcja serwisu transkrypcji.

Obie transkrypcje są zanonimizowane (2026-12-04, legenda zamienników w `watki-z-rozmow.md`, sekcja
6): imiona, loginy, punkty i ulice, klienci, wątki prywatne i uwagi o pracownikach. Liczby
biznesowe zostały. Oryginały są tylko u właściciela.

Commit `af2798f` na gałęzi `stage/00-analiza`, widoczny też w refach PR #1, zawiera wersje
niezanonimizowane. Squash merge nie przenosi go na `main`, a gałąź usuwa `shctl sprzataj`. Ref PR
zostaje jednak na GitHubie, więc bramka przed upublicznieniem musi rozstrzygnąć postępowanie z nim
(decyzja w `decyzje.md`).

Wątki W-T01–W-T64 ze statusem w kodzie (zrobione, częściowo, brak, sprzeczne z kodem) i
odnośnikami do kart F-NN są w [watki-z-rozmow.md](watki-z-rozmow.md). Testy funkcjonalne M1
traktują wątki „zrobione” jako oczekiwane zachowanie, a „sprzeczne” jako rozbieżność do decyzji
właściciela. Testy nie zmieniają kodu.

## Dług techniczny

Zasada M1 (zakres z części dla właściciela): M1 to uruchomienie lokalne, testy i diagnoza, bez
napraw zachowania aplikacji, bezpieczeństwa ani zależności. Zmiany kodu w M1 ograniczają się do
tego, co potrzebne do uruchomienia i testów:
- migracja dodająca `logistics` do enuma;
- `supabase/config.toml`, seed, `.env.example`;
- jeden menedżer pakietów;
- CI;
- nowe pliki testów.

Testy, które wykażą błąd, oznacza się jako oczekujące na naprawę, na przykład `test.fails` albo
`skip` z odnośnikiem do błędu w raporcie z testów, i nie poprawia się kodu. Naprawy idą jako
zadania po M1, według kolejności z raportu z testów.

| Obszar | Problem | Waga | Propozycja |
|---|---|---|---|
| Bezpieczeństwo | Edge functions bez autoryzacji, hasła w repo | 🔴 | E-001 (ryzyko przyjęte do akceptacji analizy). M1: testy potwierdzające lukę na lokalnym Supabase. Naprawa (blokada `bootstrap_users`, usunięcie `qa-*` i haseł z repo) to pierwsze zadanie po M1 |
| Bezpieczeństwo | RLS i RPC z listy wyżej, otwarta rejestracja | 🔴 | M1: testy uprawnień pozytywne i negatywne, które dokumentują lukę. Poprawki polityk i RPC jako zadania po M1 |
| Testy | Zero testów funkcji, brak CI | 🟡 | CI (lint, typecheck, test, build, gitleaks) i testy charakteryzujące w M1 |
| Spójność danych | Operacje wieloetapowe z klienta bez transakcji (partia + ruch, transfer, trasa, dostawa, `update-b2b-order`) | 🟡 | Przenieść do RPC w transakcji, przy zmianie danej funkcji |
| Logika | Potwierdzenie odbioru martwe (F-23); dostawa częściowa oznacza zamówienie jako `delivered`; dwa równoległe przepływy dostawy (F-17, F-18) | 🟡 | Osobne zlecenie po M1 |
| Logika | Numer partii to losowe 4 cyfry na rok (kolizje); „dziś” liczone w UTC (przesunięcie po północy czasu PL) | 🟡 | Osobne zadania |
| Kod | 204 błędy lint (`any`), martwy kod (F-24, `DriverDashboard`, `DemandView`, `OrderHistory`, `StorageLocationPanel`, `ProductionContext`) | ⚪ | Stopniowo, przy zmianach plików |
| Zależności | 16 podatności, trzy pliki lock, `caniuse-lite` 11 mies. | 🟡 | M1: jeden menedżer (npm) i `npm audit` w CI jako raport. `npm audit fix` to zadanie po M1 |
| Wydajność | Jeden chunk 1,24 MB | ⚪ | Podział tras (`lazy`) później |
| Dokumentacja | README z szablonu Lovable; `docs/prd.md`, `docs/db.md` częściowo nieaktualne | ⚪ | Adaptacja i zadanie szkieletu |

## Nie przeanalizowano

- Działanie aplikacji w przeglądarce: serwer deweloperski nie wystartował (sandbox blokuje porty),
  a agenci nie mają kont. Ocena stanu funkcji pochodzi z kodu.
- Zgodność migracji ze schematem w chmurze i lista wdrożonych edge functions: czeka na zrzut od
  właściciela (pytanie 1).

## Propozycje dla systemu

- Skill `sh-kat-baza`, do którego odwołuje się `sh-intake` (tryb adopt), nie jest zainstalowany.
- `npm ci` w sandboxie wymaga `--cache "$TMPDIR/npm-cache"`, bo `~/.npm` ma pliki roota. Warto to
  dopisać do instrukcji `sh-intake`/`toolchain`.
