# ADR-004: Migracje i seed w M1: odtworzenie od zera bez zmiany chmury, dane wyłącznie syntetyczne

Status: proponowana
Data: 2026-12-04

## Kontekst

- `supabase db reset` od zera nie przechodzi: wartość `logistics` w `app_role` jest używana w
  `20260305230827_*.sql` (polityki `has_role(..., 'logistics'::app_role)`), ale nie dodaje jej żadna
  migracja; w chmurze wartość istnieje.
- `AGENTS.md`, „Migracje”: migracje zgodne wstecz, nie zmieniasz istniejących plików migracji.
- W historii migracji są operacje destrukcyjne (TRUNCATE w `20260414222807`, DELETE w
  `20260429081307`) i prawdziwe adresy e-mail (`20260423124559`, `20260429081307`).
- Synchronizacja Lovable może przenieść nowe pliki z `supabase/migrations/` do projektu Lovable;
  nie da się wykluczyć, że zostaną zastosowane w chmurze.
- Obszary ryzyka: **Migracje** (dowód: `db reset` od zera, zgodność wstecz) i **Dane osobowe**
  (dowód: brak danych osobowych w seedzie i logach).

## Decyzja

1. `T1` dodaje **nową** migrację z sygnaturą czasu tuż przed `20260305230827` (np.
   `20260305230826_app_role_logistics.sql`) z jedną instrukcją
   `ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'logistics';`. W chmurze, gdzie wartość
   istnieje, to no-op; lokalnie i w CI umożliwia reset od zera. Istniejących plików migracji M1 nie
   zmienia.
2. Każda migracja dodana w M1 musi być no-opem dla bazy, która ma już stan z chmury (idempotentna,
   `IF NOT EXISTS`), i nie może zmieniać polityk, funkcji ani danych. Poza migracją z pkt 1 M1 nie
   planuje innych migracji.
3. `supabase/seed.sql` zawiera wyłącznie dane wymyślone: po jednym koncie dla każdej roli
   `app_role`, jedno konto bez roli, adresy w domenie zarezerwowanej (`@example.test`), kilka smaków,
   lokalizacji (mroźnia, punkty, klient B2B), partii, ruchów, zamówień B2B i zapotrzebowań, tyle, by
   każda karta F-NN miała dane do testu. Konta Auth zakłada seed przez wstawienie do `auth.users` i
   `auth.identities` (wzorzec Supabase local), z jawnym hasłem testowym (ADR-003 pkt 5).
4. Operacje destrukcyjne z historii migracji działają lokalnie na pustej bazie i nie wymagają zmian;
   zasada na przyszłość: bazy produkcyjnej nigdy nie odtwarza się z migracji, nowa produkcja (ADR-002)
   dostaje migracje przyrostowo.
5. Typy `src/integrations/supabase/types.ts` M1 tylko porównuje z typami wygenerowanymi z lokalnej
   bazy (`supabase gen types`) i opisuje różnice w raporcie; podmiana typów to zadanie po M1, bo może
   zmienić wynik `tsc`.

## Rozważane opcje

- **A. Nowa migracja `ADD VALUE IF NOT EXISTS` przed `20260305230827` (wybrana).** Bez edycji
  historii, bez skutku w chmurze.
- **B. Edycja migracji `20260305230827`.** Łamie zasadę niezmienności migracji i rozjeżdża sumy w
  historii chmury; odrzucona.
- **C. Dodanie wartości w seedzie albo w `shctl db`.** Seed działa po migracjach, więc reset i tak się
  wywraca; odrzucona.

## Konsekwencje

- Kryteria zadań z bazą (`db_migracja: true`): `shctl db reset` od zera przechodzi, job `baza` w CI
  zielony, seed nie zawiera danych osobowych (sprawdzenie: domena `@example.test`, brak adresów
  i nazwisk z `docs/00-analiza`), migracja M1 jest idempotentna.
- Migracja z sygnaturą wcześniejszą niż ostatnia w chmurze wymagałaby `--include-all` przy
  `supabase db push` do obecnej chmury; nie dotyczy, bo obecnej chmury nie migrujemy (ADR-002).
- Cofnięcie: usunięcie migracji i seeda (lokalnie bez skutku dla chmury).
