# Raport z Audytu Bezpieczeństwa i Błędów

## 1. Krytyczne Luki Bezpieczeństwa (Critical)

### 🚨 Funkcja Edge: `admin-users` (Brak autoryzacji dla `bootstrap_users`)
W pliku `supabase/functions/admin-users/index.ts` znajduje się pozostawiony kod odpowiedzialny za początkowy "bootstrap" użytkowników. 
Obecnie zapytanie z akcją `bootstrap_users` **całkowicie pomija weryfikację tokenu JWT**. 
Oznacza to, że każda osoba znająca adres URL środowiska produkcyjnego tej funkcji (nawet bez logowania) może wysłać żądanie modyfikujące lub dodające użytkowników. Co więcej, kod dla instniejących kont wykonuje `updateUserById`, więc pozwala to intruzom nadpisać hasło dowolnego istniejącego administratora!
**Zalecana poprawka:** Natychmiastowe usunięcie bloku `if (action === "bootstrap_users") { ... }` z działającej funkcji (ponieważ system prawdopodobnie przypisał już role i konta) lub przynajmniej zabezpieczenie tego bloku twardym, zewnętrznym wymogiem np. sprawdzającym ukryty klucz w parametrach.

## 2. Podatności Pakietów (High / Moderate)

Skanowanie `npm audit` ujawniło **17 podatności** w zewnętrznych zależnościach projektu (3 Low, 6 Moderate, 8 High).
Główne zagrożenia dotyczą modułów pracujących pod spodem frameworka i bundlera:
- `micromatch` / `picomatch` / `anymatch` (Ataki typu ReDoS - Regular Expression Denial of Service).
- `rollup` (używany przez Vite) - wykryto lukę pozwalającą na Arbitrary File Write via Path Traversal.
- Występuje też przepełnienie stosu (Stack Overflow) w starej bibliotece `yaml`.

**Zalecana poprawka:** Należy uruchomić w terminalu komendę `npm audit fix` (lub docelowo zaaktualizować pakiety vite oraz zależności), by wyeliminować słabe punkty.

## 3. Kod Aplikacji i Dług Technologiczny (Błędy Lintowania)

Błędy statyczne nie są wprost luką umożliwiającą włamanie wprost z internetu, lecz gigantycznym "długiem technologicznym", w którym ukrywają się tzw. bugi i awarie frontendu. Linter (`eslint`) rzuca w projekcie **121 błędów**.
- **`any` typowanie (`@typescript-eslint/no-explicit-any`):** Niesamowicie powszechne nadużywanie typu `any` uciekające przed kompilatorem TS, widoczne najbardziej w nowych/przebudowanych hookach takich jak: `useLogistics`, `useB2B`, `usePosInventory`. Prowadzi to do potencjalnych crash-y w RunTime (błędy "undefined is not a function").
- **Kwestie let vs const:** Niemutowalne zmienne jak `flavorMap` powiny być określane jako `const`.

**Zalecana poprawka:** Przeprowadzenie sesji czyszczenia typów (`npm run lint -- --fix` może pomóc lokalnie, a resztę należy dokładnie otypować interfejsami).

## 4. Dobre Praktyki Zachowane w Projekcie (Logiczne + Środowiskowe)

- System RLS (Row Level Security) od strony bazy danych (pliki migracji w Supabase) jest **prawidłowo zaimplementowany**. Tabele mają liczne, dobre i restrykcyjne polisy autoryzacji (np. sprawdzanie uprawnień POS leaderów do konkretnych lokacji).
- Frontend nie przesyła przypadkowo w plaintekście niejawnych zmiennych środowiskowych z node'a - `process.env` jest prawidłowo nieużywane/odizolowane po stronie UI.

## 5. Wyniki i Poprawki z Testu Funkcjonalnego End-to-End

Analiza zachowań biznesowych poprzez ścieżki "test_funkcjonalny_calego_systemu.md" ujawniła luki logiczne. Oto rekomendowana i ostateczna kolejność zadań naprawczych (harmonogram napraw):

1. **[Zabezpieczenie Bazy] Trigger ujemnych stanów magazynowych w Mroźni (CRITICAL):**
   - Utworzenie procedury (TRIGGER) w plikach migracji SQL blokującej dodanie ruchu (`inventory_moves`), gdy suma przemieszczeń pociągnie stan na minus dla unikalnego smaku/partii (tzw. Negative Stock Race Condition zapobiegające powieleniom przez jednoczesne wezwania na auto załadowcze).
2. **[Logistyka] Odblokowanie `LEFTOVER` dla zamówień POS (HIGH):**
   - Poprawa `POSOrderResolver.tsx`, usunięcie ominięcia (`if batch_type === 'leftover'`) tak, by pracownik logistyki mógł ładować zapakowane z produkcji resztki/końcówki smakowe do wysyłki na stanowiska własne POS, co obecnie jest wadliwie zablokowane.
3. **[Produkcja] Poprawne atrybuty rzutowane przy Korektach partii (MEDIUM):**
   - Rozbudowa logiki korygującej `useUpdateBatchQuantity` w `useBatches.ts` tak, aby przy pobraniu błędu produkcyjnego i wrzucaniu nadpisu (Correction) logować nie tylko różnicę, ale przede wszystkim właściwy typ nadpisywanej partii (resztka/cała) do Ledgera, aby zapobiec uciekaniu poprawnych obliczeń na widokach raportowych mroźni.
4. **[B2B/Admin] Interfejs modyfikacji zamówień dla B2B (MEDIUM):**
   - Dostosowanie widoku po stronie Hooków `useAdminB2BOrders.ts` oraz UI Admina do opcji otwartej edycji dokładnych zamawianych ilości dla zamówień spływających z rąk klientów zewnętrznych (Admin ingeruje w wagi na potrzeby negocjacji i zatwierdza rezerwację w mniejszej/większej ilości).
5. **[Logistyka/UX] Ulepszona weryfikacja ujemnego stanu i ostrzeżeń na FrontEnd (LOW):**
   - Aktualizacja komunikacji UI powiadomień. Przy składkach na pojazd system w `LogisticsPickingQueue.ts` wylewa odpowiedni up-front alert, zanim wykona w pętli niebezpieczną metodę obcięcia zamówionych zasobów (zabezpieczenie miękkie z komunikatem błędu).

## Podsumowanie i Zalecane Kolejne Kroki
1. **PRIORYTET MAX:** Zabezpieczyć/Usunąć działanie `bootstrap_users` w `admin-users` function.
2. Wdrożyć trigger z punktu **5.1** do systemu zrządzania relacyjną bazą.
3. Zastosować poprawki frontEndowe dla w/w plików (punkt 5.2 - 5.5).
4. Systematycznie przepisywać `any` w nowym kodzie logistyki i POS do konkretnych interfejsów Typu.
