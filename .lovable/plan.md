# Plan: Rejestracja bez emaila + naprawa usuwania użytkowników

## 1. Wyłączenie potwierdzania email przy rejestracji

Włączę auto-potwierdzanie email w ustawieniach autentykacji. Po rejestracji nowy użytkownik:
- Trafia od razu w stan zalogowany (bez maila weryfikacyjnego)
- Nie ma jeszcze przypisanej roli → trafia na ekran `/oczekiwanie`
- Admin nadaje mu rolę z panelu **Admin → Użytkownicy** (ten przepływ już istnieje)

## 2. Naprawa błędu „Database error deleting user"

### Diagnoza
Edge function `admin-users` (akcja `delete_user`) wywołuje `auth.admin.deleteUser`. Failuje, bo w bazie istnieje **8 kluczy obcych** wskazujących na `auth.users` z regułą `NO ACTION` (blokują skasowanie):

| Tabela | Kolumna |
|---|---|
| `b2b_orders` | `client_id` |
| `delivery_points` | `driver_id` |
| `pos_daily_reports` | `reported_by` |
| `pos_locations` | `leader_id` |
| `pos_shortage_reports` | `reported_by` |
| `production_batches` | `produced_by` |
| `transfer_orders` | `created_by` |
| `user_roles` | `assigned_by` |

(Konto admin wykonującego DELETE pozostaje — to jego dane historyczne nadal są wskazywane.)

### Rozwiązanie
Migracja zmieniająca wszystkie powyższe FK na **`ON DELETE SET NULL`**, żeby:
- Historia (zamówienia, partie, transfery, raporty) **nie znikała**
- Pole „kto wykonał" było po prostu puste po skasowaniu konta
- Tabele referencyjne (`profiles`, `user_roles.user_id`) zostają bez zmian — mają już `CASCADE`

Dla każdej kolumny: upewnić się, że jest `NULLABLE`, drop FK, recreate jako `ON DELETE SET NULL`.

### Po skasowaniu
- Wpisy w `profiles` i `user_roles` (rola usera) znikną automatycznie (CASCADE)
- `assigned_by`, `created_by`, `produced_by`, `reported_by`, `client_id`, `driver_id`, `leader_id` → `NULL`
- Admin musi przed usunięciem klienta B2B / lidera POS / kierowcy świadomie się liczyć z tym, że historyczne rekordy stracą referencję (zostaje status, kwoty, daty itp.)

## Pliki do zmiany
- `supabase/config.toml` / wywołanie `configure_auth` — auto-confirm email = true
- Nowa migracja SQL — przepięcie 8 FK na `SET NULL`

Po Twojej akceptacji wykonam oba kroki.
