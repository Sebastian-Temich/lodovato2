# ADR-041: Jedna rola administratora — konta prezesa na administratora, blokada nadania roli prezes

Status: proponowana
Data: 2026-12-20

## Kontekst

Właściciel (2026-12-20, brief N17 pytania 3 i 4, karta W-89): rola prezes znika, zostaje Administrator,
którego może mieć wiele kont; konta prezesa stają się administratorami automatycznie, także na
produkcji przy migracji. Stan (przegląd 2026-12-20):

1. **Baza.** Typ `public.app_role` ma wartość `ceo` od pierwszej migracji
   (`20260206140828_…sql:3`). Polityki i funkcje sprawdzają dostęp zarządczy przez
   `public.is_admin_or_ceo(uuid)` (`20260206140828_…sql:203`, użyta w ok. 30 migracjach). Matryca
   widoków ma pary `ceo` (`20261209101500_n12_…sql:43-121`, `20261215132354_n14_…sql:19`), a
   administrator czyta całą matrycę i ma dostęp pełny (`has_role(…, 'admin')`). Rolę w `user_roles`
   zapisują: polityka „Admins can manage all roles” (wprost z API) i edge function `admin-users`
   (`service_role`, lista `validRoles` z `ceo`, ochrona ostatniego administratora liczy `admin` i
   `ceo`). Seed ma konto prezesa (`supabase/seed.sql:105`), a migracja `20260423124559_…sql:13`
   nadaje `ceo` jednemu kontu.
2. **Aplikacja.** `ceo` jest w typie i etykietach (`src/types/auth.ts`), liście ról
   (`AddUserModal.tsx`), rolach lidera punktu (`EditLocationModal.tsx`), kolumnie „Prezes”
   (`AdminUprawnienia.tsx`), przełączniku instrukcji (`StronaInstrukcji.tsx`, `admin` i `ceo`), mapie
   instrukcji (`src/components/instrukcja/tresc.ts`, `prezes.md`) i w rejestrze widoków
   (`src/lib/widoki.ts`).
3. **Testy.** Ok. 20 plików pgTAP i testów JS używa roli `ceo` (konta testowe wstawiane jako
   `postgres`); e2e logują się kontem prezesa z seeda (`e2e/fikstury/konta.ts`).

## Decyzja

Jedna migracja `<ts>_n17_jedna_rola_administratora.sql`:

1. **Zamiana kont.** `update public.user_roles set role = 'admin' where role = 'ceo'` z pominięciem
   kont, które mają już `admin` (te tracą tylko wiersz `ceo`: `delete` przed `update`), w jednej
   transakcji. Konta, profile i dane logowania bez zmian (W-89 R2).
2. **Blokada nadania (R5).** Wyzwalacz `BEFORE INSERT OR UPDATE OF role` na `public.user_roles`
   (`private.straz_roli_bez_prezesa`, SECURITY DEFINER, `search_path = ''`) odrzuca `role = 'ceo'`
   błędem z kodem `P0001` i komunikatem „Rola prezes nie istnieje. Wybierz Administrator.”, gdy
   wołającym jest `authenticated` albo `service_role` (`current_user` / `auth.role()`). Migracje,
   seed i testy wstawiające jako `postgres` nie są blokowane, więc istniejące testy z rolą `ceo` w
   bazie zostają bez zmian (zachowanie bazy dla `ceo` się nie zmienia).
3. **Wartość `ceo` i pomocnik zostają (expand/contract).** `ceo` zostaje w `app_role`, a
   `is_admin_or_ceo` bez zmian: usunięcie wartości enuma wymaga przebudowy typu i wszystkich polityk,
   a po pkt 1 nikt jej nie ma. Kontrakcja (usunięcie wartości, zmiana nazwy pomocnika, usunięcie par
   `ceo` z matrycy) to osobna decyzja w kolejnym wydaniu.
4. **Matryca (Z1).** Pary `ceo` w `uprawnienia_widokow` zostają w bazie bez wpływu na dostęp (nikt
   nie ma roli); `zapisz_uprawnienia_widokow` bez zmian. Ekran nie pokazuje kolumny.
5. **Seed.** Konto prezesa w `supabase/seed.sql` dostaje rolę `admin` (drugie konto administratora,
   W-89/K2); komentarz konta bez słowa „prezes”. Adres i hasło bez zmian i nie trafiają do docs.
6. **Edge function `admin-users`.** `validRoles` bez `ceo` (odmowa 400 „Nieprawidłowa rola”, W-89/K3);
   ochrona ostatniego administratora liczy tylko `admin` (W-89/K5); zapis z `ceo` zatrzymuje też
   wyzwalacz z pkt 2. `update-b2b-order` bez zmian (sprawdza `admin` albo `ceo`, działa dla `admin`).
7. **Aplikacja.** Bez `ceo` na listach ról, w rolach lidera punktu, w kolumnach „Uprawnień” i w
   przełączniku instrukcji (tylko `admin`). Typ `AppRole` zostaje z `ceo` (generowany z bazy), ale
   etykiety i listy wyboru go nie pokazują. `prezes.md` łączy się z `administrator.md`, a mapa
   instrukcji nie ma `ceo` (W-89/K6).
8. **Testy (dowody dla Auth i RLS oraz Migracji).** `supabase/tests/n17_jedna_rola.sql`: konto `ceo` →
   `admin`, konto `admin`+`ceo` → jeden wiersz `admin` (K1); `authenticated` administrator i
   `service_role` nie zapiszą `ceo` (R5); dawny prezes po migracji przechodzi polityki i RPC
   administratora, a role inne niż `admin` nie zyskują dostępu (K7, próbki z `rls_macierz.sql`).
   Test integracyjny `admin-users` (K3, K5). `shctl db reset` od zera i job `baza`. Celowe zmiany
   oczekiwań tylko tam, gdzie test sprawdza widoczność prezesa w aplikacji (e2e, Vitest).

## Rozważane opcje

- **Usunięcie wartości `ceo` z `app_role` od razu**: przebudowa typu, zmiana ok. 30 polityk i
  funkcji z `is_admin_or_ceo`, ryzyko w migracji produkcyjnej; niezgodne z expand/contract. Odrzucone
  na N17.
- **Ukrycie roli tylko w aplikacji**: konta prezesa zostają z węższym dostępem („Uprawnienia”), rolę
  da się nadać wprost z API; sprzeczne z W-89 R1, R2, R5.
- **CHECK `role <> 'ceo'` na tabeli**: blokuje też testy i seed wstawiające `ceo` jako `postgres`
  (ok. 20 plików do zmiany bez zmiany zachowania); wyzwalacz z rozróżnieniem wołającego daje ten sam
  efekt dla API.

## Konsekwencje

- Zgodność wstecz: stara wersja aplikacji działa, bo rola `admin` istniała; dawny prezes widzi w niej
  panel administratora. Schemat tabel bez zmian; nowy wyzwalacz i funkcja w `private`.
- Bezpieczeństwo: dawny prezes dostaje „Uprawnienia” (decyzja właściciela). Nikt przez API nie nada
  `ceo`. Dane osobowe: bez zmian.
- Produkcja: migracja zamienia konta prezesa w bazie docelowej przy wdrożeniu z właścicielem (kolejność
  w dokumentacji wydania N17).
- Cofnięcie: migracja `drop trigger`, `drop function private.straz_roli_bez_prezesa` i (jeśli potrzeba)
  przywrócenie `ceo` wskazanym kontom ręcznie przez właściciela; kod aplikacji z N16.
