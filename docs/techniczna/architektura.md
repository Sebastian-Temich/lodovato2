# Architektura

[Spis treści](README.md)

## Obraz całości

```mermaid
flowchart LR
  U["Przeglądarka: SPA (React, Vite)"]
  subgraph S["Supabase"]
    A["Auth"]
    P["Data API (PostgREST)"]
    R["Realtime"]
    F["Edge functions (Deno)"]
    D[("Postgres: RLS, funkcje, triggery")]
  end
  O["OpenStreetMap: kafelki i Nominatim"]
  U -- logowanie --> A
  U -- "zapytania i RPC z tokenem użytkownika" --> P
  U -- "sygnał o zmianie" --> R
  U -- "konta, zmiana hasła, edycja zamówienia B2B" --> F
  U -- "mapa, wyszukanie adresu" --> O
  P --> D
  R --> D
  F --> D
  A --> D
```

Nie ma własnego serwera aplikacji. Reguły dostępu i operacje na kilku tabelach naraz są w bazie, więc
obowiązują niezależnie od ekranu, z którego przychodzi zapis.

## Stack

| Warstwa | Technologia |
|---|---|
| Frontend | React 18, TypeScript, Vite 5, React Router 6 |
| Wygląd | shadcn/ui, Tailwind CSS 3, czcionka Inter z repo (`src/assets/fonts/`) |
| Dane w przeglądarce | TanStack Query 5, `@supabase/supabase-js` 2 |
| Mapy | Leaflet i react-leaflet |
| Backend | Supabase: Postgres, Auth, Realtime, edge functions w Deno |
| Testy | Vitest, Playwright, pgTAP |
| Pakiety | pnpm, wersja w polu `packageManager` pliku `package.json` |

Dokładne wersje podają `package.json` i `pnpm-lock.yaml`.

## Katalogi

| Ścieżka | Zawartość |
|---|---|
| `src/pages/` | Strony: logowanie, „Ustaw własne hasło”, oczekiwanie na rolę, sześć paneli |
| `src/components/<panel>/` | Widoki paneli: `admin`, `production`, `warehouse`, `logistics`, `driver`, `pos`, `b2b` |
| `src/components/uklad/` | Układy paneli (menu boczne, dolny pasek, „Więcej”). `UkladDotykowy` ma parametr `limitPozycji` (klient B2B: 6, punkt sprzedaży: wszystkie 8, oba bez „Więcej”; N17, T74), `UkladBiurowy` przekazuje `pelnaSzerokosc` do `DashboardLayout` |
| `src/components/DashboardLayout.tsx` | Nagłówek i obszar treści paneli biurowych; treść w `container` (maks. 1400 px), a z `pelnaSzerokosc` na całą szerokość okna. Od N17 włącza go tylko widok `logistyka.kompletacja` (`LogisticsDashboard.tsx`) |
| `src/components/mapa/` | Wspólny moduł mapy ([Mapy](mapy.md)) |
| `src/components/instrukcja/` | Strona „Instrukcja” ([Role i matryca](role-i-matryca.md)) |
| `src/components/konto/` | Przycisk i okno „Zmień hasło” (N18), w nagłówku każdego panelu i na `/brak-widokow` |
| `src/components/ui/` | Komponenty shadcn/ui |
| `src/hooks/` | Odczyt i zapis danych: zapytania, mutacje, wywołania RPC |
| `src/lib/` | Logika bez interfejsu: rejestr widoków, mapa zmian na żywo, daty, renderer Markdown, zasada hasła (`haslo.ts`) |
| `src/contexts/AuthContext.tsx` | Sesja, stan hasła, profil i rola zalogowanej osoby |
| `src/integrations/supabase/` | Klient Supabase i typy bazy |
| `supabase/migrations/` | Schemat bazy ([Migracje](migracje.md)) |
| `supabase/functions/` | Edge functions ([Funkcje brzegowe](funkcje-brzegowe.md)) |
| `supabase/tests/`, `supabase/seed.sql` | Testy pgTAP i syntetyczne dane lokalne |
| `tests/`, `e2e/` | Testy jednostkowe, integracyjne i end-to-end ([Testy i CI](testy-i-ci.md)) |
| `docs/` | Dokumentacja i dokumenty procesu |

## Trasy

| Trasa | Strona | Dostęp |
|---|---|---|
| `/` | Przekierowanie na `/login` | Publiczny |
| `/login` | Logowanie i informacja „Zapomniałeś hasła?”; bez rejestracji (N18) | Publiczny |
| `/ustaw-haslo` | „Ustaw własne hasło” (N18) | Konto z hasłem tymczasowym; `StrazHasla` w `src/App.tsx` kieruje je tu z każdej innej trasy |
| `/oczekiwanie` | Konto bez przypisanej roli | Publiczny |
| `/brak-widokow` | Rola bez włączonych widoków | Publiczny |
| `/admin`, `/production`, `/warehouse`, `/logistics`, `/pos`, `/b2b` | Panele | `ProtectedRoute` z kluczem panelu |

Widok w panelu wybiera parametr `?widok=`, np. `/logistics?widok=trasy`. Brak albo nieznana wartość
otwiera pierwszy dostępny widok. Trasy definiuje `src/App.tsx`, a widoki `src/lib/widoki.ts`.

## Logowanie i wejście do panelu

1. `AuthContext` loguje przez Supabase Auth i pyta bazę o stan hasła (RPC `stan_mojego_hasla`).
2. Konto z hasłem tymczasowym trafia na `/ustaw-haslo` i nie wychodzi stamtąd, dopóki nie ustawi własnego
   hasła ([niżej](#hasła-i-konta-n18)).
3. `AuthContext` czyta profil (`profiles`) i rolę (`user_roles`). Konto bez roli trafia na `/oczekiwanie`.
4. `MatrycaWidokowProvider` czyta matrycę uprawnień roli.
5. `sciezkaStartowa` (`src/types/auth.ts`) wskazuje pierwszy włączony widok roli.
6. `ProtectedRoute` wpuszcza do panelu, gdy rola ma w nim co najmniej jeden włączony widok z matrycy.
   W przeciwnym razie przekierowuje na ścieżkę startową.

Ukrycie widoku w menu nie jest zabezpieczeniem danych. Dostęp do danych wyznacza RLS.

Od N17 rola `ceo` nie ma panelu w rejestrze widoków: konto z tą rolą (tylko na bazie bez migracji N17)
trafiłoby na `/brak-widokow`. Migracja N17 zamienia takie konta na `admin`
([Role i matryca](role-i-matryca.md#jedna-rola-administratora-n17)).

### Hasła i konta (N18)

Powody i odrzucone warianty: [ADR-043](../04-plan/adr/ADR-043-hasla-i-konta-n18.md).

| Zdarzenie | Co się dzieje |
|---|---|
| Nowe konto | Tylko administrator, przez `admin-users`: zgoda na adres, konto, rola. Hasło jest tymczasowe. `signUp` z pominięciem aplikacji odrzuca wyzwalacz bazy |
| Pierwsze logowanie | `/ustaw-haslo` wysyła nowe hasło do `konto-haslo`, a potem aplikacja loguje się nim od nowa |
| „Zmień hasło” | Ta sama funkcja `konto-haslo`, z obecnym hasłem. To urządzenie loguje się od nowa, inne tracą dostęp do danych od razu |
| „Resetuj” | `admin-users` oznacza hasło jako tymczasowe, zmienia je i usuwa sesje konta. Otwarty panel pracownika pokazuje puste dane, a po odświeżeniu ekran logowania |
| „Zapomniałeś hasła?” | Sama informacja o kontakcie z administratorem, bez wywołania serwera i bez e-maila |

Ekran jest tylko wygodą. Dostęp do danych odbiera baza ([Blokada sesji](baza-i-rls.md#blokada-sesji-n18)), więc
konto z hasłem tymczasowym nie przeczyta danych także z pominięciem aplikacji. Funkcje serwera opisują
[Funkcje brzegowe](funkcje-brzegowe.md).

### Tablica „Kompletacja” (N17)

`LogisticsPickingQueue.tsx` układa pięć kolumn w jednym rzędzie: kontener `role="region"` „Tablica
zamówień” z `tabIndex=0` i `overflow-x-auto`, siatka `grid-flow-col`, kolumny `minmax(280px, 1fr)` od 768 px,
a poniżej `85vw` z przyciąganiem (`snap-x`). Widok ma treść na całą szerokość okna (`pelnaSzerokosc`), więc
kolumny mieszczą się bez przewijania od ok. 1720 px okna (5 × 280 px + 4 odstępy po 12 px + menu 232 px +
marginesy 32 px); w węższym oknie kontener przewija się w bok, a nagłówek i menu zostają na miejscu
([ADR-042](../04-plan/adr/ADR-042-menu-b2b-i-tablica-w-jednym-rzedzie-n17.md)).

## Odczyt i zapis danych

- **Odczyt**: hook w `src/hooks/` wysyła zapytanie przez klienta Supabase z tokenem użytkownika, a RLS
  ogranicza wiersze. TanStack Query trzyma wynik w pamięci (dane świeże przez 5 minut, usuwane po 30,
  do 3 ponowień).
- **Odświeżanie**: zmiana w bazie unieważnia powiązane zapytania ([Zmiany na żywo](zmiany-na-zywo.md)).
- **Zapis prosty**: `insert` albo `update` wprost na tabeli, pod kontrolą RLS i triggerów.
- **Zapis wieloetapowy**: jedno wywołanie funkcji bazy (RPC), całość w jednej transakcji, np. wydanie z
  mroźni, załadunek z kierowcą albo potwierdzenie dostawy przez odbiorcę ([ADR-022](../04-plan/adr/ADR-022-operacje-wieloetapowe-w-funkcjach-bazy-n7.md)).

### Zapis zapasowy na starej bazie

Obecna baza w chmurze nie ma nowych funkcji. Część hooków rozpoznaje więc błąd `PGRST202` (funkcji nie
ma) i zapisuje krok po kroku starym sposobem. Każdy inny błąd kończy operację bez zapisu zapasowego.
Po przejściu na nową bazę ten kod jest zbędny i można go usunąć osobnym zadaniem
([ADR-024](../04-plan/adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md)).

Operacje N16 nie mają zapisu zapasowego: „Załaduj” zamówienia B2B woła tylko `zaladuj_z_kierowca`, a
potwierdzenie odbiorcy tylko `potwierdz_dostawe_odbiorcy` (albo `potwierdz_odbior` dla przystanku sprzed
N16). Na bazie bez migracji N16 te dwie operacje kończą się błędem, dlatego wydanie N16 wymaga migracji w
bazie docelowej ([ADR-039](../04-plan/adr/ADR-039-dostawe-potwierdza-odbiorca-n16.md)).

## Główny łańcuch pracy

1. Produkcja rejestruje partię: ruch `production` do mroźni centralnej, numer partii nadaje baza.
2. Klient B2B składa zamówienie, a punkt wysyła inwentaryzację, z której powstaje zapotrzebowanie.
3. Logistyk albo kierowca (od N16 te same uprawnienia) kompletuje zamówienie i ładuje je na auto wybranego
   kierowcy: `zaladuj_z_kierowca` w jednej transakcji zapisuje ruch z mroźni na auto, zlecenie
   (`transfer_orders`) i przystanek (`delivery_points` z `truck_id`). Zapotrzebowanie punktu idzie przez
   `skompletuj_zapotrzebowanie` i `przypisz_trase`.
4. Kierowca wydaje towar. Nie zapisuje dostawy.
5. Odbiorca (klient B2B albo kierownik punktu) potwierdza dostawę przez `potwierdz_dostawe_odbiorcy`: ruch
   `delivery` z auta do odbiorcy, przystanek i zamówienie albo zapotrzebowanie `delivered`
   ([ADR-039](../04-plan/adr/ADR-039-dostawe-potwierdza-odbiorca-n16.md)).

Stan magazynu to suma ruchów w `inventory_moves`, nie osobna kolumna z ilością. Ruch, który zszedłby
poniżej zera, odrzuca trigger.

Cały łańcuch sprawdza test `e2e/lancuch/lancuch.spec.ts`.

## Zasady przekrojowe

- **Daty**: dzień roboczy liczony w strefie `Europe/Warsaw`, w przeglądarce przez
  `src/lib/dataLokalna.ts` ([ADR-025](../04-plan/adr/ADR-025-data-lokalna-europe-warsaw-na-ekranie-n8.md)).
- **Numery**: numer partii (`RRRRMMDD-smak-NN`) i numer zamówienia B2B nadaje baza
  ([ADR-023](../04-plan/adr/ADR-023-numer-partii-nadawany-w-bazie-n7.md),
  [ADR-030](../04-plan/adr/ADR-030-numer-zamowienia-b2b.md)).
- **Błędy renderowania**: łapie je `GranicaBledow`, osobna dla aplikacji i dla układu panelu.
- **Wygląd**: kolory i odstępy z tokenów w `src/index.css` i `tailwind.config.ts`
  ([ADR-032](../04-plan/adr/ADR-032-design-v2-fundament-i-uklady.md)).
- **Archiwizacja**: rekordów się nie kasuje, tylko archiwizuje przez RPC `archiwizuj_rekord`
  ([ADR-034](../04-plan/adr/ADR-034-uprawnienia-n13.md)).
