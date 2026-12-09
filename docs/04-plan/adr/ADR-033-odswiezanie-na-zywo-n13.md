# ADR-033: Odświeżanie na żywo między rolami (N13)

Status: proponowana
Data: 2026-12-09

## Kontekst

W-71 wymaga, żeby zmiany jednej roli pojawiały się w otwartych panelach innych ról w ciągu 5 s, bez
przeładowania (odpowiedzi właściciela 1–3 z 2026-12-09: bez powiadomień, polling 30 s przy zerwanym
połączeniu, do 5 s). Stan (analiza 2026-12-09, karta W-71 „Wejście”):

- publikacja `supabase_realtime`: `b2b_reservations`, `b2b_orders`, `flavors`
  (`20260421093620_…sql:144-146`), `pos_inventories`, `pos_inventory_items` (`20260421095417_…sql`);
- subskrypcje w trzech miejscach: `useB2BRealtime` (`src/hooks/useB2B.ts:27-46`, tylko
  `B2BDashboard`), `usePOSRealtime` (`src/hooks/usePOS.ts:187-217`), `useAdminPOSOverview`
  (`src/hooks/useAdminPOSOverview.ts:36-51`); część ich tabel nie jest w publikacji, więc zdarzenia
  nie przychodzą;
- polling 30 s w `useLogisticsDeliveries`, `useDriverDeliveries`, `useTruckStock`,
  `useIncomingDeliveries`; globalnie `staleTime` 5 min (`src/App.tsx:25-33`);
- `invalidateQueries` po mutacji działa tylko w karcie, która ją wykonała.

## Decyzja

1. **Publikacja.** Nowa migracja `<ts>_n13_publikacja_realtime.sql` dopisuje do `supabase_realtime`
   (idempotentnie: `alter publication … add table` tylko gdy tabeli nie ma w `pg_publication_tables`):
   `production_batches`, `inventory_moves`, `pos_requests`, `pos_request_items`,
   `b2b_order_items`, `delivery_points`, `delivery_items`, `transfer_orders`, `pos_locations`. Bez
   `REPLICA IDENTITY FULL`: subskrypcja nie filtruje po kolumnach innych niż klucz i nie czyta
   starych wartości (pkt 3), więc domyślna tożsamość wystarcza. pgTAP sprawdza skład publikacji
   (W-71/K1).
2. **Jeden mechanizm.** Nowy hook `src/hooks/useOdswiezanieNaZywo.ts` z mapą `src/lib/naZywo.ts`
   (tabela → prefiksy kluczy TanStack Query do unieważnienia) montowany w jednym miejscu wspólnym dla
   wszystkich paneli ról po zalogowaniu (`src/components/DashboardLayout.tsx`, który od N12 obejmuje
   `UkladBiurowy` i `UkladDotykowy`, ADR-032; zadanie sprawdza, że każdy panel z `src/lib/widoki.ts`
   przez niego przechodzi). Jeden kanał na
   zalogowaną sesję, `postgres_changes` `event: '*'` na każdą tabelę z publikacji, bez filtrów.
   Istniejące `useB2BRealtime`, `usePOSRealtime` i subskrypcja w `useAdminPOSOverview` przechodzą na
   ten mechanizm (usunięte, ich klucze w mapie), żeby nie dublować kanałów.
3. **Unieważnienie, nie łatanie danych.** Zdarzenie unieważnia klucze z mapy
   (`invalidateQueries({ queryKey: prefiks })`, tylko aktywne zapytania pobierają od razu). Zdarzenia z
   okna 300 ms łączymy w jedno unieważnienie na klucz. Treść zdarzenia nie trafia do cache, więc
   uprawnienia danych wyznacza dalej zapytanie ekranu (RLS SELECT), a nie zdarzenie.
4. **Zapas: polling.** Gdy kanał nie jest w stanie `SUBSCRIBED` (`CHANNEL_ERROR`, `TIMED_OUT`,
   `CLOSED`), hook co 30 s unieważnia wszystkie klucze z mapy; po powrocie do `SUBSCRIBED` unieważnia je
   od razu raz (W-71 Z2, K5). Bez komunikatu na ekranie. Dotychczasowe `refetchInterval: 30_000` w
   hookach dostaw zostają (nie szkodzą, a działają też w starej aplikacji).
5. **Formularze i niezapisane zmiany.** Unieważnienie nie resetuje stanu formularzy: komponenty z
   formularzem (koszyk B2B, inwentaryzacja, edycja zamówienia, matryca) nie inicjują stanu z danych
   zapytania przy każdym odświeżeniu (wzorzec `useState` z wartością startową albo klucz rekordu).
   Klucze matrycy uprawnień i ekranów spoza łańcucha nie są w mapie (W-71 „Poza zakresem”).
6. **Wylogowanie i zmiana roli** zamykają kanał (`supabase.removeChannel`) w sprzątaniu efektu.
7. **Mapa minimalna** (szczegóły nazw kluczy sprawdza zadanie w kodzie; każdy widok z tabeli „Zakres
   widoków” karty W-71 musi mieć klucz w mapie):

   | Tabela | Prefiksy kluczy (dziś w kodzie) |
   |---|---|
   | `production_batches`, `inventory_moves` | `current_stock`, `freezer_summary`, `batches`, `admin-freezer-data`, `admin-stock-matrix`, `admin-kpis`, `pos-stock`, `truck-stock` i klucze stanu punktów |
   | `b2b_orders`, `b2b_order_items`, `b2b_reservations` | `logistics-accepted-orders`, `admin-b2b-orders`, `admin-kpis`, klucze zamówień i katalogu klienta B2B |
   | `pos_requests`, `pos_inventories`, `pos_inventory_items` | klucze `usePOSOrders`, `admin-pos-orders`, przeglądu stanu punktów, `admin-kpis` |
   | `delivery_points`, `delivery_items`, `transfer_orders` | `driver-deliveries`, `logistics-deliveries`, `incoming-deliveries`, `delivery-registry`, `admin-kpis` |
   | `flavors`, `pos_locations` | klucze katalogu i lokalizacji używane przez widoki łańcucha |

## Rozważane opcje

- **Sam polling** (`refetchInterval` 5–15 s na każdym widoku): prostsze, bez publikacji, ale stałe
  obciążenie bazy i opóźnienie do 15 s; właściciel wybrał realtime (brief 2026-12-09).
- **Subskrypcja w każdym hooku osobno** (dzisiejszy wzorzec): wiele kanałów na panel, łatwo o
  pominięcie tabeli i podwójne zdarzenia; odrzucone na rzecz jednego mechanizmu z mapą.
- **Łatanie cache treścią zdarzenia** (`setQueryData`): szybsze o jedno zapytanie, ale treść zdarzenia
  nie przechodzi przez złączenia i widoki ekranu, a usunięcia bez `REPLICA IDENTITY FULL` nie niosą
  danych; odrzucone.
- **Broadcast z funkcji bazy** zamiast `postgres_changes`: precyzyjniejsze kanały, ale wymaga zmian
  w wielu RPC i triggerach; nadmiarowe dla tej skali.

## Konsekwencje

- Zgodność wstecz: dopisanie tabel do publikacji nie zmienia schematu; stara aplikacja (Lovable)
  działa bez zmian i nie subskrybuje nowych tabel. Cofnięcie: migracja `alter publication … drop
  table` (kolejne wydanie) albo usunięcie montowania hooka.
- RLS: Realtime sprawdza politykę SELECT subskrybenta dla każdej zmiany; zdarzenie i tak tylko
  unieważnia zapytanie, więc rola nie dostaje danych spoza swoich polityk (W-71/K3: pgTAP polityk
  SELECT tabel z publikacji albo e2e innego klienta).
- Obciążenie: przy kilkunastu użytkownikach i kilkuset zmianach dziennie pomijalne; okno 300 ms
  ogranicza burzę zapytań przy kompletacji wielu pozycji.
- Produkcja (poza N13): ta sama migracja w bazie docelowej i limit połączeń Realtime planu
  Supabase; zapisuje to dokumentacja wydania N13.
- Testy: Vitest dla hooka (mapowanie, łączenie, zapas pollingu, sprzątanie; atrapa klienta Supabase),
  pgTAP dla publikacji, e2e W-76 dla propagacji między kontekstami.
