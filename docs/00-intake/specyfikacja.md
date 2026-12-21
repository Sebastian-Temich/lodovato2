# Specyfikacja: N18 Hasła i konta

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-21T21:49Z.

## Cel i kontekst

Przy odbiorze N17 właściciel zapytał, jak nowy użytkownik dostaje się do platformy, i zlecił zmianę:
konta zakłada administrator, użytkownik zmienia hasło sam, zapomniane hasło da się zresetować, a przy
pierwszym logowaniu trzeba zmienić hasło nadane przez administratora (decyzje 2026-12-21 w
`docs/decyzje.md`). Stan obecny projektu: specyfikacje i karty w `docs/cykle/*/00-intake/`, ostatni cykl
`docs/cykle/M18-n17-poprawki-przed-produkcja/` (jedna rola administratora, W-89).

Stan w kodzie (przegląd 2026-12-21):

- ekran logowania ma „Zarejestruj się” (samodzielna rejestracja, konto trafia na „Oczekiwanie na rolę”), a
  rejestracja jest włączona w ustawieniach Auth (domyślne, brak `[auth]` w `supabase/config.toml`);
- administrator zakłada konto i „Resetuj” ustawia hasło (min. 6 znaków) przez edge function
  `admin-users`; hasło działa bez końca;
- „Zapomniałeś hasła?” wysyła e-mail z linkiem na `/login`, gdzie nie ma formularza nowego hasła;
- użytkownik nie ma gdzie zmienić hasła.

Rezultat: przed produkcją każdy pracownik ma własne hasło, którego nie zna administrator, konta powstają
tylko z ręki administratora, a zapomniane hasło da się odzyskać bez poczty.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Administrator | Zakłada konta i resetuje hasła, nie zna haseł pracowników | „Użytkownicy”: dodawanie, „Resetuj” z hasłem tymczasowym |
| Wszyscy użytkownicy (wszystkie role) | Własne hasło, zmiana hasła, pomoc przy zapomnianym haśle | „Zmień hasło” w nagłówku; ekran „Ustaw własne hasło” przy haśle tymczasowym |
| Osoba bez konta | Nie założy konta sama | Brak rejestracji |

## Zakres

W zakresie:

- W-92: konta zakłada tylko administrator (bez rejestracji w aplikacji i na serwerze);
- W-93: hasło tymczasowe i wymuszona zmiana przed wejściem do panelu (nowe konto, „Resetuj”, wszystkie
  konta istniejące przy wdrożeniu), blokada danych na serwerze;
- W-94: „Zmień hasło” dla każdego użytkownika;
- W-95: „Zapomniałeś hasła?” bez e-maila, z informacją o kontakcie z administratorem;
- W-96: zasada hasła w aplikacji i na serwerze;
- instrukcje ról (`docs/uzytkownik/`, rozdziały o logowaniu i haśle), zrzuty i dokumentacja techniczna;
- odnośniki do dokumentów wydania N17 w `docs/techniczna/` i `README.md` po przeniesieniu cyklu do
  archiwum (zrobione w PR tej specyfikacji, bez zadania w planie).

Poza zakresem:

- e-maile: reset linkiem, zaproszenia, potwierdzanie adresu (po podłączeniu firmowego SMTP przez
  właściciela, osobne zlecenie);
- logowanie dwuetapowe, blokada konta po nieudanych próbach (poza limitem Auth), wygasanie haseł;
- zmiana adresu e-mail i imienia przez użytkownika, lista urządzeń;
- produkcja, staging, publikacja w Lovable (ustawienia Auth w chmurze robi właściciel).

## Wymagania

### W-92: Konta zakłada tylko administrator (musi)

Jako właściciel chcę, aby konta zakładał tylko administrator, aby do platformy nie dostała się osoba
spoza firmy.

- Given ekran logowania, when się wyświetli, then nie ma „Zarejestruj się”.
- Given samodzielna rejestracja z pominięciem ekranu, when ktoś ją wywoła, then serwer odmawia.
- Given administrator, when zakłada konto z rolą i hasłem, then konto powstaje z tą rolą i hasłem
  tymczasowym.

### W-93: Wymuszona zmiana hasła tymczasowego (musi)

Jako właściciel chcę, aby każdy użytkownik ustawił własne hasło przed wejściem do panelu, aby
administrator nie znał haseł pracowników.

- Given konto z hasłem tymczasowym (nowe, po „Resetuj” albo istniejące przy wdrożeniu), when loguje
  się, then widzi tylko „Ustaw własne hasło” i nie ma dostępu do danych, także na serwerze.
- Given poprawne nowe hasło, when użytkownik je ustawi, then trafia do panelu, a kolejne logowania
  prowadzą prosto do panelu.
- Given „Resetuj”, when administrator nada hasło tymczasowe, then użytkownik jest wylogowany na
  wszystkich urządzeniach.

### W-94: Zmiana hasła przez użytkownika (musi)

Jako użytkownik chcę zmienić hasło sam, aby nie prosić o to administratora.

- Given zalogowany użytkownik, when klika „Zmień hasło” i poda obecne oraz poprawne nowe hasło, then
  hasło się zmienia, a inne urządzenia są wylogowane.
- Given złe obecne hasło, when zatwierdza zmianę, then hasło się nie zmienia.

### W-95: Zapomniane hasło bez e-maila (musi)

Jako użytkownik, który zapomniał hasła, chcę wiedzieć, co zrobić, aby odzyskać dostęp.

- Given ekran logowania, when użytkownik klika „Zapomniałeś hasła?”, then widzi informację o kontakcie
  z administratorem i aplikacja nie wysyła e-maila.

### W-96: Zasada hasła (musi) (bez karty: wspólna reguła W-92–W-94, bez własnego ekranu)

Jako właściciel chcę jednej zasady hasła, aby hasła nie były zbyt proste.

- Given dowolne miejsce ustawiania hasła (konto, „Resetuj”, „Ustaw własne hasło”, „Zmień hasło”), when
  hasło ma mniej niż 8 znaków albo nie ma litery albo cyfry, then zapis jest odrzucony z komunikatem
  „Hasło musi mieć co najmniej 8 znaków, literę i cyfrę”.
- Given takie hasło wysłane z pominięciem ekranu, when trafi na serwer, then serwer je odrzuca (ustawienia
  Auth albo wyzwalacz w bazie według ADR w 04-plan i walidacja `admin-users`).
- Given „Ustaw własne hasło” albo „Zmień hasło”, when nowe hasło jest równe tymczasowemu albo obecnemu,
  then zapis jest odrzucony.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-92 | `funkcje/W-92.md` | pelna (uprawnienia, auth) | Ekran logowania i okno „Dodaj użytkownika” designu v2 (N12) |
| W-93 | `funkcje/W-93.md` | pelna (auth, RLS, wieloetapowy przebieg) | Nowy ekran „Ustaw własne hasło” w stylu ekranu logowania (brak w designie); okno „Resetuj hasło” |
| W-94 | `funkcje/W-94.md` | pelna (auth) | Nowe okno „Zmień hasło” w stylu okien panelu administratora (brak w designie); nagłówki paneli |
| W-95 | `funkcje/W-95.md` | skrocona | Ekran logowania designu v2 |
| W-96 | bez karty (reguła wspólna) | — | — |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. Realizacja nie potrzebuje nowych
kont, kluczy ani materiałów (wszystkie pozycje „nie dotyczy”); kroki w chmurze są niżej.

## Typ projektu

Web (przejęta SPA z Lovable, backend Supabase), bez zmian.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest (ekrany logowania, „Ustaw własne hasło”, „Zmień hasło”, okna administratora), pgTAP (blokada danych dla hasła tymczasowego, migracja stanu kont, testy pozytywne i negatywne), testy integracyjne Auth i `admin-users` na lokalnym Supabase, Playwright 1.61.1 chromium + webkit (pierwsze logowanie, reset, zmiana hasła) |
| Dodatkowe punkty DoD | Testy uprawnień pozytywne i negatywne; migracje zgodne wstecz; seed i fikstury e2e logują się kontami z ustawionym hasłem (bez zatrzymania na „Ustaw własne hasło”) albo przechodzą ten ekran; hasła nie trafiają do logów, zrzutów ani dokumentów |
| Ograniczenia runnera | Przeglądarki nie startują w sandboxie: E2E i zrzuty tylko w CI |
| Kroki ręczne właściciela | Ustawienia Auth w chmurze przed produkcją (niżej) |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt bez zmian: Supabase Auth (wyłączona rejestracja i zasada hasła na serwerze; miejsce ustawień rozstrzyga ADR, patrz ryzyko „Ustawienia Auth a ADR-002”), stan „hasło tymczasowe” w bazie z blokadą w politykach, edge function `admin-users`, ekrany React; bez nowych zależności | Wzór N12–N17; Supabase Auth ma wbudowane wyłączenie rejestracji i wymagania hasła |
| Alternatywa | Wymuszenie zmiany tylko w aplikacji (bez blokady na serwerze) | Prostsze, ale konto z hasłem tymczasowym czytałoby dane z pominięciem ekranu; właściciel chce zmiany „przed zalogowaniem” |

## Hosting

Bez zmian (`docs/konfiguracja.md`, pole `hosting`).

## Design

Ekrany logowania, nagłówki paneli i okna administratora są w designie v2 (N12,
`docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`). Nowy ekran „Ustaw własne hasło”
i okno „Zmień hasło” nie mają projektu: powstają w stylu ekranu logowania i okien panelu (założenie w
kartach W-93 i W-94). Właściciel niczego nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Akceptacja specyfikacji i planu, odbiór kamienia M28.
- Przed produkcją, w panelu Supabase w chmurze (krok z właścicielem przy wdrożeniu): wyłączenie
  samodzielnej rejestracji (Authentication, Sign In / Providers, „Allow new users to sign up”) i wymagania
  hasła (min. 8 znaków, litery i cyfry). Plan zapisze je jako zadania właściciela z dokładnymi krokami.
- Po wdrożeniu przekazanie pracownikom informacji, że przy pierwszym logowaniu ustawią własne hasło.
- Później: podłączenie firmowego SMTP (osobne zlecenie przywróci reset e-mailem).

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | ADR w 04-plan: hasła i konta. Wiadomo: rejestracja wyłączona w Auth; hasło nadane przez administratora jest tymczasowe; konto tymczasowe bez dostępu do danych do zmiany hasła, natychmiast po „Resetuj”; „Resetuj” i zmiana hasła unieważniają inne sesje; zmiana wymaga obecnego hasła. Plan rozstrzyga: miejsce stanu „hasło tymczasowe” (tabela czy metadane Auth, kto może go zmienić); blokada w politykach, RPC i edge functions z kluczem service_role (`admin-users`, `update-b2b-order`, które omijają RLS i muszą same odmawiać kontu tymczasowemu); sposób sprawdzenia obecnego hasła; wylogowanie sesji i czas utraty dostępu z wydanym tokenem (W-93/K5 natychmiast przez stan w bazie, W-94/K4 najpóźniej do wygaśnięcia tokenu); kolejność kroków „Resetuj” (W-93 R9); testy pozytywne i negatywne dla każdej roli |
| Ustawienia Auth a ADR-002 i Lovable | tak | ADR w 04-plan: gdzie egzekwować wyłączenie rejestracji i zasadę hasła na serwerze. Wiadomo: ADR-002 pkt 3 i komentarz w `supabase/config.toml` celowo wykluczają sekcję `[auth]`, bo synchronizacja Lovable mogłaby zastosować ją do starej bazy w chmurze, a właściciel zdecydował nie zmieniać starego Supabase (`docs/decyzje.md`, 2026-12-05). Plan rozstrzyga: sekcja `[auth]` (zmiana ADR-002 pkt 3 z oceną, czy Lovable stosuje `config.toml` do działającej bazy, i decyzją właściciela w checkpoincie planu) albo egzekwowanie bez `[auth]` (wyzwalacz lub hak Auth w migracji, walidacja w `admin-users`) z ustawieniami chmury tylko jako krok właściciela |
| Płatności | nie | — |
| Dane osobowe | nie | Dane kont bez zmian (imię, e-mail); hasła tylko w Supabase Auth, nigdy w logach, tabelach aplikacji, dokumentach i zrzutach |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | ADR w 04-plan: migracja stanu kont zgodna wstecz. Wiadomo: przy wdrożeniu wszystkie istniejące konta dostają stan „hasło tymczasowe”; stara wersja aplikacji nie zna tego stanu, więc blokada na serwerze jest jedyną ochroną w otwartych kartach. Ryzyko niedostępności: stara wersja aplikacji nie ma ekranu „Ustaw własne hasło”, więc między ustawieniem stanu kont a publikacją nowej wersji nikt nie wejdzie do panelu. Plan rozstrzyga: kształt migracji (expand) i oddzielenie schematu od ustawienia stanu kont (osobna migracja albo krok tuż przed publikacją), kolejność baza → aplikacja bez okna niedostępności, `supabase db reset` od zera, seed i fikstury e2e (konta testów z ustawionym hasłem) |
| Upload plików, integracje zewnętrzne | nie | Bez e-maili i SMTP w N18 |
| Płatne usługi, sekrety, nowe konta | nie | Kroki w chmurze robi właściciel bez nowych kont i opłat |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | ok. 4–5: stan „hasło tymczasowe” z blokadą w bazie i migracją; konta tylko przez administratora z „Wygeneruj” i zasadą hasła (ekran logowania, `admin-users`, ustawienia Auth); ekran „Ustaw własne hasło” z przekierowaniem; „Zmień hasło” w nagłówkach; dokumentacja wydania z instrukcjami i zrzutami |
| Czas kalendarzowy | 2–3 dni |
| Czas właściciela | ok. 1,5 h (akceptacje, odbiór lokalny, kroki w chmurze przed produkcją) |

## Tryb procesu

Tryb M: logowanie, hasła i dostęp do danych (auth i RLS) z migracją stanu kont, więcej niż 3 zadania.
Zlecono 2026-12-21T21:49Z (UTC).

## Do potwierdzenia

Odpowiedzi właściciela na pytania 1–7 (2026-12-21, „Akceptuje”) są w kartach jako ustalenia. Założenia
bez pytania:

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| Z1 | W-92 | Konta bez roli z dawnej samodzielnej rejestracji | Zostają; administrator nadaje im rolę jak dziś albo je usuwa | luka bez pytania |
| Z2 | W-93 | Lider punktu i kierowca na wspólnym telefonie po „Resetuj” | Wylogowani jak wszyscy; logują się hasłem tymczasowym i ustawiają własne | luka bez pytania |
| Z3 | W-93 | Konto administratora przy wdrożeniu | Też ustawia własne hasło przy pierwszym logowaniu po wdrożeniu | luka bez pytania |
| Z4 | W-94 | „Zmień hasło” w wąskim nagłówku telefonu (punkt sprzedaży, klient B2B) | Ikona kłódki z napisem dla czytnika ekranu, obok „Wyloguj” | luka bez pytania |
| Z5 | W-94 | Ekran „Oczekiwanie na rolę” (konto bez roli) i „Brak widoków” (rola bez widoków) | Pierwszy bez „Zmień hasło”, tylko „Wyloguj”; drugi z „Zmień hasło” | luka bez pytania |
| Z7 | W-94 | Jak szybko inne urządzenia tracą dostęp po zmianie hasła przez użytkownika | Najpóźniej po godzinie (czas jednego logowania); natychmiast tylko przy „Resetuj” | luka po review (wynik techniczny Supabase Auth) |
| Z6 | W-95 | Dane kontaktowe administratora w informacji | Ogólny tekst bez numeru i adresu | luka bez pytania |
