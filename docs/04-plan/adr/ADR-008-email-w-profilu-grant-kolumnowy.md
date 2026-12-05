# ADR-008: E-mail w profilu tylko od systemu (grant kolumnowy) i alerty bez danych w logach (N2)

Status: proponowana
Data: 2026-12-05

## Kontekst

- W-07 (karta `docs/00-intake/funkcje/W-07.md`, B-107): polityka „Users can update own profile” (`for
  update using (auth.uid() = user_id)`) i „Admins can manage all profiles” (`for all`) pozwalają
  zmienić każdą kolumnę `profiles`, także `email`. Odpowiedź 5 specyfikacji: e-mail zmienia tylko
  system (rejestracja przez `handle_new_user()` SECURITY DEFINER, usługa kont `admin-users` kluczem
  `service_role`), zablokowany dla wszystkich zalogowanych, także zarządu.
- Obszar ryzyka **Dane osobowe** ma ocenę `tak` (wspólny z Auth): alerty z imionami i e-mailami
  rejestracji (W-05, ADR-007 pkt 3) i e-mail w profilu. Minimalny dowód: brak danych osobowych w
  logach; retencja i usuwanie alertów są poza zakresem (karta W-05, „Poza zakresem”).
- Aplikacja nie aktualizuje `profiles` (tylko odczyty w `AuthContext.tsx`, `AddLocationModal.tsx`,
  `AllocationsPanel.tsx`, `useAdmin.ts`, `useB2B.ts` i innych); fikstury testów zapisują profile kluczem
  `service_role`. `rls_macierz.sql` sprawdza UPDATE `profiles` zapytaniem `set name = name`, a
  `rls_luki.sql` B-107 oczekuje odmowy („nie”: brak zmienionych wierszy albo 42501).
- Specyfikacja pozostawiła wybór: grant kolumnowy albo trigger.

## Decyzja

1. **Grant kolumnowy.** Migracja N2 (ADR-009): `revoke update on public.profiles from authenticated,
   anon` i `grant update (name) on public.profiles to authenticated`. Polityki `profiles` bez zmian
   (RLS dalej decyduje, który wiersz). Skutek: UPDATE `email` (i `user_id`, `created_at`) przez
   dowolną sesję `authenticated`, także `admin` i `ceo`, kończy się błędem 42501; UPDATE `name` własnego
   profilu działa jak dziś; `handle_new_user()` (właściciel funkcji) i `service_role` (`admin-users`,
   fikstury) zapisują `email` jak dziś. Trigger `update_profiles_updated_at` dalej ustawia `updated_at`
   (uprawnienia kolumn dotyczą listy `set`, nie zmian w triggerze).
2. **Dowody.** `rls_luki.sql`: B-107 bez `todo` (W-07/K1), istniejące asercje „nazwa własna tak, cudzy
   profil nie” zielone (W-07/K2), nowa asercja W-07/K4: sesja `admin` i `ceo` nie zmienia `email`
   cudzego profilu („nie”). W-07/K3: jawne porównanie `profiles.email` z adresem konta Auth (odczyt
   kluczem `service_role`: `auth.admin.getUserById` i wiersz `profiles` tego `user_id`) po obu
   ścieżkach tworzenia konta: rejestracji (`tests/integracja/rejestracja.test.ts`) i akcji
   `create_user` usługi kont (`tests/integracja/edge-admin-users.test.ts`). Asercja porównuje wartości
   bez wypisywania ich w komunikacie (adresy `@example.test`).
3. **Logi bez danych osobowych.** Testy alertów czytają tylko `id` (jak dziś w B-201); asercje i
   komunikaty testów nie zawierają treści alertów ani adresów z profili; adresy w testach tylko
   `@example.test`. Raport zadania i dokumentacja wydania opisują alerty ogólnie.

## Rozważane opcje

- **A. Grant kolumnowy (wybrana).** Deklaratywny, egzekwowany przez Postgres przed RLS, bez kodu
  funkcji; jawna odmowa 42501, którą test widzi wprost; nie zmienia list polityk ani funkcji `public`
  w `katalog.sql`.
- **B. Trigger BEFORE UPDATE przepisujący `email` z `auth.users` albo odrzucający zmianę.** Odrzucona:
  nowa funkcja SECURITY DEFINER w `public` (zmiana list i grantów w `katalog.sql`), cicha podmiana
  wartości dawałaby w macierzy „tak” (wiersz zmieniony) i ukrywała próbę; więcej kodu do utrzymania.
- **C. Polityka z `with check (email = (select email from auth.users …))`.** Odrzucona: odczyt
  `auth.users` z polityki wymaga funkcji SECURITY DEFINER i rozjeżdża się po zmianie adresu logowania.

## Konsekwencje

- Nowa kolumna dodana później do `profiles` nie będzie zmienialna przez `authenticated` bez osobnego
  `grant update (kolumna)`; migracja i `docs/db.md` (jeśli opisuje uprawnienia) mówią o tym w
  komentarzu. Migracja z Lovable z `grant all on public.profiles to authenticated` cofnęłaby blokadę:
  test B-107 w jobie `baza` to wychwyci.
- Zmiana adresu logowania i synchronizacja profilu są poza zakresem (karta W-07).
- Cofnięcie: nowa migracja z `grant update on public.profiles to authenticated`; test B-107 wraca do
  `todo`.
