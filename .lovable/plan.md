## Cel

1. Wyczyścić wszystkie dane operacyjne (zamówienia, ruchy magazynowe, partie, inwentaryzacje, dostawy, alerty itd.).
2. Zostawić tylko 6 kont użytkowników (po jednym na rolę), wszystkim ustawić hasło `Lodowato123!`.

## Co ZOSTAJE w bazie (słowniki / konfiguracja)

- `flavors` (smaki) – katalog produktów
- `dry_products` – produkty suche
- `ice_classics` – mapowanie klasyków
- `pos_locations` – punkty sprzedaży, B2B, Mroźnia Centralna, ciężarówki
- `pos_classic_optimal_levels`, `pos_ice_optimal_levels`, `pos_dry_optimal_levels` – optymalne poziomy
- `b2b_allocations` – alokacje (jeśli istnieją; można też wyczyścić — patrz pytanie niżej)
- 6 kont użytkowników (patrz sekcja „Użytkownicy")

## Co zostanie WYCZYSZCZONE (TRUNCATE/DELETE w jednej migracji)

Tabele transakcyjne, w kolejności bezpiecznej dla zależności:

- `b2b_reservations`, `b2b_order_items`, `b2b_orders`
- `delivery_items`, `delivery_points`
- `transfer_order_items`, `transfer_orders`
- `pos_inventory_items`, `pos_inventory_dry_items`, `pos_shortage_results`, `pos_inventories`
- `pos_request_items`, `pos_request_shortage_items`, `pos_requests`
- `pos_shortage_reports`, `pos_daily_reports`
- `dry_stock_report_items`, `dry_stock_reports`
- `inventory_moves`
- `production_batches`
- `location_stocks`
- `alerts`
- `point_employees` (PIN-y pracowników punktów)

> Uwaga: dla `pos_locations` wyzeruję też `leader_id` jeśli wskazuje na usuwanego użytkownika, żeby nie zostawić martwych referencji.

## Użytkownicy – stan końcowy

Wszystkie hasła = `Lodowato123!`, email_confirmed.


| Rola               | Email                                               | Akcja                |
| ------------------ | --------------------------------------------------- | -------------------- |
| ceo (admin)        | [admin@lodowato.pl](mailto:admin@lodowato.pl)       | zostaje, reset hasła |
| production_manager | [produkcja@lodowato.pl](mailto:tomek@lodowato.pl)   | zostaje, reset hasła |
| warehouse          | [magazyn@lodowato.pl](mailto:magazyn@lodowato.pl)   | zostaje, reset hasła |
| logistics          | [kierowca@lodowato.pl](mailto:kierowca@lodowato.pl) | zostaje, reset hasła |
| pos_leader         | [pos@lodowato.pl](mailto:pos@lodowato.pl)           | zostaje, reset hasła |
| b2b_client         | [klient@lodowato.pl](mailto:klient@lodowato.pl)     | zostaje, reset hasła |


Do USUNIĘCIA (auth.users + profiles + user_roles):

- `super_admin@lodowato.pl` (drugi admin – zbędny, zostaje 1 admin = `admin@lodowato.pl`)
- `kierowca-qa@lodowato.pl` (testowy driver QA)
- `temich.sebastian@gmail.com` (drugi klient B2B)

## Realizacja techniczna

1. **Migracja SQL** – jedna migracja czyszcząca tabele transakcyjne (DELETE w transakcji w odpowiedniej kolejności).
2. **Edge function jednorazowa** `qa-cleanup-users` (service role) – usunie 3 zbędne konta z `auth.users` (kaskadowo profiles/user_roles) i ustawi hasło `Lodowato123!` dla 6 pozostałych.
3. Aktualizacja `docs/tested_users.md` – wykaz 6 kont + hasło.

## Pytanie przed wykonaniem

`**b2b_allocations**` – czy też wyczyścić? (zawiera limity tygodniowe per klient/smak). Domyślnie zostawiam, ale powiedz jeśli ma zniknąć.

Czy zatwierdzasz plan w tej formie?