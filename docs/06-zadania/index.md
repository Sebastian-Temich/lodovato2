# Zadania

Plik wspólny. Tabelę generuje `scripts/sync-status.sh`, nie edytuj jej ręcznie.

<!-- sync-status:start -->
| Zadanie | Tytuł | Status | Iteracja | Kamień milowy | PR | CI |
|---|---|---|---|---|---|---|
| #5 | Usuń .env z repo przed upublicznieniem | done | 0 | - | #4 merged | pass |
| #7 | Szkielet: pnpm, lokalny Supabase, CI i Playwright | done | 1 | M1 Szkielet i uruchomienie lokalne | #18 merged | pass |
| #8 | Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) | done | 1 | M1 Szkielet i uruchomienie lokalne | #19 merged | pass |
| #9 | Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów | done | 2 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #20 merged | pass |
| #10 | Testy bazy: macierz RLS, RPC i triggery (pgTAP) | done | 2 | M2 Testy bezpieczeństwa | #22 merged | pass |
| #11 | Testy integracyjne: rejestracja, wywołania anon i edge functions | done | 2 | M2 Testy bezpieczeństwa | #21 merged | pass |
| #12 | E2E panelu admina (F-02..F-13) | done | 1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #23 merged | pass |
| #13 | E2E produkcji, magazynu i logistyki (F-14..F-19) | done | 2 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #24 merged | pass |
| #14 | E2E punktu sprzedaży i klienta B2B (F-20..F-26) | done | 2 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #25 merged | pass |
| #15 | Raport z testów M1 i dokumentacja wydania | done | 1 | M3 Testy funkcjonalne, weryfikacja kodu i raport | #26 merged | pass |
| #16 | Oznacz publiczny klucz anon w historii jako znany (.gitleaksignore) | done | 0 | - | #17 merged | pass |
| #31 | Usługa kont bez bootstrap_users, repo bez funkcji qa-* i dokumentacja wydania N1 | done | 1 | M4 Usługa kont bez furtki i repo bez funkcji qa-* | #32 merged | pass |
| #37 | Dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko od systemu i dokumentacja wydania N2 | done | 2 | M5 Dane firmy tylko dla kont z rolą | #38 merged | pass |
| #43 | Polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu, blokada stanu przy równoległych wydaniach i dokumentacja wydania N3 | done | 2 | M6 Polityki zapisu ról | #44 merged | pass |
| #49 | RPC SECURITY DEFINER z kontrolą wywołującego, granty bez anon i dokumentacja wydania N4 | done | 1 | M7 RPC i granty | #50 merged | pass |
| #55 | Logistyka a zamówienia B2B: polityki N5, strażnik zamówień i dokumentacja wydania N5 | done | 1 | M8 Logistyka a zamówienia B2B | #56 merged | pass |
| #61 | Dostawy i potwierdzanie odbioru: migracja N6, hooki dostaw i dokumentacja wydania N6 | done | 2 | M9 Dostawy i potwierdzanie odbioru | #62 merged | pass |
| #67 | Partie i korekty mroźni w jednej operacji z numerem z bazy | done | 2 | M10 Operacje wieloetapowe i numeracja partii | #71 merged | pass |
| #68 | Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą | done | 1 | M10 Operacje wieloetapowe i numeracja partii | #72 merged | pass |
| #69 | Potwierdzenie dostawy i odbioru w jednej operacji | done | 1 | M10 Operacje wieloetapowe i numeracja partii | #73 merged | pass |
| #70 | Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7 | done | 1 | M10 Operacje wieloetapowe i numeracja partii | #74 merged | pass |
| #79 | Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8 | done | 1 | M11 Data dziś i data dostawy w Europe/Warsaw | #80 merged | pass |
| #85 | Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9 | done | 1 | M12 Inwentaryzacja punktu | #86 merged | pass |
| #91 | Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty) | done | 2 | M13 Interfejs panelu admina, magazynu i B2B | #96 merged | pass |
| #92 | Wydanie towaru z mroźni z wybraną ilością | done | 1 | M13 Interfejs panelu admina, magazynu i B2B | #95 merged | pass |
| #93 | Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia | done | 1 | M13 Interfejs panelu admina, magazynu i B2B | #97 merged | pass |
| #94 | Karta F-13 (B-340, wariant A) i dokumentacja wydania N10 | done | 2 | M13 Interfejs panelu admina, magazynu i B2B | #98 merged | pass |
| #103 | Zależności w zakresach semver i lista podatności major (B-606) | done | 1 | M14 Zależności i lint | #108 merged | pass |
| #104 | Konkretne komunikaty odmowy zamówienia hurtowego (W-59) | done | 1 | M14 Zależności i lint | #107 merged | pass |
| #105 | Stałe i typowane zapytania do bazy, próg lint (B-607, B-608) | done | 1 | M14 Zależności i lint | #109 merged | pass |
| #106 | Dokumentacja wydania N11 | done | 1 | M14 Zależności i lint | #110 merged | pass |
| #115 | Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne) | done | 1 | M15 Dane i fundament | #127 merged | pass |
| #116 | Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e | done | 2 | M15 Dane i fundament | #128 merged | pass |
| #117 | Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy | done | 1 | M15 Dane i fundament | #129 merged | pass |
| #118 | Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji) | done | 1 | M16 Administrator i uprawnienia | #131 merged | pass |
| #119 | Panel Magazynu w designie v2 | done | 1 | M17 Panele ról | #130 merged | pass |
| #120 | Panel Produkcji w designie v2 | done | 1 | M17 Panele ról | #133 merged | pass |
| #121 | Punkt sprzedaży w designie v2 (układ dotykowy) | done | 1 | M17 Panele ról | #132 merged | pass |
| #122 | Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) | done | 1 | M16 Administrator i uprawnienia | #134 merged | pass |
| #123 | Panel Logistyki i Kierowcy w designie v2 | done | 1 | M17 Panele ról | #135 merged | pass |
| #124 | Panel Klienta B2B w designie v2 (układ dotykowy) | done | 1 | M17 Panele ról | #136 merged | pass |
| #125 | Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu | done | 1 | M16 Administrator i uprawnienia | #137 merged | pass |
| #126 | Dokumentacja wydania N12 i sprawdzenie granic całego zlecenia | done | 1 | M17 Panele ról | #138 merged | pass |
| #143 | Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP | done | 1 | M18 Błędy i uprawnienia | #156 merged | pass |
| #144 | Kolumna „W trasie” w Kompletacji logistyki | done | 1 | M18 Błędy i uprawnienia | #154 merged | pass |
| #145 | Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | done | 1 | M18 Błędy i uprawnienia | #155 merged | pass |
| #146 | Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) | done | 2 | M18 Błędy i uprawnienia | #158 merged | pass |
| #147 | Archiwizacja tras na ekranie przez RPC z kontrolą błędu | done | 1 | M18 Błędy i uprawnienia | #159 merged | pass |
| #148 | Migracja publikacji realtime dla tabel łańcucha z pgTAP | done | 1 | M19 Zmiany na żywo | #157 merged | pass |
| #149 | Odświeżanie na żywo we wszystkich panelach | done | 1 | M19 Zmiany na żywo | #161 merged | pass |
| #150 | Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) | done | 1 | M20 Test łańcucha, porządki i wydanie | #160 merged | pass |
| #151 | Test całego łańcucha z 7 panelami i naprawa wykrytych błędów | done | 2 | M20 Test łańcucha, porządki i wydanie | #162 merged | pass |
| #152 | Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e) | done | 1 | M20 Test łańcucha, porządki i wydanie | #163 merged | pass |
| #153 | Dokumentacja wydania N13 | done | 1 | M20 Test łańcucha, porządki i wydanie | #164 merged | pass |
| #167 | Ł1: stan punktu na liście lokalizacji administratora uwzględnia ruchy po inwentaryzacji | done | 1 | - | #169 merged | pass |
| #168 | Ł2: sprawdzenie wydawania zapotrzebowań punktów w Kompletacji | done | 1 | - | #170 merged | pass |
| #171 | Ł3: skompletowane zapotrzebowanie punktu widoczne w kolumnie „Do załadunku” z przydziałem kierowcy | done | 1 | - | #172 merged | pass |
| #173 | Zrzuty ekranu z każdego kroku testu łańcucha jako artefakt CI | done | 1 | - | #176 merged | pass |
| #174 | Porządki po N13 bez zmian dla użytkownika (README, martwy kod Kompletacji, niestabilny test, plan) | done | 1 | - | #177 merged | pass |
| #175 | Szkic instrukcji użytkownika dla każdej roli | done | 1 | - | #178 merged | pass |
| #179 | Błędne dane na ekranach: waga partii, rola LOGISTYKA, lider lokalizacji, nadawca dostawy, zadanie Braki, numer partii | done | 1 | - | #184 merged | pass |
| #180 | Teksty po polsku: strona 404, kalendarz daty dostawy, odmiana liczby zamówień | done | 1 | - | #182 merged | pass |
| #181 | Potwierdzenia przed nieodwracalnymi akcjami, ekran awarii i statusy dostaw po polsku | done | 1 | - | #183 merged | pass |
| #185 | Poprawki po teście lokalnym (pojemność, lider, Konfig. POS na żywo) | done | 1 | - | #186 merged | pass |
| #190 | Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP | done | 1 | M21 Miejsce punktu i nawigacja | #195 merged | pass |
| #191 | Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy | done | 2 | M21 Miejsce punktu i nawigacja | #196 merged | pass |
| #192 | Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce | done | 1 | M21 Miejsce punktu i nawigacja | #197 merged | pass |
| #193 | Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków | done | 1 | M22 Mapa punktów i wydanie | #198 merged | pass |
| #194 | Dokumentacja wydania N14 | done | 1 | M22 Mapa punktów i wydanie | #199 merged | pass |
| #205 | „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem | done | 1 | M23 Instrukcja w aplikacji i zrzuty | #210 merged | pass |
| #206 | Automat zrzutów ekranu w CI (projekt Playwright zrzuty, workflow) i pierwsze zrzuty | done | 1 | M23 Instrukcja w aplikacji i zrzuty | #211 merged | pass |
| #207 | Dokumentacja techniczna stanu aplikacji po N1–N15 | done | 1 | M24 Dokumentacja użytkowa, techniczna i wydanie | #212 merged | pass |
| #208 | Dokumentacja użytkowa ról ze zrzutami i test pokrycia | done | 1 | M24 Dokumentacja użytkowa, techniczna i wydanie | #213 merged | pass |
| #209 | Dokumentacja wydania N15 | done | 1 | M24 Dokumentacja użytkowa, techniczna i wydanie | #214 merged | pass |
| #220 | Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień | done | 2 | M25 Dostawa B2B i przyciski | #227 merged | pass |
| #221 | Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki | done | 1 | M25 Dostawa B2B i przyciski | #226 merged | fail |
| #222 | Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu | done | 1 | M25 Dostawa B2B i przyciski | #232 merged | pass |
| #223 | Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca | done | 1 | M26 Wspólny panel logistyki i kolumna Dostarczone | #231 merged | pass |
| #224 | Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki | done | 1 | M26 Wspólny panel logistyki i kolumna Dostarczone | #235 merged | pass |
| #225 | Instrukcje ról, zrzuty i dokumentacja wydania N16 | done | 1 | M26 Wspólny panel logistyki i kolumna Dostarczone | #236 merged | pass |
| #230 | „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie | done | 1 | M26 Wspólny panel logistyki i kolumna Dostarczone | #234 merged | pass |
| #242 | Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja | done | 1 | M27 Jedna rola, tablica i menu B2B | #248 merged | pass |
| #243 | Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok | done | 1 | M27 Jedna rola, tablica i menu B2B | #246 merged | pass |
| #244 | Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu | done | 1 | M27 Jedna rola, tablica i menu B2B | #247 merged | pass |
| #245 | Instrukcje, zrzuty i dokumentacja wydania N17 | done | 1 | M27 Jedna rola, tablica i menu B2B | #252 merged | pass |
| #250 | Tablica logistyki na całą szerokość ekranu | done | 1 | M27 Jedna rola, tablica i menu B2B | #251 merged | pass |
| #255 | Menu punktu sprzedaży bez „Więcej”: wszystkie pozycje w pasku i w szynie | done | 1 | M27 Jedna rola, tablica i menu B2B | #256 merged | pass |
| #260 | Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | done | 1 | M28 Hasła i konta | #265 merged | pass |
| #261 | Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions | done | 1 | M28 Hasła i konta | #266 merged | pass |
| #262 | Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila | done | 2 | M28 Hasła i konta | #267 merged | pass |
| #263 | „Zmień hasło” obok „Wyloguj” w każdym panelu | done | 1 | M28 Hasła i konta | #268 merged | pass |
| #264 | Instrukcje, zrzuty i dokumentacja wydania N18 | done | 1 | M28 Hasła i konta | #269 merged | pass |
| #272 | Licznik dostaw w drodze na „Dostawy” klienta B2B | done | 1 | - | #273 merged | pass |
| #274 | Adres bazy produkcyjnej w kodzie dla buildów Lovable | done | 1 | - | #276 merged | pass |
| #277 | Instrukcja: do czego służą klasyki w Konfig. POS | done | 1 | - | #278 merged | pass |
<!-- sync-status:end -->

## Mapa zadań z planu

Sekcję uzupełnia `shctl task create`: ID z pliku YAML i numer issue.

<!-- shctl:mapa:start -->
| ID | Issue | Tytuł | Zależności |
|---|---|---|---|
| P-01 | #5 | Usuń .env z repo przed upublicznieniem | - |
| T1 | #7 | Szkielet: pnpm, lokalny Supabase, CI i Playwright | - |
| T2 | #8 | Baza testowa: seed syntetyczny i logowanie każdej roli (F-01) | #7 |
| T8 | #9 | Weryfikacja kodu: lint, typy, zależności, znane błędy i wątki z rozmów | #7 |
| T3 | #10 | Testy bazy: macierz RLS, RPC i triggery (pgTAP) | #8 |
| T4 | #11 | Testy integracyjne: rejestracja, wywołania anon i edge functions | #8 |
| T5 | #12 | E2E panelu admina (F-02..F-13) | #8 |
| T6 | #13 | E2E produkcji, magazynu i logistyki (F-14..F-19) | #8 |
| T7 | #14 | E2E punktu sprzedaży i klienta B2B (F-20..F-26) | #8 |
| T9 | #15 | Raport z testów M1 i dokumentacja wydania | #7, #8, #10, #11, #12, #13, #14, #9 |
| P-02 | #16 | Oznacz publiczny klucz anon w historii jako znany (.gitleaksignore) | - |
| T10 | #31 | Usługa kont bez bootstrap_users, repo bez funkcji qa-* i dokumentacja wydania N1 | - |
| T11 | #37 | Dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko od systemu i dokumentacja wydania N2 | - |
| T12 | #43 | Polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu, blokada stanu przy równoległych wydaniach i dokumentacja wydania N3 | - |
| T13 | #49 | RPC SECURITY DEFINER z kontrolą wywołującego, granty bez anon i dokumentacja wydania N4 | - |
| T14 | #55 | Logistyka a zamówienia B2B: polityki N5, strażnik zamówień i dokumentacja wydania N5 | - |
| T15 | #61 | Dostawy i potwierdzanie odbioru: migracja N6, hooki dostaw i dokumentacja wydania N6 | - |
| T16 | #67 | Partie i korekty mroźni w jednej operacji z numerem z bazy | - |
| T17 | #68 | Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą | #67 |
| T18 | #69 | Potwierdzenie dostawy i odbioru w jednej operacji | #68 |
| T19 | #70 | Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7 | #69 |
| T20 | #79 | Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8 | - |
| T21 | #85 | Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9 | - |
| T22 | #91 | Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty) | - |
| T24 | #92 | Wydanie towaru z mroźni z wybraną ilością | - |
| T23 | #93 | Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia | #91 |
| T25 | #94 | Karta F-13 (B-340, wariant A) i dokumentacja wydania N10 | #91, #93, #92 |
| T26 | #103 | Zależności w zakresach semver i lista podatności major (B-606) | - |
| T28 | #104 | Konkretne komunikaty odmowy zamówienia hurtowego (W-59) | - |
| T27 | #105 | Stałe i typowane zapytania do bazy, próg lint (B-607, B-608) | #103, #104 |
| T29 | #106 | Dokumentacja wydania N11 | #103, #105, #104 |
| T30 | #115 | Migracja numeru zamówienia B2B (kolumna, trigger, numery wsteczne) | - |
| T32 | #116 | Fundament v2: czcionka, tokeny, rejestr widoków, hook roli, układy i nawigacja e2e | - |
| T31 | #117 | Numer zamówienia B2B na ekranach klienta, administratora, logistyki i kierowcy | #115 |
| T34 | #118 | Migracja matrycy uprawnień do widoków (tabele, historia, funkcje zapisu i wersji) | #115, #116 |
| T36 | #119 | Panel Magazynu w designie v2 | #116 |
| T38 | #120 | Panel Produkcji w designie v2 | #116 |
| T39 | #121 | Punkt sprzedaży w designie v2 (układ dotykowy) | #116 |
| T33 | #122 | Panel Administratora i Prezesa w designie v2 (menu w grupach, Pulpit „Wymaga uwagi”) | #117, #116 |
| T37 | #123 | Panel Logistyki i Kierowcy w designie v2 | #117, #116 |
| T40 | #124 | Panel Klienta B2B w designie v2 (układ dotykowy) | #117, #116 |
| T35 | #125 | Ekran Uprawnienia i egzekwowanie matrycy w menu, trasach i po logowaniu | #122, #118, #119 |
| T41 | #126 | Dokumentacja wydania N12 i sprawdzenie granic całego zlecenia | #115, #117, #116, #122, #118, #125, #119, #123, #120, #121, #124 |
| T42 | #143 | Migracja uprawnień N13 (archiwizacja przez RPC, kierownik punktu, magazyn) z pgTAP | - |
| T44 | #144 | Kolumna „W trasie” w Kompletacji logistyki | - |
| T45 | #145 | Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | - |
| T46 | #146 | Drobne błędy produkcji, punktu, menu i wyszukiwania smaku (B5, B6, B7, B9, B10) | - |
| T43 | #147 | Archiwizacja tras na ekranie przez RPC z kontrolą błędu | #143 |
| T47 | #148 | Migracja publikacji realtime dla tabel łańcucha z pgTAP | #143 |
| T48 | #149 | Odświeżanie na żywo we wszystkich panelach | #148, #144, #145, #146 |
| T51 | #150 | Porządki bazy i repo (contract funkcji inwentaryzacji, polityki profiles, indeksy, konfiguracja) | #148, #143 |
| T49 | #151 | Test całego łańcucha z 7 panelami i naprawa wykrytych błędów | #147, #144, #149 |
| T50 | #152 | Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, e2e) | #151 |
| T52 | #153 | Dokumentacja wydania N13 | #143, #147, #144, #145, #146, #148, #149, #151, #152, #150 |
| S-20261209-stan-lokalizacji | #167 | Ł1: stan punktu na liście lokalizacji administratora uwzględnia ruchy po inwentaryzacji | - |
| S-20261209-wydanie-zapotrzebowan | #168 | Ł2: sprawdzenie wydawania zapotrzebowań punktów w Kompletacji | - |
| S-20261209-zapotrzebowanie-do-zaladunku | #171 | Ł3: skompletowane zapotrzebowanie punktu widoczne w kolumnie „Do załadunku” z przydziałem kierowcy | - |
| S-20261210-zrzuty-lancucha | #173 | Zrzuty ekranu z każdego kroku testu łańcucha jako artefakt CI | - |
| S-20261210-porzadki-po-n13 | #174 | Porządki po N13 bez zmian dla użytkownika (README, martwy kod Kompletacji, niestabilny test, plan) | - |
| S-20261210-instrukcja-uzytkownika | #175 | Szkic instrukcji użytkownika dla każdej roli | - |
| S-20261210-dane-na-ekranach | #179 | Błędne dane na ekranach: waga partii, rola LOGISTYKA, lider lokalizacji, nadawca dostawy, zadanie Braki, numer partii | - |
| S-20261210-teksty-po-polsku | #180 | Teksty po polsku: strona 404, kalendarz daty dostawy, odmiana liczby zamówień | - |
| S-20261210-potwierdzenia-i-awarie | #181 | Potwierdzenia przed nieodwracalnymi akcjami, ekran awarii i statusy dostaw po polsku | - |
| S-20261214-poprawki-po-tescie | #185 | Poprawki po teście lokalnym (pojemność, lider, Konfig. POS na żywo) | - |
| T53 | #190 | Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP | - |
| T54 | #191 | Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy | #190 |
| T55 | #192 | Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce | #191 |
| T56 | #193 | Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków | #191, #192 |
| T57 | #194 | Dokumentacja wydania N14 | #190, #191, #192, #193 |
| T58 | #205 | „Instrukcja” w menu każdej roli: rejestr poza matrycą, nawigacja, strona z rendererem i przełącznikiem | - |
| T59 | #206 | Automat zrzutów ekranu w CI (projekt Playwright zrzuty, workflow) i pierwsze zrzuty | #205 |
| T61 | #207 | Dokumentacja techniczna stanu aplikacji po N1–N15 | #205 |
| T60 | #208 | Dokumentacja użytkowa ról ze zrzutami i test pokrycia | #206 |
| T62 | #209 | Dokumentacja wydania N15 | #205, #206, #208, #207 |
| T63 | #220 | Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień | - |
| T65 | #221 | Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki | - |
| T64 | #222 | Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu | #220, #221 |
| T66 | #223 | Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca | #220 |
| T67 | #224 | Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki | #222, #221, #230 |
| T68 | #225 | Instrukcje ról, zrzuty i dokumentacja wydania N16 | #220, #222, #221, #223, #230, #224 |
| T66.1 | #230 | „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie | #222, #223 |
| T69 | #242 | Jedna rola administratora: migracja ceo → admin, blokada roli prezes, ekrany i instrukcja | - |
| T70 | #243 | Tablica logistyki w jednym rzędzie: pięć kolumn min 280 px z przewijaniem w bok | - |
| T71 | #244 | Menu klienta B2B bez „Więcej”: sześć pozycji w pasku i w menu | - |
| T72 | #245 | Instrukcje, zrzuty i dokumentacja wydania N17 | #242, #243, #244 |
| T73 | #250 | Tablica logistyki na całą szerokość ekranu | - |
| T74 | #255 | Menu punktu sprzedaży bez „Więcej”: wszystkie pozycje w pasku i w szynie | - |
| T75 | #260 | Hasło tymczasowe i blokada w bazie, rejestracja wyłączona | - |
| T76 | #261 | Konta i reset hasła przez administratora: Wygeneruj, zasada hasła, blokada edge functions | #260 |
| T77 | #262 | Logowanie bez rejestracji, „Ustaw własne hasło” i „Zapomniałeś hasła?” bez e-maila | #261 |
| T78 | #263 | „Zmień hasło” obok „Wyloguj” w każdym panelu | #262 |
| T79 | #264 | Instrukcje, zrzuty i dokumentacja wydania N18 | #260, #261, #262, #263 |
| S-20261223-licznik-dostaw-b2b | #272 | Licznik dostaw w drodze na „Dostawy” klienta B2B | - |
| S-20261226-baza-produkcyjna | #274 | Adres bazy produkcyjnej w kodzie dla buildów Lovable | - |
| S-20261226-instrukcja-klasyki | #277 | Instrukcja: do czego służą klasyki w Konfig. POS | - |
<!-- shctl:mapa:end -->
