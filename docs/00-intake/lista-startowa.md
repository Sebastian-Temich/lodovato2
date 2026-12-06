# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N6 (W-28–W-33) zmienia migracje, cztery pliki ekranu i testy w repo i działa na lokalnym
Supabase oraz w CI (klucze lokalne z `supabase status`), tak jak N1–N5. Nie potrzebuje niczego nowego
od właściciela.

## Konta i dostępy

- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy: decyzja właściciela 2026-12-05, agent nie dotyka starej bazy ani Lovable; migracja N6 nie jest stosowana w chmurze, a zmiany ekranu trafiają do Lovable tylko przez synchronizację GitHuba bez publikacji)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Nowe klucze lub zmienne (nie dotyczy: testy używają lokalnych kluczy z `supabase status` w jobach CI `baza`, `integracja`, `e2e`, jak w N1–N5; konta testowe ról są w seedzie i fiksturach i nie trafiają do dokumentów)

## Limity i płatności usług

- [-] Limity i płatności usług (nie dotyczy: CI GitHub Actions działało w N1–N5, zlecenie nie dodaje usług)

## Materiały

- [-] Design, teksty, logotypy (nie dotyczy: zmiana bez nowych ekranów i tekstów; ekrany wszystkich ról bez zmian wyglądu)
