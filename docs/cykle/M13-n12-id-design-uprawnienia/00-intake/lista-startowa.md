# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N12 (W-61–W-70) zmienia migracje (numer zamówienia B2B, matryca uprawnień), kod `src/`
(wygląd v2, nawigacja, matryca) i testy. Migracje biegną lokalnie i w CI jak w N1–N11; czcionka Inter
z materiału designu (licencja OFL) trafia do repo, bez nowej usługi. Jedyny materiał zewnętrzny,
design v2, właściciel już dostarczył.

## Konta i dostępy

- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy: decyzja właściciela 2026-12-05, agent nie dotyka starej bazy ani Lovable; migracje N12 tylko lokalnie i w CI, zmiany trafiają do Lovable przez synchronizację GitHuba bez publikacji)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Nowe klucze lub zmienne (nie dotyczy: testy używają lokalnych kluczy z `supabase status` w jobach CI `test`, `baza`, `integracja`, `e2e`, jak w N1–N11)

## Limity i płatności usług

- [-] Limity i płatności usług (nie dotyczy: CI GitHub Actions działało w N1–N11; czcionka lokalna zamiast Google Fonts, bez nowych usług)

## Materiały

- [x] Design v2 ekranów ról (W-62–W-69), dostarczony 2026-12-08 jako „Lodowato Design System.zip” w folderze właściciela; rozpakowany do `docs/00-intake/zrodla/design-v2/` w PR etapu 00-intake; sprawdzenie: pliki `ui_kits/craftos/*V2.jsx`, `ShellV2.jsx`, `MobileShell.jsx`, `tokens/`, `fonts/` w repo
- [-] Projekt ekranu matrycy uprawnień, ekranów bez v2 (logowanie, kierowca) i „Przeglądu firmy” (nie dotyczy: matryca w stylu designu v2 z gotowych komponentów, W-69 Z9; ekrany bez v2 zostają; „Przegląd firmy” poza N12 według pytania 3)
