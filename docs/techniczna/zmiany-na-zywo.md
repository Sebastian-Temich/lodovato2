# Zmiany na żywo

[Spis treści](README.md)

Gdy jedna osoba zapisze zmianę, otwarte panele innych osób odświeżają się same. Służy do tego Supabase
Realtime (Postgres Changes).

## Jak to działa

1. Baza publikuje zmiany tabel z publikacji `supabase_realtime`.
2. Hook `src/hooks/useOdswiezanieNaZywo.ts`, montowany raz w `DashboardLayout.tsx`, otwiera jeden kanał
   na zalogowaną sesję.
3. Zdarzenia z 300 ms są łączone, więc seria zmian daje jedno odświeżenie.
4. Mapa `src/lib/naZywo.ts` zamienia nazwę tabeli na klucze zapytań TanStack Query, a hook je
   unieważnia.
5. Ekran pobiera dane zwykłym zapytaniem.

Treść zdarzenia nie trafia na ekran. Zdarzenie jest tylko sygnałem, a dane zawsze przechodzą przez RLS
osoby, która je pobiera. Realtime też stosuje politykę SELECT, więc nie wysyła zdarzeń o wierszach
niedostępnych dla tej osoby.

## Gdy połączenie nie działa

Dopóki kanał nie jest połączony, hook co 30 s unieważnia wszystkie klucze z mapy. Po powrocie
połączenia odświeża wszystko raz. Rozłączenie widać w konsoli jako ostrzeżenie `[na-zywo]`.

Wylogowanie i zmiana roli zamykają kanał.

## Tabele w publikacji

| Tabela | Od | Odświeża |
|---|---|---|
| `b2b_orders`, `b2b_reservations` | przed N13 | Zamówienia B2B, kompletacja, dostępność; od N16 także „Dostawy” odbiorcy (`b2b_orders`) |
| `flavors` | przed N13 | Katalog, smaki, mroźnia |
| `pos_inventories`, `pos_inventory_items` | przed N13 | Stan i braki punktu, zapotrzebowania |
| `production_batches`, `inventory_moves` | N13 | Stany mroźni, aut i punktów |
| `pos_requests`, `pos_request_items` | N13 | Zapotrzebowania punktów, kompletacja |
| `b2b_order_items` | N13 | Zamówienia B2B |
| `delivery_points`, `delivery_items`, `transfer_orders` | N13 | Trasy, dostawy, auto, kolumny „W trasie” i „Dostarczone”, „Dostawy” odbiorcy |

N16 nie dodaje tabel do publikacji. Mapa dostała klucz `incoming-deliveries` przy `b2b_orders`, żeby
załadunek z kierowcą i potwierdzenie odbiorcy odświeżały sekcje „W drodze” i „Historia”
([ADR-039](../04-plan/adr/ADR-039-dostawe-potwierdza-odbiorca-n16.md)).
| `pos_locations` | N13 | Lokalizacje, punkty, mapy |

Ekrany spoza łańcucha zamówień, np. „Uprawnienia”, „Użytkownicy” i dziennik korekt, celowo nie
odświeżają się na żywo.

## Nowa tabela

Potrzebne są oba kroki:

1. migracja z `alter publication supabase_realtime add table public.nazwa`;
2. wpis w `KLUCZE_NA_ZYWO` w `src/lib/naZywo.ts`.

Nowy klucz zapytania dla tabeli, która już jest w mapie, wymaga tylko kroku 2. Zgodność pilnują testy
`tests/jednostkowe/na-zywo.test.ts` i `supabase/tests/n13_realtime.sql`.

Formularze nie mogą tracić wpisanych wartości po odświeżeniu. Dane z zapytania służą w nich wyłącznie
jako wartości startowe (`tests/jednostkowe/na-zywo-formularze.test.tsx`).

## Eksploatacja

Każda otwarta karta aplikacji to jedno połączenie Realtime. Przed uruchomieniem produkcji trzeba
porównać spodziewaną liczbę kart z limitem planu Supabase.

Powody: [ADR-033](../04-plan/adr/ADR-033-odswiezanie-na-zywo-n13.md).
