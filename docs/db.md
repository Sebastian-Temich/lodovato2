# Dokumentacja Bazy Danych - Lodowato CRM

## Przegląd
Baza danych oparta jest na PostgreSQL i hostowana w Supabase. Wykorzystuje Row Level Security (RLS) do zabezpieczenia danych na poziomie wierszy w oparciu o role użytkowników.

## Główne Tabele

### Użytkownicy i Role
- **`profiles`**: Rozszerzenie tabeli `auth.users`. Przechowuje `name`, `email`.
    - *Klucz obcy*: `user_id` -> `auth.users.id`
- **`user_roles`**: Przypisanie ról do użytkowników.
    - *Enum*: `app_role` ('ceo', 'admin', 'production_manager', 'warehouse', 'driver', 'pos_leader', 'b2b_client')

### Produkty i Magazyn
- **`flavors`**: Katalog smaków lodów.
    - *Pola*: `slug`, `name`, `category`, `color`, `price`, `is_active`.
- **`production_batches`**: Partie produkcyjne.
    - *Pola*: `batch_number`, `flavor_id`, `quantity`, `production_date`.
    - *Relacja*: Partia należy do Smaku.
- **`location_stocks`**: Aktualny stan magazynowy.
    - *Pola*: `location_id`, `flavor_id`, `quantity`.
    - *Unikalność*: (location_id, flavor_id).

### Logistyka i Transfery
- **`transfer_orders`**: Dokument przesunięcia/zamówienia wewnętrznego.
    - *Pola*: `recipient_type` (driver/pos), `recipient_id`, `created_by`.
- **`transfer_order_items`**: Pozycje transferu (konkretne partie).
    - *Pola*: `batch_id`, `flavor_name`, `quantity`.
- **`delivery_points`**: Punkty dostaw na trasie kierowcy.
    - *Pola*: `driver_id`, `location_id`, `status` (pending/delivered), `signature_data`.
- **`delivery_items`**: Co zostało dostarczone w danym punkcie.

### Sprzedaż B2B
- **`b2b_orders`**: Zamówienia od klientów hurtowych.
    - *Statusy*: pending, processing, delivered.
- **`b2b_order_items`**: Pozycje zamówienia B2B.

### Raportowanie POS
- **`pos_locations`**: Fizyczne punkty sprzedaży.
    - *Pola*: `name`, `address`, `leader_id`.
- **`pos_daily_reports`**: Raporty dzienne (utarg).
    - *Pola*: `total_sales`, `notes`, `report_date`.
- **`pos_shortage_reports`**: Zgłoszenia niezgodności stanów.

## Bezpieczeństwo (RLS)

Dostęp do danych jest ściśle kontrolowany przez polityki RLS.
- **Admin/CEO**: Pełny dostęp do wszystkich tabel (`is_admin_or_ceo`).
- **Warehouse**: Zarządzanie stanami (`location_stocks`) i transferami.
- **Production**: Zarządzanie partiami (`production_batches`).
- **Driver**: Dostęp tylko do swoich punktów dostaw (`delivery_points` gdzie `driver_id = auth.uid()`).
- **POS Leader**: Dostęp do raportów swojego punktu.
- **B2B Client**: Dostęp tylko do własnych zamówień.

## Ważne Funkcje SQL
- `has_role(_user_id, _role)`: Sprawdza czy user ma daną rolę.
- `is_admin_or_ceo(_user_id)`: Helper dla adminów.
- `handle_new_user()`: Trigger tworzący profil po rejestracji.
