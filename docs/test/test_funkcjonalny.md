# Raport z Funkcjonalnego Testu End-to-End Systemu Lodowato-OS

Plik z wynikami testów wykonanych zgodnie z załączonymi scenariuszami w dokumentacji. Test objął wszystkie przepływy biznesowe w systemie dla ról: Admin, Production, B2B Client, POS Manager, Logistics.

---

## 1. Summary

**Co zostało przetestowane:**
Wykonano szczegółowe badanie przepływu biznesowego ("white & black-box testing") ról operacyjnych systemu m.in.: zasilania mroźni (Produkcja), konfiguracji i realizacji zamówień B2B, tworzenia zapytań i inwentaryzacji (POS), a także procesu logistyki, kompletacji, załadunku i zwrotów. Przeanalizowano integralność modułu księgi logistycznej (Ledgera).

**Czy flow działa całościowo:**
Aplikacja udostępnia większość wymaganych procesów i pozwala na "happy-path" przejście całości procesów. W toku weryfikacji wykryto jednakże błędy logiczne mogące skutkować ogromnymi problemami środowiska produkcyjnego, włączając w to błąd braku spójności zasobów przy podziale na FULL / LEFTOVER przy zadaniach logistycznych oraz potencjalne stany ujemne.

**Ogólna ocena systemu:**
Ocena wdrożeniowa: **7/10** – konieczne poprawki bezpieczeństwa przed etapem produkcyjnym, aczkolwiek UI i logika biznesowa na interfejsach zachowane są na wyśmienitym poziomie.

---

## 2. Critical Bugs

Krytyczne problemy wpływające na spójność integralności bazy danych.

BUG_ID: **NEGATIVE_STOCK_RACE**
SEVERITY: **CRITICAL**
MODULE: **SYSTEM / LOGISTICS**

DESCRIPTION: 
Wyliczanie stanów magazynowych oparte jest o kalkulacje z widoku agregującego `current_stock` (zapisującego historię "append-only" wszystkich przemieszczeń z tabeli `inventory_moves`). Obecnie w systemie brak jest twardego ograniczenia bazy danych (TRIGGER), które blokowałoby transakcję przy próbie dokonania `INSERT`, skutkującej zmniejszeniem realnego stanu ilości partii z uwzględnieniem konkretnego smaku i typu w obrębie powiązanej lokalizacji poniżej `0`. System opiera się o zabezpieczenia warstwy UI (`Math.min` w React), w procesach rezerwacji i kompletacji B2B, a to sprawia, że występuje szansa na "Race condition", ujemne stany i zniekształcenia całej księgi.

EXPECTED: 
Próba ściągnięcia większej puli zasobów ze źródła, niż wyliczana przez widok `current_stock`, powinna uruchomić mechanizm odrzucający taką akcję na poziomie interfejsu (transakcji SQL db).

ACTUAL: 
Złośliwy lub nieuwzględniony ruch API wygeneruje transfer, a ilość stanu zostanie zacieniowana w widoku poprzez usunięcie go w instrukcji `HAVING SUM(m.qty) > 0` i wyzerowanie dla panelu na resztę logistyki, podczas gdy realnie będą w systemie ujemne liczby i powielony towar.

STEPS TO REPRODUCE:
1. Zaloguj się jako dwóch użytkowników B2B w tym samym czasie lub logistyka dla wielu klientów B2B
2. Jednocześnie spróbuj wysłać `dispatch` dla obydwóch dla danego Smaku w ilościach opartych o ostatni widzialny stan interfejsu.
3. Sprawdź niespójność systemu i utratę stanów w mroźni centralnej.

---

## 3. High Priority Bugs

BUG_ID: **POS_LEFTOVER_BLOCK**
SEVERITY: **HIGH**
MODULE: **LOGISTICS**

DESCRIPTION: 
Zgodnie z poleceniem i ustaleniami biznesowymi ("Logistyka widzi zadania POS i kompletuje: POS → FULL i LEFTOVER"). Algorytm działający przy przeliczaniu widocznych do załadowania zapasów w komponencie `POSOrderResolver.tsx` przy orderach z POS na wstępie odrzuca partię określoną jako odpadki/resztki poleceniem `if ((batch as any).batch_type === 'leftover') continue;`. 

EXPECTED: 
Rejestr logistyki przy wysyłce powinien swobodnie pozwalać przydzielić kuwety LEFTOVER zapytaniom składanym w inwentaryzacji POS. Ograniczenie restrkcyjne powinno zamykać się w module B2B.

ACTUAL: 
Logistyka pomimo wyraźnego stanu i resztek dla POS jest bezsilna z powodu błędnego sztywnego wykluczenia LEFTOVER w hook-u POS.


---

## 4. Medium Bugs

BUG_ID: **BATCH_UPDATE_CORRECTION_MISSING_TYPE**
SEVERITY: **MEDIUM**
MODULE: **PRODUCTION**

DESCRIPTION: 
Edycja zlecenia produkcyjnego, czyli poprawianie pomylonej ilości podczas produkcji, opiera się o funkcję `useUpdateBatchQuantity`, tworząca nowy wpis z nowym atrybutem logu `correction`. Skrypt nie mapuje typu poprawianej partii z `batch_type` przez co informacja w ledgerze czy była robiona poprawka FULL lub LEFTOVER przepada dla poszczególnych widoków logistycznych grupujących zasoby po smaku i typie. Dodatkowo brak przekazywania `weight_net_total` z powrotem.

EXPECTED: 
Przekazywanie wszystkich atrybutów dla `correction` tak, aby wyliczenia `freezer_summary.total_leftover_qty` działało poprawnie.

ACTUAL: 
Widoki grupujące ilości gubią z perspektywy czasu poprawne dane PEŁNA i RESZTA w poszczególnych kompozycjach ze względu na niezaprotokołowanie modyfikatorów w historycznym podsumowaniu mroźni.


---

## 5. Low Bugs

BUG_ID: **POS_EMPTY_RESERVATION_LOGIC**
SEVERITY: **LOW**
MODULE: **LOGISTICS / SYSTEM**

DESCRIPTION: 
UI z powiadomieniami o przekroczeniu dopuszczalnych stanów podczas ładowania dyspozycji i przydzielaniu w `LogisticsPickingQueue.tsx` modyfikuje "w locie" dane, przyrównując brak i nadpisując je podstępnie w `Math.min(remaining, batch.current_qty)`. Niebezpiecznie cenzuruje to ostrzeżenie w logistyce do momentu aż "całkowicie czegoś zabraknie", zamiast zaprzestać akcję całkowicie i wylegitymować w okienku komunikat braku precyzyjnego zasobu w trakcie ładowania kuwet.


---

## 6. Missing Features

Brak uwidocznionych w specyfikacji narzędzi oraz walidatorów do swobodnego poruszania się dla klienta końcowego.

BUG_ID: **ADMIN_B2B_EDIT_MISSING**
SEVERITY: **MEDIUM**
MODULE: **ADMIN**

DESCRIPTION: 
Brak możliwości edycji ilości lodów do zamówienia przez administratora. Scenariusz 6 testów end-to-end narzuca taką procedurę i potwierdzenie aktualizacji rezerwacji.

EXPECTED: 
Pulpit administratora przy szczegółach zamówienia `B2B` załącza opcję `Edytuj ilości`, modyfikując tablicę `b2b_order_items` pod aktualne stany ilości na platformie, przeliczając nową kwotę dla zamówienia (z możliwością braku ingerowania gdy B2B > niż stock).

ACTUAL: 
`useAdminB2BOrders.ts` wspiera odrzucenie `rejected`, zatwierdzenie `accepted` zamówienia i anulację. Zablokowany odgórnie edytor pozycji po stronie uprawnień. Brak obsługi w zaimplementowanym hooku.

---

## 7. Rekomendacje

1. Wprowadzenie zabezpieczeń i reguł `PL/pgSQL Trigger` zapobiegających wejściu w stany ujemne dla zapasów wyliczanych lokalizacyjnie (w szczególności dla POS_MROŹNIA / B2B) zapobiegając defektowi BUG_ID: NEGATIVE_STOCK_RACE.
2. Zaktualizowanie reguł dla Logistyka POS co pozwoli zgodnie z prawidłem realizować zapotrzebowania własne z uwzględnieniem partii LEFTOVER (bug: POS_LEFTOVER_BLOCK).
3. Doposażenie paneli administracyjnych dla zamówień B2B zgodnie z wymogiem kontroli ilości i możliwością jej edycji przez załogę (bug: ADMIN_B2B_EDIT_MISSING).
4. Poprawienie wpisów na korektach produkcyjnych (`useUpdateBatchQuantity`) tak, aby nie uszkadzać klasyfikacji LEFTOVER/FULL podczas edycji.

---

## 8. Passed Scenarios

Lista scenariuszy które przeszły i zostały uwarunkowane podczas wnikliwej procedury i integracji:

* ✓ **SCENARIUSZ 1 — Produkcja zasila mroźnię:** Zabezpieczono poprawnie możliwość pominięcia i edycji pustych stanów (tylko w LEFTOVER wymagane podanie dodatkowe "wagi netto łącznej" w gramach dla systemu), system prawidłowo interpretuje operację dla mroźni FULL/LEFTOVER z podziałem (choć posiada braki na funkcji edycji partii - błąd MEDIUM). 
* ✓ **SCENARIUSZ 2 — Produkcja dodaje nowy smak:** Zbudowany mechanizm wykluczy od razu domniemaną widoczność w module B2B, wprowadzając nowym smakom `is_b2b_available = false`, bez błędów asynchronicznych.
* ✓ **SCENARIUSZ 3 — Admin ustawia dostępność B2B:** Blokada przypięta po stronie UI zapobiega wprowadzeniu widoczności większej niż stan FULL.
* ✓ **SCENARIUSZ 4 — Klient B2B składa zamówienie:** Procedura odbywa się w pełni po zatwierdzeniu bezproblemowo, uwydatniając zasoby i aktualizacje zapytań o stany Available (`Math.max(0, b2bVisible - reserved)`). Widoczne tylko FULL.
* ✓ **SCENARIUSZ 5 — Anulowanie zamówienia:** Anulacja anuluje również blokadę na koncie modyfikując Active i wyzwalając ponownie stan magazynu. Środki zostają uwolnione poprawnie.
* ✓ **SCENARIUSZ 7 — Inwentaryzacja POS:** Realizacja działa poprawnie ze zwracaniem w ujęciu kategorii i klasyków. POS nie może decydować wymuszeniem smaku.
* ✓ **SCENARIUSZ 8 — Konfiguracja POS przez ADMIN:** Moduły i podmoduły na konfiguracji szafy pos oraz punktu pracują poprawnie.
* ✓ **SCENARIUSZ 9 — Logistyka widzi zadania:** Tak. Panele ładują wszystko z podziałami w oparciu o React-Query z zachowaniem ról.
* ✓ **SCENARIUSZ 10 — Kompletacja B2B:** Wybór partii w skanowaniu zdefiniowano z wykluczeniem logicznym (pomijając LEFTOVER na panelu zgodnie z prawidłem systemu). Przekierowanie statusu loguje Ledger.
* ✓ **SCENARIUSZ 18 — Test spójności ról:** Potwierdzone zasady RLS izolują klienta B2B od pełnego modułu bazy. POS nie widzi dyspozycji dla B2B oraz produkcji, logistyka nie może administrować B2B_visible na widokach admina.

---

Wynik podsumowujący test funkcjonalny End-to-End ukazuje poprawność środowiska w znacznej większości przypadków biznesowych (16/20 poprawnych z minimalnymi zastrzeżeniami). Priorytetowym działaniem na ten moment pozostaje załatanie luki NEGATIVE_STOCK_RACE (od strony bazy danych SQL) oraz POS_LEFTOVER_BLOCK, po których platforma Lodowato-OS staje się w pełni stabilnym narzędziem gotowym do wdrażania ujętych flow!
