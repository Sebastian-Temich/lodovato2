# Plan: Naprawa rejestracji nowych użytkowników

## Problem
Po rejestracji użytkownik nie ma przypisanej roli. `AuthContext` defaultowo nadaje mu `b2b_client`, przez co trafia na `/b2b` i widzi błędny pulpit. Admin też nie wie, że ktoś się zarejestrował.

## Rozwiązanie

### 1. Typ `AppUser` przyjmuje `role: UserRole | null`
**Pliki:** `src/contexts/AuthContext.tsx`
- Usuwam fallback `role || 'b2b_client'` w `buildAppUser` — zwracam `role: null` gdy brak roli
- Pole `role` w `AppUser` staje się `UserRole | null`
- Funkcja `login()` po sukcesie kieruje na `/oczekiwanie` jeśli rola jest `null`, w przeciwnym razie na `ROLE_ROUTES[role]`

### 2. Nowa strona `PendingApproval` (`/oczekiwanie`)
**Plik (nowy):** `src/pages/PendingApproval.tsx`
- Wyświetla powitanie z imieniem użytkownika
- Tekst: *"Administrator został powiadomiony o rejestracji, niezwłocznie zostanie Ci nadana rola"*
- Przycisk "Wyloguj się" (na wypadek pomyłki konta)
- Przycisk "Odśwież" — sprawdza ponownie czy rola została przydzielona
- Stylistyka spójna z Login (peach + polka dots, czarna karta)

### 3. Routing dla użytkowników bez roli
**Pliki:** `src/App.tsx`, `src/components/ProtectedRoute.tsx`
- Dodaję trasę `/oczekiwanie` (chroniona — wymaga zalogowania, ale dostępna dla `role === null`)
- `ProtectedRoute`: jeśli `user.role === null` → przekieruj na `/oczekiwanie`
- Strona `/oczekiwanie` przekierowuje na właściwy dashboard, gdy rola pojawi się w sesji
- `Login.tsx` `useEffect` redirect: jeśli `role === null` → `/oczekiwanie`

### 4. Powiadomienie admina o nowej rejestracji
**Migracja DB:**
- Modyfikuję funkcję `public.handle_new_user()` — oprócz wstawienia profilu, wstawia też wpis do `alerts`:
  ```
  type='warning', location='System',
  message='Nowa rejestracja: <name> (<email>) — wymaga przypisania roli'
  ```
- Trigger `on_auth_user_created` na `auth.users AFTER INSERT` (sprawdzam, czy istnieje — jeśli nie, dodaję)

### 5. Admin widzi użytkowników bez roli
**Pliki:** `supabase/functions/admin-users/index.ts`, `src/components/admin/UsersList.tsx`
- W `list_users`: zwracam `role: null` zamiast fallbacku `'b2b_client'`
- W UI: gdy `user.role === null`, w komórce roli wyświetlam czerwony badge **"BRAK ROLI — przypisz"** zamiast Selecta z domyślną wartością; Select pozwala wybrać dowolną rolę
- Dodaję sortowanie: użytkownicy bez roli na górze listy

### 6. UX rejestracji w Login.tsx
**Plik:** `src/pages/Login.tsx`
- Po sukcesie rejestracji komunikat zmienia się na: *"Konto utworzone! Po potwierdzeniu emaila i zalogowaniu zostaniesz przekierowany na ekran oczekiwania na nadanie roli przez administratora."*
- (Sam flow auto-confirm/email confirm zostaje bez zmian — admin musi mailowo potwierdzić email lub mamy auto-confirm w configu Supabase; tego nie ruszam.)

## Co NIE wchodzi w zakres
- Łatka bezpieczeństwa `bootstrap_users` (osobne zadanie, do zrobienia później)
- Email do admina (tylko alert in-app, zgodnie z architekturą `alerts`)

## Po implementacji — instrukcja testowa
1. Wyloguj się
2. Zarejestruj nowe konto na ekranie logowania
3. Po zalogowaniu zobaczysz ekran "Oczekiwanie na rolę"
4. Zaloguj się jako admin → w panelu admina zobaczysz alert + użytkownika z badge "BRAK ROLI"
5. Przypisz rolę → użytkownik po odświeżeniu/ponownym logowaniu trafi na właściwy dashboard
6. Admin może też dodać użytkownika ręcznie (przycisk "Dodaj użytkownika" — już istnieje)
