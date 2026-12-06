# ADR-019: Stany punktu trasy i dwuetapowe potwierdzenie odbioru dostawy (N6)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Zlecenie N6 (specyfikacja w rewizji `2a95ac4`, zaakceptowana 2026-12-06 z propozycjami odpowiedzi
  1–7): CHECK `delivery_points.status in ('pending','delivered')` z migracji `20260206140828_…`
  odrzuca „Częściowa dostawa” i „Nie dostarczono” (B-405, W-28); kierowca i logistyk przy dostawie od
  razu ustawiają `recipient_confirmed = true`, więc lista odbiorcy jest pusta (B-502, W-29).
- Decyzja właściciela (W-T31, wariant A): kierowca albo logistyk zapisuje dostawę (ruchy auto →
  odbiorca i stan zamówienia jak po N5), potwierdzenie odbioru ustawia odbiorca; potwierdzenie
  wysłane przez kierowcę punktu (starsza wersja ekranu) baza pomija bez błędu (W-29 R1, Z5). Odbiorca
  tylko potwierdza, cofnięcie zostaje dla zarządu (pytanie 6).
- Stan bazy: polityki UPDATE `delivery_points` (permisywne, sumują się): „Drivers can update own
  deliveries” (`driver_id = auth.uid()`), „POS leader can confirm delivery receipt”
  (`is_pos_leader_for_location`), „B2B client can confirm delivery receipt”
  (`is_b2b_client_for_location`, typy `b2b` i `b2b_virtual`), „Admins/Warehouse can manage
  deliveries”. Strażnik N3 `private.straz_odbiorcy_dostawy()` (ADR-010 pkt 4, BEFORE UPDATE):
  przepuszcza wywołania spoza `authenticated`, kierowcę punktu (`OLD.driver_id`) i zarząd; pozostałym
  (odbiorcy, magazyn) pozwala zmienić tylko `recipient_confirmed` i `recipient_confirmed_at`.
- Widoki i funkcje bazy już traktują `partial` jak dostawę (`20260430120720_…`); ruchy towaru robi
  ekran (INSERT `inventory_moves`), a stan auta pilnuje `check_negative_stock`.

## Decyzja

1. **CHECK stanów punktu (W-28).** Migracja N6 zastępuje ograniczenie `delivery_points_status_check`
   (nazwę worker potwierdza w katalogu bazy przed zapisem migracji) nowym: `status in ('pending',
   'delivered', 'partial', 'failed')` (`drop constraint if exists` + `add constraint`). Poszerzenie
   zbioru wartości: istniejące wiersze go spełniają, stary ekran zapisuje te same wartości.
2. **Strażnik potwierdzenia odbioru (W-29).** Nowa funkcja `private.straz_potwierdzenia_odbioru()`
   (`plpgsql`, SECURITY INVOKER, `set search_path = ''`, `revoke all … from public, anon`, `grant
   execute … to authenticated`) i trigger `straz_potwierdzenia_odbioru` BEFORE UPDATE `for each row` na
   `public.delivery_points`. Funkcja N3 `straz_odbiorcy_dostawy` się nie zmienia (osobny trigger
   odpala się po niej, kolejność alfabetyczna; wynik od kolejności nie zależy). Warunki po kolei:
   1. `current_user <> 'authenticated'` → przepuść (`service_role`, funkcje SECURITY DEFINER,
      migracje, seed).
   2. `public.is_admin_or_ceo(auth.uid())` → przepuść (zarząd jak dziś: potwierdza i cofa).
   3. Kierowca punktu (`OLD.driver_id is not distinct from auth.uid()`, także `logistics` jako
      kierowca): `NEW.recipient_confirmed := OLD.recipient_confirmed`, `NEW.recipient_confirmed_at :=
      OLD.recipient_confirmed_at`, przepuść. Potwierdzenie wysłane przez starszą wersję ekranu jest
      pominięte bez błędu; `status`, `delivered_at`, `signature_data` zapisują się (W-29/K5).
   4. Pozostali (odbiorca, także magazyn, który po N3 i tak zmienia tylko te dwie kolumny):
      - `OLD.recipient_confirmed = true` i `NEW.recipient_confirmed = false` → `42501` „Brak uprawnień
        do cofnięcia potwierdzenia odbioru” (W-29/K4, R5);
      - `NEW.recipient_confirmed = OLD.recipient_confirmed` (powtórne „Potwierdź odbiór” albo zapis
        bez potwierdzenia): `NEW.recipient_confirmed_at := OLD.recipient_confirmed_at`, przepuść bez
        błędu (pierwsza data potwierdzenia zostaje);
      - `false → true` → przepuść (potwierdzenie z datą z ekranu).
   Wywołania `auth.uid()` i funkcji ról w postaci `(select …)`; komunikat bez identyfikatorów i
   danych osobowych.
3. **Konto kierowcy będące też odbiorcą** (karta W-29, przypadki brzegowe): reguła kierowcy ma
   pierwszeństwo (pkt 2.3), jak w strażniku N3. Takie konto nie potwierdza odbioru własnej dostawy;
   potwierdza inny odbiorca tej lokalizacji albo zarząd. Seed i fikstury nie mają takich kont.
4. **Polityki `delivery_points` bez zmian.** Nazwy, role i wyrażenia polityk zostają (sumy w
   `katalog.sql` bez zmian), funkcje `is_pos_leader_for_location` i `is_b2b_client_for_location` też.
   Potwierdzenie przez odbiorcę bez sprawdzania aktualnej roli zostaje jak dziś (znany stan, macierz
   uprawnień); nowa reguła „bez cofania” działa dla każdego konta poza zarządem i kierowcą punktu, więc
   konto bez roli też jej podlega.
5. **Ekran (ADR-021).** `useConfirmDelivery` i `useConfirmLogisticsDelivery` przestają wysyłać
   `recipient_confirmed` i `recipient_confirmed_at`; lista `useIncomingDeliveries` obejmuje `status in
   ('delivered','partial')` (W-29 R2). Dzięki temu dwuetapowy odbiór działa także na starej bazie
   (bez strażnika), a strażnik chroni bazę przed starszą wersją ekranu.
6. **Dowody.** Nowy plik `supabase/tests/rls_dostawy_odbior.sql` (asercje z B-405 i B-502 w nazwie):
   - W-28/K3: zapis `partial` i `failed` przez kierowcę punktu przechodzi; wartość spoza CHECK daje
     `23514` i wiersz bez zmian.
   - W-29/K5: `driver` i `logistics` jako kierowca punktu zapisują `status = 'delivered'` i
     `'partial'` z `recipient_confirmed = true` i datą: bez błędu, `status` i `delivered_at`
     zapisane, `recipient_confirmed = false` i `recipient_confirmed_at` bez zmian, punkt spełnia filtr
     listy odbiorcy; `admin`, `ceo` zapisują potwierdzenie jak dziś.
   - W-29/K4: `pos_leader` i `b2b_client` z potwierdzoną dostawą ustawiają `false`: `42501`, wiersz bez
     zmian; to samo konto bez aktualnej roli i `warehouse`; `admin`, `ceo` cofają jak dziś;
     powtórne potwierdzenie `true → true` bez błędu i z pierwszą datą.
   - Pozytywne: `pos_leader` i `b2b_client` (punkt `b2b_virtual`) potwierdzają `false → true`.
   - Regresja: komórki `delivery_points` w `rls_macierz.sql` bez zmian (sonda `set name = name` nie
     zmienia potwierdzenia), asercje N3 z B-106 w `rls_luki.sql` bez zmian.

## Rozważane opcje

- **A. Poszerzony CHECK + osobny strażnik potwierdzenia, pomijający potwierdzenie kierowcy (wybrana).**
  Zgodne z decyzją właściciela (Z5): stara wersja ekranu działa bez błędu, a odbiór i tak czeka na
  odbiorcę; funkcja N3 i polityki bez zmian.
- **B. Odmowa (`42501`) dla potwierdzenia wysłanego przez kierowcę.** Odrzucona: stara wersja ekranu
  kierowcy dostałaby błąd przy każdej dostawie (sprzeczne z Z5 i ze zgodnością wstecz).
- **C. Rozszerzenie funkcji N3 `straz_odbiorcy_dostawy`.** Odrzucona: zmienia obiekt N3 i jego sumę w
  `katalog.sql`, a cofnięcie N6 musiałoby przywracać treść N3; osobny trigger cofa się jednym `drop`.
- **D. Warunek stanu dostawy przy potwierdzeniu (`delivered`/`partial`) w strażniku.** Odrzucona w N6:
  karta go nie wymaga, ekrany pokazują tylko takie dostawy, a dzisiejsze asercje odbiorców w
  `rls_luki.sql` potwierdzają punkty z seeda bez względu na stan; kandydat do macierzy uprawnień.
- **E. Nowy stan zamiast CHECK (tabela słownikowa, typ wyliczeniowy).** Odrzucona: większa zmiana
  schematu i typów `src/integrations/supabase/types.ts`, bez korzyści dla N6.

## Konsekwencje

- „Częściowa dostawa” i „Nie dostarczono” zapisują się na nowej bazie; na starej bazie w chmurze dalej
  dają „Błąd przy potwierdzeniu” do czasu nowej bazy produkcyjnej (ryzyko przyjęte przez właściciela).
- Dostawy potwierdzone przez kierowcę przed zmianą zostają potwierdzone (W-29 R6, bez poprawiania
  danych).
- Logistyk z „Nie dostarczono” nie zeruje już potwierdzenia (ekran go nie wysyła, strażnik i tak by je
  pominął); dostawa `failed` nie trafia na listę odbiorcy.
- Cofnięcie (ADR-021): nowa migracja z `drop trigger if exists straz_potwierdzenia_odbioru on
  public.delivery_points`, `drop function if exists private.straz_potwierdzenia_odbioru()` i
  przywróceniem CHECK `('pending','delivered')` dopiero po zamianie wierszy `partial`/`failed` (decyzja
  właściciela przy cofaniu, bo zmienia dane).
