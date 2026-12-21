# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N17 (W-89–W-91) zmienia role, tablicę logistyki i menu klienta B2B. Migracje i testy działają
na lokalnym Supabase i w CI z danymi syntetycznymi. Nie potrzeba nowych kont, kluczy ani materiałów
(informacja dla właściciela przy briefie, 2026-12-20).

## Konta i dostępy

- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy: migracje tylko lokalnie i w CI, bez publikacji w Lovable bez decyzji właściciela)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Klucze testowe usług (nie dotyczy: lokalny Supabase z kluczami lokalnymi)

## Limity i płatności usług

- [-] Limit minut GitHub Actions (nie dotyczy: repo publiczne)

## Materiały

- [-] Design, logotyp, teksty (nie dotyczy: istniejący design v2 z N12; uwagi właściciela opisane w `zrodlo.md`)
