# Lista startowa

Wszystko zewnętrzne, czego realizacja potrzebuje od właściciela: konta, dostępy, domeny, klucze
testowe, limity i płatności usług, materiały. Spisuje ją `sh-intake` na początku zlecenia jedną listą,
a orkiestrator zaznacza pozycję po potwierdzeniu właściciela (na `main`).

`shctl task ready` i `shctl task dispatch` nie startują realizacji, dopóki jest tu choć jedno pole
`- [ ]`. Pole bez zastosowania: `- [-] treść (nie dotyczy: powód)`.

Wartości sekretów nigdy nie trafiają do tego pliku: właściciel wpisuje je do `.env.local` w repo głównym
albo do panelu usługi, a tu tylko potwierdza, że są.

Format pozycji: `- [ ] CO, PO CO (W-NN), JAK: kroki dla właściciela; GDZIE wpisać; JAK sprawdzimy`.

Zlecenie N14 (W-79–W-81) używa OpenStreetMap: kafelki mapy i wyszukiwanie adresu (Nominatim) są
publiczne, bez konta i klucza (decyzja właściciela 2026-12-14). Biblioteki Leaflet i react-leaflet są
już w `package.json`. Nie potrzeba nowych kont, kluczy ani materiałów.

## Konta i dostępy

- [-] Konto dostawcy map, np. Google Maps Platform (nie dotyczy: decyzja właściciela 2026-12-14, OpenStreetMap bez konta)
- [-] Dostęp do panelu Supabase w chmurze albo do Lovable (nie dotyczy: decyzja właściciela 2026-12-05, migracje N14 tylko lokalnie i w CI; staging przy produkcji, decyzja 2026-12-14)

## Domeny i DNS

- [-] Domena lub DNS (nie dotyczy: zlecenie nie zmienia hostingu)

## Klucze testowe i zmienne

- [-] Klucz API map lub wyszukiwania adresów (nie dotyczy: OpenStreetMap i Nominatim działają bez klucza; testy w CI używają atrapy wyszukiwania, bez sieci do OSM)

## Limity i płatności usług

- [-] Płatny plan usługi map (nie dotyczy: limit Nominatim 1 zapytanie na sekundę wystarcza dla kilkudziesięciu punktów, wyszukiwanie tylko na kliknięcie administratora; ryzyko opisane w specyfikacji)

## Materiały

- [-] Design (nie dotyczy: mapa w istniejących oknach i widokach designu v2 z N12, `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`; brakujące ekrany jako założenia w kartach)
