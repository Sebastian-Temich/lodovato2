# Plan: Wizualny test E2E pełnego flow B2B

Wykonam pełen przejazd przez aplikację w przeglądarce automatycznej, dokumentując każdy krok screenshotami oraz weryfikując dynamiczne przeliczanie stanów magazynowych po każdej operacji w bazie.

## Zakres testu

Flow obejmuje 6 ról i 5 punktów kontrolnych stanów magazynowych:

```text
ADMIN              PRODUKCJA          KLIENT B2B         LOGISTYKA          KIEROWCA           KLIENT B2B
[Lokalizacja] →    [Partia lodów] →   [Zamówienie] →     [Kompletacja] →    [Dostawa] →        [Potwierdzenie]
     │                  │                  │                  │                  │                  │
     ▼                  ▼                  ▼                  ▼                  ▼                  ▼
  CHECK 0           CHECK 1            CHECK 2            CHECK 3            CHECK 4            CHECK 5
  (baseline)        (+qty mroźnia)     (rezerwacja)       (in_transit)       (in_route)         (delivered)
```

## Etapy testu

### 1. Setup i baseline (admin@lodowato.pl)
- Login jako admin, screenshot panelu admina
- Utworzenie nowej lokalizacji B2B testowej („QA Test B2B") z przypisaniem klienta `klient@lodowato.pl`
- Snapshot stanu mroźni (CHECK 0): `freezer_summary` + `b2b_visible_qty` wybranego smaku
- Ustawienie alokacji B2B dla klienta (jeśli wymagane do złożenia zamówienia)

### 2. Produkcja (tomek@lodowato.pl)
- Login jako kierownik produkcji
- Dodanie nowej partii (np. 10 szt. wybranego smaku)
- Weryfikacja komunikatu sukcesu + statusu „zapisane do Mroźnia Centralna"
- CHECK 1 w bazie: `inventory_moves` → `to_location = '4e26573c-...'` (Mroźnia Centralna), `freezer_summary.total_full_qty` zwiększone o 10

### 3. Zamówienie B2B (klient@lodowato.pl)
- Login jako klient B2B na nową lokalizację
- Przegląd katalogu, dodanie do koszyka pozycji z wcześniej wyprodukowanej partii
- Złożenie zamówienia z datą dostawy
- CHECK 2: `b2b_orders` (status=submitted), `b2b_reservations` (is_active=true), `get_b2b_availability()` → `reserved_qty` wzrosło, `available_qty` spadło

### 4. Logistyka (admin → panel logistyki)
- Login jako admin lub logistyka, otwarcie kolejki picking
- Skompletowanie zamówienia, przypisanie kierowcy, utworzenie trasy
- CHECK 3: `transfer_orders`, `delivery_points` utworzone; status zamówienia → processing/in_route

### 5. Kierowca (kierowca@lodowato.pl)
- Login, sprawdzenie „Na pace" (TruckInventory)
- Lista dostaw, rozpoczęcie dostawy do punktu B2B QA
- Oznaczenie dostarczone (bez fizycznego potwierdzenia podpisu — zatrzymam się jeśli wymaga rysowania na canvas)
- CHECK 4: `delivery_points.status = delivered`, ale `recipient_confirmed = false`

### 6. Potwierdzenie odbioru (klient@lodowato.pl)
- Login jako klient B2B, IncomingDeliveries
- Potwierdzenie odbioru
- CHECK 5: `recipient_confirmed = true`, `b2b_orders.status = delivered`, `b2b_reservations.is_active = false` (trigger), stany na lokalizacji B2B = +ilość

## Weryfikacje stanów magazynowych

Po każdym CHECK uruchomię zapytania SQL przez `supabase--read_query` na:
- `freezer_summary` (mroźnia centralna)
- `current_stock` per `location_id` (lokalizacja B2B)
- `b2b_reservations` (rezerwacje aktywne)
- `inventory_moves` (ostatnie ruchy z notatkami)
- `get_b2b_availability()` RPC (widok klienta B2B)

Każda zmiana zostanie porównana z wartością z poprzedniego CHECK, żeby udowodnić że ruch w ledgerze przekłada się 1:1 na widoczne stany.

## Format raportu końcowego

Raport zawierał będzie:
1. **Tabela CHECK 0–5** — stany przed/po, oczekiwane vs faktyczne
2. **Lista błędów funkcjonalnych** (UI, walidacje, brakujące komunikaty)
3. **Lista błędów stanów** (rozjazdy ledger ↔ widoki)
4. **Błędy konsoli/sieciowe** zebrane z `browser--read_console_logs`
5. **Screenshoty kluczowych ekranów** (8–12 obrazków) jako artefakty w `/mnt/documents/qa_b2b_flow/`
6. **Rekomendacje napraw** posortowane wg krytyczności (blocker / major / minor)

## Ograniczenia (z góry uprzedzam)

- **SignatureCanvas** — rysowanie podpisu na canvas nie jest obsługiwane przez automatyzację przeglądarki. Jeśli krok dostawy tego wymaga, oznaczę jako „blocked by automation" i opiszę zachowanie UI bez ukończenia.
- **Drag & drop / złożone widgety** — jeśli wystąpią, opiszę i pominę.
- **Wpływ na produkcyjne dane** — testy wykonam na realnej bazie (nie ma środowiska stage). Utworzona lokalizacja, partia, zamówienie pozostaną w systemie z prefiksem „QA-" do późniejszego usunięcia. Nie usuwam istniejących danych.

## Zmiany w kodzie

**Brak.** To jest tylko sesja testowa — nie modyfikuję plików projektu. Jeśli wykryję bug krytyczny, zaproponuję osobny plan naprawy po raporcie.

Po zatwierdzeniu uruchomię testy i wrócę z pełnym raportem.