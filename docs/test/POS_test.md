# Plan i Procedura Testowa Funkcjonalności POS (Punkt Sprzedaży)

Niniejszy dokument prezentuje kompleksowy plan testów manualnych dla użytkowników przypisanych do zarządzania Punktem Sprzedaży (POS) w systemie Lodowato CRM.

## Dane dostępowe do konta testowego POS
> **Konto przeznaczone dla Lidera POS do wyegzekwowania poniższych scenariuszy.**

Konto kierownika punktu z lokalnych danych testowych: konto z rolą `pos_leader` z `supabase/seed.sql`
(lista kont seeda i sposób logowania w nagłówku tego pliku oraz w `README.md`, „Uruchomienie”). Testy
wykonuje się wyłącznie na lokalnej bazie (`shctl db reset`), nie na bazie w chmurze.

---

## 🏗 Obszary testowe weryfikowane w dokumencie
1. **Logowanie i Widok Główny (POS Dashboard)**
2. **Kierowanie Stanami (Podgląd asortymentu w punkcie)**
3. **Inwentaryzacja i Raporty Dzienne (Kuwety lodu, lody na patyku, suchy asortyment)**
4. **Wysyłanie Zapotrzebowania i Obsługa Braków (Shortages)**
5. **Odbiór Dostaw od Zespołu Logistycznego**

---

## 📝 Scenariusze Testowe

### SCENARIUSZ 1: Autoryzacja i poprawne ładowanie Panelu
**Cel:** Sprawdzenie dostępu i poprawnego ładowania komponentów bazowych POS (`POSDashboard.tsx`).
1. **Krok 1:** Zaloguj się korzystając z podanych wyżej poświadczeń.
2. **Krok 2:** Zweryfikuj, czy ukazuje się właściwy widok z odpowiednimi kafelkami / modułami (braki danych funkcji administracyjnych).
3. **Krok 3:** W konsoli przeglądarki upewnij się, że nie ma czerwonych błędów.
  - *Oczekiwany rezultat:* Zalogowanie odnosi skutek, komponenty interfejsu ładują się natychmiastowo, użytkownik widzi własną (przedzieloną mu) lokalizację.

### SCENARIUSZ 2: Podgląd Stanów Magazynowych (Stock View)
**Cel:** Weryfikacja działania `POSStockView.tsx` - komponentu pokazującego bieżący stan asortymentu (kuwety, klasyki itp.).
1. **Krok 1:** Nawiguj do części interfejsu ze stanami POS.
2. **Krok 2:** Sprawdź czy po odświeżeniu widoku stany są czytelne.
3. **Krok 3:** (Jeśli test pozwala) Wprowadź sztuczne opóźnienie w sieci (throttling DevTools), aby zobaczyć zachowanie loadera przy fetczowaniu danych.
  - *Oczekiwany rezultat:* Czytelnie wylistowane ilości kuwet w poszczególnych smakach oraz widoczność opakowań / asortymentu suchego.

### SCENARIUSZ 3: Wykonanie Inwentaryzacji Dziennej i Podsumowania
**Cel:** Zweryfikowanie pełnego przepływu logiki komponentów takich jak m.in `InventoryForm.tsx` oraz `DryStorageForm.tsx` zgłaszających stany.
1. **Krok 1:** Przejdź do formularza inwentaryzacji.
2. **Krok 2:** Przetestuj wprowadzanie danych do formularzy inwentaryzacyjnych.
3. **Krok 3:** Spróbuj wprowadzić ujemne wartości i zbyt duże limity ilości (Test Walidacji V1). Wymuś próbę złego uzupełnienia formularza "Zakończenia Nocy".
4. **Krok 4:** Prześlij poprawny i uzupełniony formularz (np. na kuwety wg. limitu optymalnego dla lokacji).
5. **Krok 5:** Przejdź do `InventoryHistory.tsx` i sprawdź czy w tabeli widnieje log wykonanej tuż przed chwilą rewizji stanu.
  - *Oczekiwany rezultat:* System blokuje zapis niepoprawnych danych; po poprawnym wypełnieniu wysyła trigger logujący podsumowanie na koniec/początek zmiany bez opóźnień i tworzy wpis w historii.

### SCENARIUSZ 4: Generowanie Zamówienia na Braki (Shortage i POS Orders)
**Cel:** Test pętli powiadomień i logiki żądania towaru (`POSOrderForm.tsx`, `ShortageView.tsx` oraz `POSOrderResolver.tsx`).
1. **Krok 1:** Zgłoś sztuczny brak ważnego asortymentu.
2. **Krok 2:** Wygeneruj zamówienie ("Chcę zamówić więcej").
3. **Krok 3:** Upewnij się czy okno podsumowania wskazuje poprawny asortyment oraz ilość przewidywaną na podstawie różnicy stanu a "optymalnego progu POS".
4. **Krok 4:** Przejdź do części pokazującej złożone zapotrzebowania (`POSOrderHistory.tsx`). Zauważ status nowo powstałego żądania (Początkowo `Pending`).
  - *Oczekiwany rezultat:* Stworzenie zamówienia z POS jest bezgłośne z perspektywy błędów i w locie odbija się sukcesywnym wpisem na listę zamówień, stając się otwartym powiadomieniem (alert) dla magazyniera.

### SCENARIUSZ 5: Akceptacja Dostawy z Magazynu (Incoming Deliveries)
**Cel:** Przeprowadzenie POS przez flow weryfikacji dwu-etapowej i potwierdzenia wejścia towaru fizycznie dostarczonego przez logistykę (`IncomingDeliveries.tsx`).
1. **Krok 1:** (Jako Admin/Kierowca przygotuj w tle dany przesył w systemie - przypisz trasę ze statusem kierowaną do rzeczonej lokalizacji).
2. **Krok 2:** Panel POS powinien zasygnalizować przychodzącą w systemie dostawę ("Potwierdź zgodność").
3. **Krok 3:** Przycisk "Zaakceptuj".
4. **Krok 4:** Sprawdź od razu zmianę w Stanach Magazynowych POS (SCENARIUSZ 2), aby stwierdzić pomyślne wykonanie asynchronicznych operacji przesunięcia.
  - *Oczekiwany rezultat:* Automatycznie zmienione zasoby bez potrzeby logowania na nowo, widoczne dostawy w archiwum z podpisami statusu sukces w postaci "Dostarczono i Czeka na Odbiór" -> "Przyjęto w punkcie".

---
*Plik procedur stanowi fundament bazowy wdrożenia i służy jako check-list podczas QA/UAT.*
