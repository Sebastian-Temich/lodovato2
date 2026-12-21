# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N18 (W-92–W-96) zmienia logowanie, hasła i zakładanie kont. Realizacja działa na lokalnym
Supabase i w CI (ustawienia logowania w `supabase/config.toml`, dane syntetyczne). Kroki w panelu
Supabase w chmurze robi właściciel przed produkcją; są w specyfikacji („Kroki ręczne właściciela”) i
trafią do planu jako zadania właściciela, nie blokują realizacji.

## Konta i dostępy

- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy realizacji: ustawienia logowania lokalnie i w CI; wyłączenie rejestracji i wymagania hasła w chmurze ustawia właściciel przed produkcją)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Serwer poczty (SMTP) do resetu hasła e-mailem (nie dotyczy: decyzja właściciela 2026-12-21, na razie bez e-maili; firmowy SMTP podłączy później)

## Limity i płatności usług

- [-] Limit minut GitHub Actions (nie dotyczy: repo publiczne)

## Materiały

- [-] Design, logotyp, teksty (nie dotyczy: ekrany w stylu istniejącego ekranu logowania i okien administratora, design v2 z N12; teksty w kartach)
