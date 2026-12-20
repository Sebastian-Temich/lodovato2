# Specyfikacja: N17 Poprawki przed produkcją

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-20T21:11Z.

## Cel i kontekst

Właściciel przetestował aplikację lokalnie po wydaniu N16 (stan obecny: specyfikacje i karty w
`docs/cykle/*/00-intake/`, ostatni cykl `docs/cykle/M17-n16-dostawy-logistyka/`, matryca widoków z N12,
układy z N12 i N15). Przed produkcją zgłosił:

1. administrator i prezes to te same osoby: ma zostać jedna rola Administrator, którą może mieć wiele
   kont;
2. tablica logistyki wyświetla się w dwóch rzędach albo jest za mała do odczytu;
3. klient B2B ma „Więcej” w menu na telefonie i na komputerze, a ma mieć wszystkie pozycje w menu
   głównym;
4. przypisanie pracowników do punktu: zostaje dzisiejszy lider punktu (bez zmian).

Stan w kodzie (przegląd 2026-12-20): baza traktuje prezesa jak administratora (pomocnik
`is_admin_or_ceo`), różnica jest w matrycy widoków, ekranie „Uprawnienia” i liście ról; tablica ma 5
kolumn w jednym rzędzie dopiero od 1536 px; menu klienta ma 6 pozycji przy limicie 5.

Rezultat: prostszy model ról, czytelna tablica na każdym ekranie i pełne menu klienta B2B, ostatnie
poprawki przed produkcją robioną razem z właścicielem.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Administrator (także dawni prezesi) | Jedna rola z pełnym dostępem dla kilku osób | Wszystkie widoki i czynności, w tym „Uprawnienia” |
| Logistyk, kierowca | Czytelna tablica na laptopie, monitorze i telefonie | Bez zmian |
| Klient B2B | Wszystkie widoki jednym kliknięciem | Bez zmian |
| Pozostałe role | Bez zmian | Bez zmian |

## Zakres

W zakresie:

- W-89: jedna rola administratora (migracja kont prezesa, lista ról, „Uprawnienia”, instrukcja);
- W-90: tablica logistyki zawsze w jednym rzędzie z przewijaniem w bok;
- W-91: menu klienta B2B z sześcioma pozycjami, bez „Więcej”;
- aktualizacja instrukcji ról i zrzutów (`docs/uzytkownik/`, workflow zrzutów z N15) oraz dokumentacji
  technicznej;
- odnośniki wiersza N16 w `docs/techniczna/README.md` po przeniesieniu do archiwum cyklu (zrobione w PR
  tej specyfikacji, bez zadania w planie).

Poza zakresem:

- pracownicy punktu sprzedaży poza liderem (decyzja właściciela 2026-12-20);
- dodawanie widoków do ról (odłożone do akceptacji klienta, decyzja 2026-12-14);
- menu punktu sprzedaży i paneli biurowych, zwijanie kolumny „Dostarczone”;
- nowe role i zmiana uprawnień innych ról;
- produkcja, staging, publikacja w Lovable.

## Wymagania

### W-89: Jedna rola administratora (musi)

Jako właściciel chcę jednej roli Administrator dla wszystkich osób zarządzających, aby nie utrzymywać
dwóch ról dla tych samych osób.

- Given konto z rolą prezesa, when wdrożenie N17 się wykona, then konto ma rolę Administrator i widzi
  „Uprawnienia”.
- Given administrator w „Użytkownikach”, when wybiera rolę, then nie ma Prezesa, a Administratora może
  nadać wielu kontom.
- Given ekran „Uprawnienia”, when administrator go otwiera, then nie ma kolumny Prezes.

### W-90: Tablica logistyki w jednym rzędzie (musi)

Jako logistyk albo kierowca chcę widzieć wszystkie kolumny tablicy w jednym rzędzie i czytelne karty, aby
pracować na każdym ekranie.

- Given tablica, when otwarta na telefonie, laptopie i szerokim monitorze, then pięć kolumn jest w
  jednym rzędzie o tej samej szerokości.
- Given okno węższe niż pięć kolumn, when użytkownik przesuwa tablicę, then widzi kolejne kolumny, a
  menu i nagłówek zostają na miejscu.

### W-91: Menu klienta B2B bez „Więcej” (musi)

Jako klient B2B chcę mieć wszystkie widoki w menu, aby otwierać „Dostawy” i „Instrukcję” jednym
kliknięciem.

- Given klient B2B na telefonie albo komputerze, when otwiera panel, then menu ma Start, Katalog,
  Koszyk, Zamówienia, Dostawy i Instrukcję, bez „Więcej”.
- Given punkt sprzedaży, when otwiera panel na telefonie, then menu jest jak dziś.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-89 | `funkcje/W-89.md` | pelna (uprawnienia, migracja ról) | Panel administratora designu v2 (N12), bez nowych ekranów |
| W-90 | `funkcje/W-90.md` | skrocona | Kanban logistyki designu v2 (`LogisticsV2.jsx`) z kolumną „Dostarczone” (N16) |
| W-91 | `funkcje/W-91.md` | skrocona | Panel klienta B2B designu v2 (`B2BV2.jsx`), pasek W-68 |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. N17 nie potrzebuje nowych kont,
kluczy ani materiałów (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Web (przejęta SPA z Lovable, backend Supabase), bez zmian.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest (lista ról, „Uprawnienia”, układy menu i tablicy), pgTAP (migracja ról, testy pozytywne i negatywne dostępu), test integracyjny edge function `admin-users`, Playwright 1.61.1 chromium + webkit (tablica i menu na kilku szerokościach, dwa konta administratora) |
| Dodatkowe punkty DoD | Testy uprawnień pozytywne i negatywne; migracje zgodne wstecz; seed i fikstury bez roli prezesa; zrzuty instrukcji odświeżone w CI |
| Ograniczenia runnera | Przeglądarki nie startują w sandboxie: E2E i zrzuty tylko w CI |
| Kroki ręczne właściciela | Brak; odbiór kamienia i test lokalny; przy produkcji migracja zamienia konta prezesa |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt bez zmian: migracja SQL ról, zmiany w istniejących komponentach React i edge function `admin-users`, klasy Tailwind, bez nowych zależności | Ten sam wzór co N12–N16 |
| Alternatywa | Zostawić rolę prezesa w bazie i ukryć ją tylko w aplikacji | Szybsze, ale dwie role dalej istnieją w danych i uprawnieniach, a właściciel chce jednej roli |

## Hosting

Bez zmian (`docs/konfiguracja.md`, pole `hosting`).

## Design

Wszystkie ekrany są w designie v2 (N12, `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`).
Właściciel niczego nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Akceptacja specyfikacji i planu, odbiór kamienia M27.
- Brak kont, kluczy, publikacji. Przy produkcji (osobny krok z właścicielem) migracja N17 zamienia konta
  prezesa na administratorów.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | ADR w 04-plan: jedna rola administratora. Wiadomo: konta `ceo` → `admin`, nikt nie nadaje `ceo`, administrator ma pełny dostęp, inne role bez zmian. Plan rozstrzyga: los wartości `ceo` w typie roli i pomocnika `is_admin_or_ceo` (expand/contract), blokada nadania `ceo` w bazie i w `admin-users`, par `ceo` w matrycy, testy pozytywne i negatywne |
| Płatności | nie | — |
| Dane osobowe | nie | Konta i dane logowania bez zmian; zmienia się tylko rola |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | ADR w 04-plan: migracja ról zgodna wstecz. Wiadomo: zamiana `ceo` → `admin` w `user_roles` bez duplikatów, bez usuwania kont; stara wersja aplikacji działa, bo rola `admin` istniała. Plan rozstrzyga: kształt migracji, kolejność z kodem, test `supabase db reset` od zera, seed i fikstury |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | — |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | ok. 4: rola administratora (migracja, edge function, ekrany, seed i fikstury), tablica w jednym rzędzie, menu B2B, dokumentacja wydania z instrukcjami i zrzutami |
| Czas kalendarzowy | 1–2 dni |
| Czas właściciela | ok. 1 h (akceptacje, odbiór, test lokalny) |

## Tryb procesu

Tryb M: zmiana ról i uprawnień (RLS, migracja ról) i więcej niż 3 zadania. Zlecono 2026-12-20T21:11Z
(UTC).

## Do potwierdzenia

Odpowiedzi właściciela na brief (2026-12-20, `docs/decyzje.md`) są w kartach jako ustalenia. Założenia
bez pytania:

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| Z1 | W-89 | Ustawienia matrycy zapisane dla Prezesa | Znikają z ekranu razem z kolumną; w bazie zostają do kolejnego wydania bez wpływu na dostęp | luka bez pytania |
| Z2 | W-89 | Historia zmian z nazwą roli Prezes sprzed N17 | Zostaje bez zmian | luka bez pytania |
| Z3 | W-90 | Szerokość kolumny | Najmniej 280 px, na szerokim ekranie równo rozciągnięte na całą szerokość; na telefonie 85% szerokości ekranu | potwierdzone przez właściciela przy akceptacji (2026-12-20) |
| Z4 | W-90 | Przesuwanie na telefonie | Kolumna przyskakuje do krawędzi ekranu | luka bez pytania |
| Z5 | W-91 | Etykiety przy sześciu pozycjach na telefonie | Pełne etykiety, zawijane do dwóch linii, bez skrótów | luka bez pytania |
