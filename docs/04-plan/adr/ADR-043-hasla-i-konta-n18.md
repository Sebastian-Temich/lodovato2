# ADR-043: Hasła i konta — hasło tymczasowe z blokadą w bazie, konta tylko od administratora, zmiana hasła przez funkcję brzegową

Status: proponowana
Data: 2026-12-21

## Kontekst

Specyfikacja N18 (rewizja `193731f`, zaakceptowana 2026-12-21, karty W-92–W-95, reguła W-96). Obszary
ryzyka na `tak`: Auth i RLS, ustawienia Auth a ADR-002 i Lovable, migracje bazy produkcyjnej. Stan
(przegląd 2026-12-21):

1. **Auth.** `supabase/config.toml` celowo nie ma sekcji `[auth]` (ADR-002 pkt 3, komentarz w pliku):
   lokalnie i w CI rejestracja jest włączona, minimalna długość hasła 6. Ekran logowania ma
   „Zarejestruj się” (`signUp`) i „Zapomniałeś hasła?” (`resetPasswordForEmail` z powrotem na `/login`
   bez formularza). Wyzwalacz `handle_new_user` na `auth.users` zakłada profil.
2. **Dostęp do danych.** Polityki i RPC sprawdzają wołającego pomocnikami `public.has_role(uuid,
   app_role)`, `public.is_admin_or_ceo(uuid)`, `public.is_pos_leader_for_location(…)`,
   `private.has_any_role()` i `private.ma_uprawnienia_logistyki()` (ADR-007, ADR-014, ADR-040). Część
   RPC jest SECURITY DEFINER (omija RLS, kontroluje wołającego pomocnikami). Edge functions
   `admin-users` i `update-b2b-order` działają kluczem `service_role` i sprawdzają tylko rolę.
3. **Sesje.** Supabase Auth wydaje token dostępu (`jwt_expiry` domyślnie 3600 s) i token odświeżania
   (tabele `auth.sessions`, `auth.refresh_tokens`). Unieważnienie sesji blokuje odświeżenie, ale
   wydany token dostępu działa do wygaśnięcia.
4. **Zasada hasła.** Do `auth.users` trafia tylko skrót hasła, więc wyzwalacz nie sprawdzi długości,
   litery ani cyfry (uwaga z review PR #257). Bez `[auth]` jedyną kontrolą po stronie serwera jest kod
   funkcji brzegowych; bezpośrednie `updateUser` z kluczem publicznym omija tę kontrolę.
5. **Produkcja.** ADR-002: produkcja powstanie jako nowy projekt Supabase Cloud z bazą przeniesioną z
   wersji lokalnej; starej bazy w chmurze nie zmieniamy (decyzja właściciela 2026-12-05).

## Decyzja

1. **Stan hasła w bazie.** Nowa tabela `private.stan_hasla` (schemat bez dostępu z API):
   `user_id uuid primary key references auth.users on delete cascade`, `haslo_tymczasowe boolean not
   null default true`, `sesje_wazne_od timestamptz not null default now()`, `zmieniono_o timestamptz`.
   Wiersz dla każdego nowego konta zakłada wyzwalacz `AFTER INSERT` na `auth.users` (obok
   `handle_new_user`), więc każde nowe konto jest tymczasowe (W-93 R1). Zapis tylko przez funkcje
   SECURITY DEFINER w `private` wywoływane przez `service_role` (pkt 5, 6); `authenticated` nie ma
   praw do tabeli.
2. **Blokada wołającego.** Funkcja `private.sesja_zablokowana()` (`stable`, SECURITY DEFINER,
   `search_path = ''`) zwraca `true`, gdy wołający (`auth.uid()`) ma `haslo_tymczasowe` albo jego token
   ma `iat` (z `auth.jwt()`, w sekundach) wcześniejsze niż `sesje_wazne_od` zaokrąglone w dół do
   pełnej sekundy (token wydany w tej samej sekundzie co zmiana jest ważny). Użycie:
   - pomocniki ról (`has_role`, `is_admin_or_ceo`, `is_pos_leader_for_location`, `has_any_role`,
     `ma_uprawnienia_logistyki`) zwracają `false`, gdy pytają o wołającego (`_user_id = auth.uid()`) i
     `sesja_zablokowana()`; pytanie o inne konto (np. lista kierowców) działa jak dziś. `create or
     replace` z tą samą sygnaturą, `search_path` i grantami. Dzięki temu RPC SECURITY DEFINER i
     polityki oparte na pomocnikach odmawiają bez zmiany każdej z nich;
   - polityka `AS RESTRICTIVE … TO authenticated USING (not (select private.sesja_zablokowana()))` (i
     `WITH CHECK`) na każdej tabeli `public` z RLS, także tych bez pomocników ról. Migracja tworzy je
     pętlą po `pg_tables` z RLS i zapisuje w katalogu testów (`katalog.sql`);
   - edge functions `admin-users` i `update-b2b-order` po sprawdzeniu tokenu wołają
     `private.sesja_zablokowana` z tokenem wołającego (klient z nagłówkiem `Authorization`, funkcja
     wystawiona przez RPC `public.czy_sesja_zablokowana()` tylko dla `authenticated`) i odpowiadają 403
     (W-93/K7, R11).
   Wyjątek: `public.stan_mojego_hasla()` (SECURITY DEFINER, `authenticated`) zwraca `haslo_tymczasowe`
   wołającego także przy blokadzie, żeby aplikacja wiedziała, czy pokazać „Ustaw własne hasło”.
3. **Rejestracja wyłączona bez `[auth]`.** Wyzwalacz `BEFORE INSERT` na `auth.users`
   (`private.straz_zakladania_kont`) przepuszcza konto tylko z `raw_app_meta_data->>'zalozyl' =
   'administrator'`, które ustawia `admin-users` przez Auth admin API (`app_metadata`, niedostępne dla
   `signUp`). Seed, migracja kont technicznych i fikstury testów (wstawiające jako `postgres` albo
   Auth admin API) ustawiają ten znacznik albo są przepuszczane dla `current_user = 'postgres'`.
   `signUp` z kluczem publicznym kończy się błędem i konto nie powstaje (W-92/K2). ADR-002 pkt 3 bez
   zmian: `config.toml` dalej bez `[auth]`.
4. **Zasada hasła (W-96).** Jeden moduł zasady w `supabase/functions/_shared/haslo.ts` (8–72 znaki,
   co najmniej jedna litera i jedna cyfra) i jego odpowiednik w `src/lib/haslo.ts` (walidacja na
   ekranie i generator „Wygeneruj”: 12 znaków z `crypto.getRandomValues`, zawsze z literą i cyfrą).
   Serwer sprawdza zasadę w `admin-users` (nowe konto, „Resetuj”) i w `konto-haslo` (pkt 5). Bezpośrednie
   `updateUser` z kluczem publicznym omija tę kontrolę lokalnie i w CI (znane ograniczenie bez
   `[auth]`); nie zdejmuje jednak stanu tymczasowego (pkt 1), więc nie obchodzi W-93. W chmurze
   zasadę i wyłączenie rejestracji ustawia właściciel w panelu Supabase przed produkcją (zadanie
   właściciela), co zamyka tę drogę na produkcji.
5. **Zmiana hasła przez użytkownika: edge function `konto-haslo`** (nowa, `verify_jwt` domyślnie).
   Jedna akcja dla „Ustaw własne hasło” (W-93) i „Zmień hasło” (W-94):
   1. sprawdza token i zasadę W-96;
   2. „Zmień hasło”: weryfikuje obecne hasło logowaniem `signInWithPassword` klientem publicznym
      (sesja próbna od razu wylogowana); złe hasło → 400 „Obecne hasło jest nieprawidłowe”; limit Auth
      → 429;
   3. sprawdza, że nowe hasło różni się od obecnego albo tymczasowego (próba logowania nowym hasłem
      kończy się błędem; sukces → 400 „Nowe hasło musi być inne…”);
   4. `auth.admin.updateUserById` z nowym hasłem;
   5. `private.zakoncz_zmiane_hasla(user_id)` (SECURITY DEFINER, tylko `service_role`):
      `haslo_tymczasowe = false`, `sesje_wazne_od = now()`, `zmieniono_o = now()`, usunięcie wierszy
      `auth.sessions` konta (kaskadowo tokeny odświeżania).
   Aplikacja po odpowiedzi 200 loguje się od nowa nowym hasłem (`signInWithPassword`), więc bieżące
   urządzenie dostaje świeży token (`iat ≥ sesje_wazne_od`), a inne tracą dostęp do danych od razu
   (pkt 2) i nie odświeżą sesji. To spełnia W-94/K4 i R4 z zapasem („najpóźniej po godzinie”). Błąd
   kroku 5 po kroku 4: 200 z polem `czesciowo: true` (stan „Częściowy sukces” W-94); hasło jest już
   zmienione.
6. **„Resetuj” i nowe konto w `admin-users`.**
   - `create_user`: Auth admin API z `app_metadata.zalozyl = 'administrator'`, potem rola; błąd roli →
     `auth.admin.deleteUser` i błąd (W-92 R6, K5). Wiersz `stan_hasla` z `haslo_tymczasowe = true` z
     wyzwalacza (pkt 1).
   - `reset_password` w kolejności R9: (a) `private.oznacz_haslo_tymczasowe(user_id)` (`true`,
     `sesje_wazne_od = now()`): od tej chwili stare tokeny konta nie czytają danych (R10, W-93/K5);
     (b) zmiana hasła przez Auth admin API; (c) usunięcie sesji konta. Błąd (a) → 500 bez zmiany
     hasła; błąd (b) → 500, konto zostaje tymczasowe; błąd (c) → 200 z `czesciowo: true`.
   - Każda akcja odmawia 403, gdy wołający administrator ma `sesja_zablokowana()` (pkt 2).
   Hasła nie trafiają do logów ani odpowiedzi; logi tylko z identyfikatorem konta i kodem błędu.
7. **Istniejące konta (W-93 R5, K6) i kolejność wdrożenia.** Migracja wstawia wiersz
   `haslo_tymczasowe = true` dla każdego istniejącego konta `auth.users` (`on conflict do nothing`).
   Stara wersja aplikacji nie ma ekranu „Ustaw własne hasło”, więc od migracji do publikacji nowej
   wersji nikt nie wejdzie do panelu. Przy produkcji (nowy projekt Supabase, ADR-002) migracja i
   publikacja idą jednym krokiem z właścicielem, przed udostępnieniem aplikacji pracownikom; dokument
   wydania N18 opisuje kolejność i sprawdzenie. Lokalnie i w CI okno nie ma znaczenia.
8. **Seed i fikstury.** `supabase/seed.sql` ustawia `haslo_tymczasowe = false` dla kont testowych (e2e
   logują się bez ekranu „Ustaw własne hasło”) i ma jedno konto testowe z hasłem tymczasowym do
   scenariuszy W-93 (adres i hasło tylko w seedzie, nie w docs). Fikstury kont zakładanych przez Auth
   admin API (`tests/integracja/fikstury/`, `e2e/fikstury/`) ustawiają znacznik `zalozyl` i stan
   `false`, chyba że test sprawdza hasło tymczasowe.
9. **Aplikacja.**
   - `AuthContext`: po zalogowaniu `stan_mojego_hasla()`; `true` → trasa `/ustaw-haslo` (nowa strona
     w stylu ekranu logowania), na której jest tylko formularz i „Wyloguj”. Straż tras przenosi tam z
     każdego widoku (W-93/K1).
   - Ekran logowania bez rejestracji (W-92/K1); „Zapomniałeś hasła?” pokazuje informację bez
     wywołania serwera (W-95); `register` i `resetPassword` znikają z kontekstu; trasa `/aktywacja` i
     `ActivationSuccess.tsx` usunięte; tekst `/oczekiwanie` bez rejestracji (W-92 R5).
   - „Zmień hasło” obok „Wyloguj” w `DashboardLayout` (panele biurowe), `UkladDotykowy` (punkt
     sprzedaży, klient B2B; ikona kłódki z nazwą dla czytnika, Z4) i `BrakWidokow`; nie na
     `/oczekiwanie` (Z5). Okno w stylu okien panelu administratora.
   - Okna „Dodaj użytkownika” i „Resetuj hasło” z zasadą W-96 i „Wygeneruj”; hasło widoczne tylko w
     otwartym oknie (R8).
10. **Testy (dowody dla Auth i RLS oraz Migracji).**
    - pgTAP `supabase/tests/n18_hasla.sql`: konto tymczasowe nie czyta ani nie zapisuje żadnej tabeli
      `public` i nie wykona RPC z kontrolą roli (próbka z `rls_macierz.sql` dla każdej roli), po
      `zakoncz_zmiane_hasla` dostęp wraca (pozytywny); token z `iat` sprzed `sesje_wazne_od` odmówiony;
      `has_role` o inne konto tymczasowe działa (lista kierowców); istniejące konta po migracji są
      tymczasowe (K6); `authenticated` nie zapisze `private.stan_hasla`; wyzwalacz odrzuca konto bez
      znacznika.
    - Testy integracyjne: `signUp` odrzucony (W-92/K2); `admin-users` (K3, K5, W-93/K5, K7, K8 z
      atrapą błędu kroku); `update-b2b-order` 403 dla konta tymczasowego; `konto-haslo` (zasada, złe
      obecne hasło, to samo hasło, unieważnienie sesji drugiego klienta, W-94/K2–K4).
    - `shctl db reset` od zera, job `baza` (`db lint`, `db advisors` bez nowych ostrzeżeń).

## Rozważane opcje

- **Sekcja `[auth]` w `config.toml`** (`enable_signup = false`, `minimum_password_length = 8`,
  `password_requirements = "letters_digits"`): najprostsza i zamyka bezpośrednie `updateUser`
  lokalnie, ale zmienia ADR-002 pkt 3, a jej zastosowanie do starej bazy w chmurze przez synchronizację
  Lovable jest niepewne i sprzeczne z decyzją, że starego Supabase nie zmieniamy. Odrzucona w N18;
  wraca, gdy produkcja będzie nowym projektem bez starej bazy (osobna decyzja właściciela).
- **Stan tymczasowy w `app_metadata` (claim w tokenie)**: bez zapytań do tabeli, ale token sprzed
  „Resetuj” nie wie o zmianie aż do wygaśnięcia (do 1 h), wbrew W-93 R10. Odrzucona.
- **Blokada tylko w aplikacji**: konto tymczasowe czytałoby dane z pominięciem ekranu (wbrew W-93 R2).
  Odrzucona.
- **Zmiana hasła wprost `updateUser` z aplikacji**: brak kontroli zasady i obecnego hasła po stronie
  serwera i brak zdjęcia stanu tymczasowego bez osobnego RPC, które użytkownik mógłby wywołać bez
  zmiany hasła. Odrzucona na rzecz `konto-haslo`.
- **Osobna polityka w każdej tabeli zamiast zmiany pomocników**: nie obejmuje RPC SECURITY DEFINER.
  Przyjęta jako uzupełnienie (polityki restrykcyjne), nie zamiast pomocników.

## Konsekwencje

- Zgodność wstecz: nowa tabela, funkcje i polityki restrykcyjne (expand). Pomocniki ról zmieniają
  wynik tylko dla zablokowanej sesji. Stara wersja aplikacji na nowej bazie: konta z ustawionym hasłem
  działają; konta tymczasowe nie zobaczą danych (pkt 7, kolejność z publikacją).
- Bezpieczeństwo: dostęp do danych zależy od stanu hasła i świeżości tokenu; administrator nie zna
  haseł pracowników. Znane ograniczenie: bez `[auth]` lokalnie i w CI użytkownik z ustawionym hasłem
  może bezpośrednim wywołaniem Auth ustawić hasło niezgodne z W-96; na produkcji zamyka to ustawienie
  właściciela w panelu.
- Wydajność: `sesja_zablokowana()` w politykach liczona raz na zapytanie (`(select …)`), jedno
  odczytanie wiersza po kluczu głównym.
- Produkcja: zadania właściciela w panelu Supabase (rejestracja wyłączona, zasada hasła) przed
  publikacją; migracja i publikacja jednym krokiem.
- Cofnięcie: migracja `drop policy` restrykcyjnych, przywrócenie treści pomocników z poprzednich
  migracji, `drop trigger` na `auth.users`, `drop table private.stan_hasla`; kod aplikacji z N17.
  Hasła ustawione przez użytkowników zostają.
