# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N15 (W-82–W-84) to dokumentacja i jedna pozycja menu. Zrzuty ekranu robi Playwright w CI na
lokalnym Supabase z danymi syntetycznymi (`supabase/seed.sql`), bez dostępu do chmury. Nie potrzeba
nowych kont, kluczy ani materiałów (brief zaakceptowany 2026-12-16).

## Konta i dostępy

- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy: zrzuty i testy tylko na lokalnej bazie w CI; decyzja właściciela 2026-12-05, bez publikacji w Lovable)
- [-] Konto usługi hostującej dokumentację, np. strona www (nie dotyczy: dokumentacja w repo i w aplikacji; strona www poza zakresem)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Klucze testowe usług (nie dotyczy: zrzuty z lokalnego Supabase w CI z kluczami lokalnymi; mapy z atrapą OSM jak w N14)

## Limity i płatności usług

- [-] Limit minut GitHub Actions (nie dotyczy: repo publiczne, joby zrzutów w tym samym runnerze co `e2e`)

## Materiały

- [-] Design, logotyp, teksty (nie dotyczy: pozycja menu w istniejącym designie v2 z N12, `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`; treść instrukcji powstaje z obecnych `docs/uzytkownik/`)
