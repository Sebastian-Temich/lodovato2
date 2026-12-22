# Migracje i plan cofnięcia

[Spis treści](README.md)

Lista obejmuje wszystkie 90 plików z `supabase/migrations/`, w kolejności wykonania.

## Zasady

- Istniejącej migracji nie edytuje się ani nie usuwa. Zmianę i cofnięcie robi **nowa migracja**.
- Migracje są zgodne wstecz: najpierw dodaj, potem przenieś użycie, usuń w kolejnym wydaniu.
- Cofnięcie aplikacji zwykle nie wymaga cofnięcia bazy, bo poprzednia wersja działa na nowym schemacie.
- Lokalnie cofasz zmianę, usuwając nowy, niescalony plik i wykonując `shctl db reset --projekt lodovato`.
- Migracja, która kasuje albo nadpisuje dane, nie ma cofnięcia. Dane wracają tylko z kopii zapasowej.
- Cofając kilka migracji, idź od najnowszej do najstarszej.
- Po cofnięciu popraw testy, które opisują stan bazy: `katalog.sql` i `rls_macierz.sql`.

Pełne polecenia cofnięcia dla zleceń N2–N18 są w nagłówku pliku migracji albo w dokumencie wydania
([historia wydań](README.md)). Kolumna „Cofnięcie” podaje ich skrót. N1, N8 i N11 nie miały migracji.

## Schemat początkowy (Lovable i M1)

Te migracje powstały przed wprowadzeniem planów cofnięcia. Kolumna „Cofnięcie” opisuje, co musiałaby
zrobić nowa migracja; powstała z lektury plików SQL i tych cofnięć nikt nie wykonywał. Wiele z tych obiektów zmieniły później zlecenia N2–N14, więc przed cofnięciem
sprawdź, czy nowszy kod z nich nie korzysta.

| Plik | Zmiana | Cofnięcie |
|---|---|---|
| [20260206140828](../../supabase/migrations/20260206140828_f78ce581-6e84-4204-b891-f3696074ea57.sql) | Schemat bazowy: role, 15 tabel, polityki, funkcje ról, profil nowego konta, smaki | Brak; to podstawa bazy. Zamiast cofać, odtwórz bazę z kopii |
| [20260209215151](../../supabase/migrations/20260209215151_23d40554-2363-47e3-bd67-68a40ce0c3e3.sql) | Funkcja `to_date_immutable`, jedna partia smaku na dzień | Indeks usunięto w 20260304230716; usuń funkcję |
| [20260209215158](../../supabase/migrations/20260209215158_6958a9e7-87dd-4067-9c03-ef4da2f54c8d.sql) | `search_path` w `to_date_immutable` | Treść funkcji z 20260209215151 |
| [20260209215236](../../supabase/migrations/20260209215236_4a73e584-3180-475e-9b79-0123b756dca7.sql) | `inventory_moves`, `point_employees`, `b2b_allocations`, widok `current_stock`, lokalizacja mroźni | Brak; stan magazynu zależy od `inventory_moves`. Tylko kopia |
| [20260209215241](../../supabase/migrations/20260209215241_0348a4e6-3a61-454b-84a0-c74ad0699cb2.sql) | `current_stock` z `security_invoker` | Nie cofać: widok ominąłby RLS |
| [20260209224049](../../supabase/migrations/20260209224049_542ca64d-3fca-457f-8219-bc7feae4b5b5.sql) | `delivery_items.batch_id` | Usuń kolumnę; traci powiązanie dostaw z partiami |
| [20260209230713](../../supabase/migrations/20260209230713_ab080dd7-fa9e-4c34-9631-d1e4806271de.sql) | `pgcrypto`, `verify_employee_pin` | Usuń funkcję; wyłącza sprawdzanie PIN-u |
| [20260226222606](../../supabase/migrations/20260226222606_87c4e0a1-b837-4e0a-9e03-82b060e6f022.sql) | Waga domyślna i opakowanie zwrotne smaku | Usuń dwie kolumny `flavors`; traci dane |
| [20260226224000](../../supabase/migrations/20260226224000_932df469-20be-42fa-92c2-2053250f8420.sql) | Odbiorca transferu wskazuje `pos_locations` | Przywróć poprzedni klucz obcy, gdy dane go spełniają |
| [20260226230445](../../supabase/migrations/20260226230445_ac8e306c-4a93-441d-abad-42ec45c68748.sql) | Magazyn czyta zamówienia B2B i pozycje | Usuń dwie polityki „Warehouse can view…” |
| [20260226233215](../../supabase/migrations/20260226233215_110f8c9a-f91f-4b6c-aff2-3b08ebe22a6f.sql) | Nowe typy odbiorcy transferu | Węższy `CHECK`, po sprawdzeniu istniejących wierszy |
| [20260227124911](../../supabase/migrations/20260227124911_0fc0ce3f-58bf-4c1b-9c26-db3fb6b968de.sql) | Potwierdzenie odbioru, `is_b2b_client_for_location`, polityki odbiorców | Usuń 5 polityk, funkcję i kolumny potwierdzenia |
| [20260304225125](../../supabase/migrations/20260304225125_0fbb9d07-a592-496c-aaac-d8a96e669018.sql) | Typ partii i waga w ruchach, widok `freezer_summary`, produkcja dodaje smaki | Usuń politykę, widok i kolumny; traci dane |
| [20260304225142](../../supabase/migrations/20260304225142_bb120ff1-e610-4cab-a235-712b4cae9f54.sql) | `freezer_summary` z `security_invoker` | Nie cofać: widok ominąłby RLS |
| [20260304230716](../../supabase/migrations/20260304230716_9eef2d0c-70bc-494b-88e4-9dfc074411f7.sql) | Usunięcie limitu jednej partii smaku na dzień | Odtwórz indeks z 20260209215151, gdy brak duplikatów |
| [20260305230826](../../supabase/migrations/20260305230826_app_role_logistics.sql) | Rola `logistics` w `app_role` (dodana w M1 dla resetu od zera) | Brak; Postgres nie usuwa wartości typu wyliczeniowego |
| [20260305230827](../../supabase/migrations/20260305230827_44be473e-1431-45cf-96d2-d95609c5d3f5.sql) | Zapotrzebowania punktów, produkty i raporty suche, polityki | Usuń tabele; traci dane |
| [20260305234953](../../supabase/migrations/20260305234953_31eb3c4a-56ad-4f94-a2b8-20cd583c994d.sql) | `b2b_reservations`, domyślny stan zamówienia `submitted` | Usuń tabelę, przywróć domyślny stan i politykę klienta |
| [20260305235111](../../supabase/migrations/20260305235111_94cbd506-6843-4258-aebe-90fcd9cc946c.sql) | Usunięcie starego `CHECK` stanu zamówienia | Razem z następną migracją |
| [20260305235118](../../supabase/migrations/20260305235118_e0a2fb66-2a9f-4254-8950-67131ced017f.sql) | Nowy `CHECK` stanu zamówienia | `CHECK` z 20260206140828, po zmianie stanów w danych |
| [20260306000930](../../supabase/migrations/20260306000930_9adfdbc6-6945-4b50-9703-d9820ed3ac17.sql) | Klient może anulować złożone zamówienie | Polityka z 20260305234953 |
| [20260306002409](../../supabase/migrations/20260306002409_00f3cbb8-adc1-465e-abb5-40a0192c1892.sql) | Magazyn zmienia stan zamówienia | Nic: politykę usunęła 20261209180000 |
| [20260306153932](../../supabase/migrations/20260306153932_f84593ac-dfb9-44df-82e8-0bcf386ac293.sql) | Produkcja zmienia własne ruchy produkcji | Usuń politykę |
| [20260306155214](../../supabase/migrations/20260306155214_86f67943-cc48-4f46-9633-3de37bf9eeae.sql) | Współrzędne w `delivery_points` | Usuń kolumny; traci miejsca na trasach |
| [20260309222039](../../supabase/migrations/20260309222039_e2af0656-6d61-409f-8023-1b62f143e62b.sql) | Typ odbiorcy `b2b` | `CHECK` z 20260226233215, gdy brak wierszy `b2b` |
| [20260309225020](../../supabase/migrations/20260309225020_2b08c98d-a531-4892-bb4a-3c5e7abefbef.sql) | Ilość smaku widoczna dla B2B | Usuń kolumnę; wcześniej zmień `get_b2b_availability` |
| [20260309235248](../../supabase/migrations/20260309235248_d76cd6df-3a74-4b07-a16e-8fa8257d4b70.sql) | Zakończone zamówienie zwalnia rezerwacje | Usuń trigger i funkcję |
| [20260310094214](../../supabase/migrations/20260310094214_8996244d-5e12-4610-a074-81bc1a68d51b.sql) | `freezer_summary` liczony z ruchów mroźni | Treść widoku z 20260304225142 |
| [20260310222040](../../supabase/migrations/20260310222040_34e969de-a81c-44e3-b222-f0f736c51ea1.sql) | `freezer_summary`: typ z ruchu produkcji | Treść widoku z 20260310094214 |
| [20260311220749](../../supabase/migrations/20260311220749_6dc0323d-4a27-4ba8-ac8a-410134a1826e.sql) | Klasyki, stany optymalne, inwentaryzacje i braki punktów | Usuń tabele; traci dane |
| [20260312234055](../../supabase/migrations/20260312234055_adb436c5-99a4-4c3e-8b21-8e13bf478fec.sql) | Logistyka dodaje pozycje zapotrzebowania | Usuń politykę |
| [20260414220306](../../supabase/migrations/20260414220306_prevent_negative_stock.sql) | Trigger blokujący stan poniżej zera | Usuń trigger; pozwala na ujemne stany |
| [20260414222807](../../supabase/migrations/20260414222807_4f52e5da-f746-4d83-983e-6a2c98ed8e8b.sql) | **Kasuje dane operacyjne** (`TRUNCATE`) | Nieodwracalne, tylko kopia |
| [20260414223752](../../supabase/migrations/20260414223752_b0032f0e-e0e2-40ff-861b-088293569c41.sql) | `current_stock` z typem partii | Treść widoku z 20260209215236 |
| [20260414225553](../../supabase/migrations/20260414225553_80ecc351-1d29-4e0c-8c72-23f712a4f711.sql) | Anulowanie zwalnia rezerwacje; typ partii z produkcji | Funkcja z 20260309235248, widok z 20260414223752 |
| [20260414225608](../../supabase/migrations/20260414225608_1b06b958-88dc-4763-b4c7-3872b166c128.sql) | `current_stock` z `security_invoker` | Nie cofać: widok ominąłby RLS |
| [20260415134151](../../supabase/migrations/20260415134151_aae9e7fb-2dc3-40b4-a0d2-97c6b16ee7e7.sql) | Klient B2B zapisuje ruchy | Nic: N3 odebrało to prawo |
| [20260415213151](../../supabase/migrations/20260415213151_be0ec2a3-6680-4390-9174-4cbb7f6d9108.sql) | Typy ruchu `dispatch` i `delivery`, `safe_dispatch_move`, `transfer_orders.order_id` | Usuń funkcję i kolumnę; wartości typu zostają |
| [20260416122411](../../supabase/migrations/20260416122411_b47b20c3-1ed7-47e1-a890-a947fe1abd2a.sql) | Poprawka jednego ruchu bez miejsca docelowego | Zmiana danych, tylko kopia |
| [20260416131456](../../supabase/migrations/20260416131456_27c6941a-e906-47ff-9de4-984f4fa3502b.sql) | Węższy odczyt pracowników i ruchów; kierownik tylko punktów `pos` | Nie cofać: rozszerza dostęp do danych |
| [20260420213407](../../supabase/migrations/20260420213407_da0c6daa-c727-426f-ba8a-48abf14df1d5.sql) | Unikalna nazwa i skrót smaku | Usuń dwa indeksy |
| [20260420214448](../../supabase/migrations/20260420214448_e8ff5ad5-1dbd-4055-911d-e0f5ae49516c.sql) | Usuwa smak testowy | Nieodwracalne, tylko kopia |
| [20260421074450](../../supabase/migrations/20260421074450_aeff850a-3534-4837-8ba1-d229aa769d49.sql) | Inwentaryzacja w jednej operacji, ochrona przed podwójnym wysłaniem | Usuń indeks i kolumnę `client_request_id`; funkcję usunęła 20261209180200 |
| [20260421080347](../../supabase/migrations/20260421080347_aa2f4cbf-92cb-42ec-810b-88ee26f83b10.sql) | Widok `location_effective_stock` | Usuń widok |
| [20260421093620](../../supabase/migrations/20260421093620_7cbac8f3-5583-43ee-9a96-f516af38ac4b.sql) | `submit_b2b_order`, zwolnienie starych rezerwacji, pierwsze tabele Realtime | Usuń funkcję, kolumnę `client_request_id` i 3 tabele z publikacji; zwolnione rezerwacje tylko z kopii |
| [20260421095417](../../supabase/migrations/20260421095417_ec5913ae-0724-4d8c-8322-ce27334a1879.sql) | Inwentaryzacja v2 (waga i szafa), Realtime inwentaryzacji | Usuń kolumny, ograniczenie, indeks i 2 tabele z publikacji |
| [20260421104304](../../supabase/migrations/20260421104304_8df17e89-6719-4443-9534-57a35c3dd030.sql) | Puste pojemniki, pojemność punktu, `pos_location_summary` | Usuń widok i kolumny; funkcja v2 bez pustych pojemników |
| [20260421110123](../../supabase/migrations/20260421110123_fd1ef7c2-1991-44da-b3c0-a9c0a3d6a7ee.sql) | Podsumowanie punktu z podziałem na witrynę i szafę | Usuń widok i odtwórz treść z 20260421104304 |
| [20260421114658](../../supabase/migrations/20260421114658_27206f32-6659-407b-ac67-0c5c8accb34f.sql) | Korekty mroźni, pojedyncze i zbiorcze | Usuń dwie funkcje |
| [20260421153531](../../supabase/migrations/20260421153531_0443adc4-7a66-4c10-a1cc-030f50a89da1.sql) | Nowa treść `safe_dispatch_move` | Treść z 20260415213151 |
| [20260421204453](../../supabase/migrations/20260421204453_92c17329-39f4-4c6d-a76a-e508561ec078.sql) | Podsumowanie punktu z ruchami po inwentaryzacji | Treść widoku z 20260421110123 |
| [20260421205957](../../supabase/migrations/20260421205957_40002129-65d2-4dee-8cae-1bac4d65e15f.sql) | `get_b2b_availability` | Usuń funkcję; katalog B2B traci dostępność |
| [20260421211829](../../supabase/migrations/20260421211829_3364015b-bab9-4e3b-bf53-22e30b78bf59.sql) | Archiwizacja: kolumny, indeksy, strażnik | Usuń triggery, funkcję, indeksy i kolumny; traci stan archiwum |
| [20260423113438](../../supabase/migrations/20260423113438_8c13d316-926a-460e-a0b8-97309f0cd72b.sql) | `get_pos_live_shortages`, nowe podsumowanie punktu | Usuń funkcję; widok z 20260421204453 |
| [20260423113452](../../supabase/migrations/20260423113452_728efa53-017d-4171-ae40-49d4682f76ab.sql) | `pos_location_summary` z `security_invoker` | Nie cofać: widok ominąłby RLS |
| [20260423114825](../../supabase/migrations/20260423114825_e78f902b-2cb0-416d-881e-9dc8c7f50b23.sql) | Nowe treści `submit_b2b_order` i `adjust_freezer_stock` | Treści z 20260421093620 i 20260421114658 |
| [20260423124558](../../supabase/migrations/20260423124558_auth_users_reset_od_zera.sql) | 8 kont technicznych bez haseł, tylko na pustej bazie (M1) | Usuń te konta; na nowej bazie obowiązkowe |
| [20260423124559](../../supabase/migrations/20260423124559_0afd4a10-caed-429f-8d69-5bea55960246.sql) | Profile i role kont technicznych | Znikają z kontami z poprzedniej migracji |
| [20260424123205](../../supabase/migrations/20260424123205_7ad3ec43-e759-4ac8-803e-65f71844786d.sql) | Alert o nowej rejestracji | Treść `handle_new_user` z 20260206140828 |
| [20260428210048](../../supabase/migrations/20260428210048_d7ab4c54-f8b0-4f70-ac18-72f300f51461.sql) | Stały identyfikator mroźni, uzupełnienie brakujących ruchów produkcji | Zmiana danych, tylko kopia |
| [20260428210723](../../supabase/migrations/20260428210723_728043aa-a7f4-4580-8c0a-97d144419438.sql) | Produkcja tylko do mroźni centralnej | Usuń trigger i funkcję |
| [20260428221117](../../supabase/migrations/20260428221117_6008a77d-26e8-466a-925d-44171a64538c.sql) | Klient lokalizacji, odczyt profili, nowa treść `submit_b2b_order` | Funkcje z 20260227124911 i 20260423114825; politykę zastąpiła 20261209180200 |
| [20260428221143](../../supabase/migrations/20260428221143_6a677bbc-bcd9-4d9a-b58f-eb9db17c8ca2.sql) | Poprawka danych jednej lokalizacji i jednego profilu | Zmiana danych, tylko kopia |
| [20260429063804](../../supabase/migrations/20260429063804_1ddcc1f7-db65-4fed-95be-498c3a32ee2e.sql) | Data produkcji jednej partii testowej | Zmiana danych; dodaj 25 godzin tej partii |
| [20260429081307](../../supabase/migrations/20260429081307_49c3f5c1-dfdd-4a90-b3b1-b7c867f79856.sql) | **Kasuje dane operacyjne** i pracowników punktów | Nieodwracalne, tylko kopia |
| [20260430113738](../../supabase/migrations/20260430113738_4881ecdf-e434-4484-9908-3eed70ec0649.sql) | Nowa treść `submit_b2b_order` | Treść z 20260428221117 |
| [20260430120720](../../supabase/migrations/20260430120720_72ca866e-6150-46c3-a701-700a72d90859.sql) | Domknięcie starych zamówień i dostaw | Zmiana danych, tylko kopia |
| [20260513062910](../../supabase/migrations/20260513062910_e3ce28d3-06ea-4a39-b047-388017630622.sql) | Usunięcie konta nie blokuje się na jego zamówieniach i partiach | Klucze obce bez `SET NULL`, po uzupełnieniu pustych wartości |

## Zlecenia N2–N14

| Plik | Zmiana | Cofnięcie |
|---|---|---|
| [20261205122310_n2](../../supabase/migrations/20261205122310_n2_dane_dla_kont_bez_roli.sql) | Dane firmy tylko dla kont z rolą, e-mail profilu tylko od systemu | Poprzednie wyrażenia polityk (`using (true)`), `submit_b2b_order` z 20260430113738, `get_b2b_availability` z 20260421205957, `grant update on profiles` |
| [20261205175255_n3](../../supabase/migrations/20261205175255_n3_polityki_zapisu.sql) | Węższe polityki zapisu, kontrola stanu z blokadą, strażnicy rezerwacji i odbiorcy | `check_negative_stock` z 20260414220306, polityka ruchów z 20260415134151, dwie polityki INSERT klienta, raporty punktu bez `WITH CHECK`, usunięcie 2 strażników |
| [20261205200013_n4](../../supabase/migrations/20261205200013_n4_rpc_i_granty.sql) | Funkcje bez dostępu dla `anon`, kontrola wołającego w 3 funkcjach | `grant execute` dla `public` i `anon` (19 funkcji), 29 polityk `to public`, treści funkcji z 20260421153531, 20260209230713 i 20260423113438 |
| [20261205232732_n5](../../supabase/migrations/20261205232732_n5_logistyka_b2b.sql) | Uprawnienia logistyki i kierowcy, strażnik zamówień B2B | Kolejno: trigger `straz_zamowien_b2b`, 11 polityk „(N5)”, funkcja strażnika, `zamowienia_kierowcy` |
| [20261206095804_n6](../../supabase/migrations/20261206095804_n6_dostawy.sql) | Stany `partial` i `failed`, potwierdzenie odbioru, domykanie zamówień | Dwa triggery, dwie polityki „(N6)”, `straz_zamowien_b2b` z N5, trzy funkcje; stary `CHECK` dopiero po decyzji właściciela o wierszach `partial` i `failed` |
| [20261206122713_n7](../../supabase/migrations/20261206122713_n7_partie.sql) | Partie i korekty w jednej operacji, numer partii z bazy | `zmien_ilosc_partii`, `zarejestruj_partie`, trigger i funkcja numeru, korekty mroźni sprzed N7, na końcu `nastepny_numer_partii`; nadane numery zostają |
| [20261206133239_n7](../../supabase/migrations/20261206133239_n7_wydanie_i_trasy.sql) | Wydanie, załadunek, przypisanie trasy, lista kierowców | Usuń 5 funkcji, `safe_dispatch_move` z N4 |
| [20261206141849_n7](../../supabase/migrations/20261206141849_n7_dostawy.sql) | Potwierdzenie dostawy i odbioru | Usuń `potwierdz_odbior` i `potwierdz_dostawe` |
| [20261206145955_n7](../../supabase/migrations/20261206145955_n7_zamowienie_b2b.sql) | Podmiana pozycji zamówienia w jednej operacji | Usuń `zamien_pozycje_zamowienia_b2b` |
| [20261206215626_n9](../../supabase/migrations/20261206215626_n9_inwentaryzacja.sql) | Ilość braków i dzień polski w inwentaryzacji | `submit_pos_inventory_v2` z 20260421104304, linie 69–252 |
| [20261207092219_n10](../../supabase/migrations/20261207092219_n10_alokacje_i_braki_suche.sql) | Limit alokacji klienta, widok najnowszych braków suchych | Usuń widok `braki_suche_najnowsze` i `sprawdz_limit_alokacji`, `submit_b2b_order` z N2 (linie 91–202) |
| [20261208221840_n12](../../supabase/migrations/20261208221840_n12_numer_zamowienia_b2b.sql) | Numer zamówienia B2B | Dwa triggery, cztery funkcje `private`, trzy ograniczenia kolumny; `submit_b2b_order` z N10, `zaladuj_zamowienie_b2b` z N7; kolumna zostaje |
| [20261209101500_n12](../../supabase/migrations/20261209101500_n12_uprawnienia_widokow.sql) | Matryca uprawnień do widoków i jej historia | Usuń 2 funkcje i 2 tabele; historia przepada, potrzebna zgoda właściciela |
| [20261209180000_n13](../../supabase/migrations/20261209180000_n13_uprawnienia.sql) | `archiwizuj_rekord`, kierownik wymaga roli, magazyn bez zmiany stanu zamówień | `is_pos_leader_for_location` z 20260416131456, polityka ruchów z N3, polityka magazynu z 20260306002409, strażnik z N6; `archiwizuj_rekord` zostaje |
| [20261209180100_n13](../../supabase/migrations/20261209180100_n13_publikacja_realtime.sql) | 9 tabel w publikacji Realtime | `alter publication supabase_realtime drop table` dla tych 9 tabel |
| [20261209180200_n13](../../supabase/migrations/20261209180200_n13_porzadki_bazy.sql) | Usunięcie nieużywanych funkcji, jedna polityka odczytu profili, 5 indeksów | Stare polityki `profiles`, usunięcie 5 indeksów; funkcje odtwórz tylko, gdy są potrzebne |
| [20261214223624_n14](../../supabase/migrations/20261214223624_n14_wspolrzedne_lokalizacji.sql) | Współrzędne lokalizacji | Usuń 3 ograniczenia i 2 kolumny w kolejnym wydaniu, po decyzji właściciela; pinezki przepadają |
| [20261215132354_n14](../../supabase/migrations/20261215132354_n14_widok_mapa_punktow.sql) | Wiersz matrycy dla „Mapy punktów” | Usuń wiersze `uprawnienia_widokow` z widokiem `admin.mapa_punktow` |

N15 nie dodaje migracji: „Instrukcja” działa poza matrycą
([ADR-037](../04-plan/adr/ADR-037-instrukcja-poza-matryca-widokow-n15.md)).

## Zlecenie N16

Kolejność cofania: najpierw `20261218132957`, potem `20261218120000`. Pełne kroki:
[wydanie N16](../cykle/M17-n16-dostawy-logistyka/wydanie/techniczna/wydanie-N16.md#cofnięcie).

| Plik | Zmiana | Cofnięcie |
|---|---|---|
| [20261218120000_n16](../../supabase/migrations/20261218120000_n16_dostawa_odbiorcy.sql) | Dostawę potwierdza odbiorca: `delivery_points.truck_id`, `zaladuj_z_kierowca`, `potwierdz_dostawe_odbiorcy`, straże stanów, odmowa w `potwierdz_dostawe` i `zaladuj_zamowienie_b2b`, naprawa załadunków bez kierowcy ([ADR-039](../04-plan/adr/ADR-039-dostawe-potwierdza-odbiorca-n16.md)) | Treści funkcji i straży z N6, N7, N12 i N13 (lista w nagłówku pliku), `drop trigger straz_n16_statusu_przystanku`; kolumna, tabela naprawy i nowe funkcje zostają do kolejnego wydania; naprawionych zamówień nie cofamy |
| [20261218132957_n16](../../supabase/migrations/20261218132957_n16_kierowca_logistyka.sql) | Kierowca z uprawnieniami logistyka: `private.ma_uprawnienia_logistyki`, 21 polityk, nowa polityka odczytu `delivery_items`, straże, trzy RPC, matryca widoków kierowcy ([ADR-040](../04-plan/adr/ADR-040-kierowca-z-uprawnieniami-logistyka-n16.md)) | Warunki polityk z migracji źródłowych (lista w nagłówku pliku), `drop policy "Logistics view all delivery items (N16)"`, treści straży i funkcji z `20261218120000`, N3 i N7, na końcu `drop function` dwóch funkcji `private`; matrycy nie cofamy |

## Zlecenie N17

Jedna migracja. Przy produkcji wchodzi po obu migracjach N16. Pełne kroki cofnięcia:
[wydanie N17](../cykle/M18-n17-poprawki-przed-produkcja/wydanie/techniczna/wydanie-N17.md#cofnięcie).

| Plik | Zmiana | Cofnięcie |
|---|---|---|
| [20261221120000_n17](../../supabase/migrations/20261221120000_n17_jedna_rola_administratora.sql) | Jedna rola administratora: `private.n17_zamien_prezesa_na_administratora()` zamienia konta `ceo` na `admin` (bez duplikatów), wyzwalacz `straz_roli_bez_prezesa` na `user_roles` blokuje nadanie `ceo` przez API; `app_role`, `is_admin_or_ceo` i pary `ceo` matrycy bez zmian ([ADR-041](../04-plan/adr/ADR-041-jedna-rola-administratora-n17.md)) | `drop trigger straz_roli_bez_prezesa`, `drop function` dwóch funkcji `private`; rolę `ceo` wskazanym kontom przywraca ręcznie właściciel (zamiany nie da się cofnąć automatycznie: baza nie pamięta, które `admin` były `ceo`) |

## Zlecenie N18

Jedna migracja. Przy produkcji wchodzi po migracji N17 i **w jednym kroku z publikacją aplikacji**, bo wszystkie
istniejące konta dostają hasło tymczasowe, a starsza aplikacja nie ma ekranu, na którym można je zmienić. Pełne
kroki: [wydanie N18](../wydanie/techniczna/wydanie-N18.md#migracje-i-kolejność-przy-produkcji).

| Plik | Zmiana | Cofnięcie |
|---|---|---|
| [20261221230500_n18](../../supabase/migrations/20261221230500_n18_haslo_tymczasowe.sql) | Hasło tymczasowe i blokada sesji: `private.stan_hasla`, `private.zgody_zalozenia`, dwa wyzwalacze na `auth.users`, `private.sesja_zablokowana()`, nowe treści trzech pomocników ról, polityka „Blokada sesji (N18)” na 35 tabelach, 7 RPC; istniejące konta dostają hasło tymczasowe ([ADR-043](../04-plan/adr/ADR-043-hasla-i-konta-n18.md)) | `drop policy "Blokada sesji (N18)"` z każdej tabeli `public`; `has_role` i `is_admin_or_ceo` z 20260206140828, `has_any_role` z 20261205122310; `drop trigger` `straz_zakladania_kont` i `zaloz_stan_hasla`; `drop function` RPC i funkcji `private` N18; na końcu `drop table` obu tabel. Razem z cofnięciem aplikacji i funkcji brzegowych; hasła ustawione przez użytkowników zostają |

## Cofnięcie w praktyce

1. Ustal, czy problem jest w aplikacji, czy w bazie. Jeśli w aplikacji, cofnij tylko aplikację.
2. Zrób kopię bazy.
3. Napisz nową migrację według tabeli. Treść funkcji skopiuj ze wskazanego pliku.
4. Sprawdź ją lokalnie: `shctl db reset --projekt lodovato` i `shctl db test --projekt lodovato`.
5. Otwórz PR i poczekaj na zielony job `baza`.
6. Na produkcji wykonuje ją właściciel ([Wdrożenie i przekazanie](wdrozenie-i-przekazanie.md)).

Nowe ekrany działają po cofnięciu N7, bo mają [zapis zapasowy](architektura.md). Dopóki w kodzie jest
ten zapis, cofnięcie N7 nie wymaga cofnięcia aplikacji.
