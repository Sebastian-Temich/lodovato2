# Product Requirements Document (PRD) - Lodowato CRM

## Cel Biznesowy
Stworzenie centralnego systemu operacyjnego dla manufaktury lodów (Ice Cream OS), który zintegruje wszystkie działy firmy: produkcję, magazyn, logistykę i sprzedaż. System ma na celu wyeliminowanie papierowego obiegu dokumentów, poprawę kontroli stanów magazynowych oraz usprawnienie komunikacji między działami.

## Aktorzy (Role Systemowe)

1.  **CEO / Admin**
    - Ma pełny wgląd w działanie firmy.
    - Zarządza użytkownikami i ich uprawnieniami.
    - Definiuje katalog smaków i produktów.
    - Przegląda raporty finansowe i wydajnościowe.

2.  **Production Manager (Kierownik Produkcji)**
    - Planuje produkcję lodów.
    - Rejestruje nowe partie produkcyjne (Production Batches).
    - Monitoruje status dojrzewania lodów (Ripening -> Ready).
    - Zarządza stanami surowców (opcjonalnie).

3.  **Warehouse (Magazynier)**
    - Przyjmuje wyprodukowane partie z produkcji.
    - Kompletuje zamówienia (Transfer Orders) dla kierowców i punktów POS.
    - Odpowiada za wydanie towaru.

4.  **Driver (Kierowca)**
    - Otrzymuje listę punktów do odwiedzenia (Delivery Points).
    - Potwierdza dostarczenie towaru do punktu POS (podpis/zdjęcie - opcjonalnie).
    - Zarządza zwrotami kuwet (opakowań).

5.  **POS Leader (Kierownik Punktu Sprzedaży)**
    - Potwierdza odbiór dostaw.
    - Zgłasza stany magazynowe w punkcie.
    - Wypełnia raporty dzienne (utarg, pogoda, uwagi).
    - Zgłasza braki towarowe (Shortage Reports).

6.  **B2B Client (Klient Hurtowy)**
    - Składa zamówienia na lody online.
    - Podgląda status swoich zamówień.
    - Ma dostęp do historii zamówień i faktur.

## Główne Procesy Biznesowe (User Flows)

### 1. Proces Produkcji
1.  **Creation**: Production Manager tworzy nową partię (`ProductionBatch`) określając smak i ilość.
2.  **Ripening**: Partia otrzymuje status "dojrzewanie".
3.  **Approval**: Po upływie czasu / testach, partia zmienia status na "gotowe" i trafia wirtualnie do magazynu głównego.

### 2. Proces Dystrybucji (Transfery)
1.  **Order**: Kierownik POS lub Admin tworzy zapotrzebowanie (lub Magazynier tworzy przesunięcie - `TransferOrder`).
2.  **Preparation**: Magazynier kompletuje towar, skanując/wybierając odpowiednie partie.
3.  **Assign**: Zamówienie jest przypisywane do Kierowcy (`DeliveryPoint`).
4.  **Delivery**: Kierowca jedzie do punktu, w aplikacji oznacza "Dostarczono".
5.  **Confirmation**: Stan magazynowy punktu POS (`LocationStock`) zostaje zaktualizowany.

### 3. Proces Sprzedaży i Raportowania (POS)
1.  **Sales**: Sprzedaż odbywa się poza systemem (kasa fiskalna), system służy do raportowania.
2.  **Report**: Na koniec dnia POS Leader wypełnia `PosDailyReport` wpisując utarg i uwagi.
3.  **Inventory**: Okresowo (lub codziennie) weryfikowany jest stan faktyczny lodów w kuwetach vs stan w systemie.

### 4. Zamówienia B2B
1.  **Order**: Klient B2B loguje się i składa zamówienie (`B2BOrder`) wybierając smaki z `Flavors`.
2.  **Processing**: Admin/Magazynier zatwierdza zamówienie do realizacji.
3.  **Shipment**: Zamówienie jest realizowane podobnie jak transfer wewnętrzny.

## Kluczowe Encje Biznesowe

- **Flavor (Smak)**: Podstawowa jednostka produktowa (np. "Śmietanka", "Pistacja"). Posiada atrybuty jak kolor, cena, kategoria.
- **Batch (Partia)**: Konkretna wyprodukowana ilość danego smaku, z datą produkcji i numerem seryjnym. Ważna dla śledzenia świeżości (FIFO).
- **Stock (Stan)**: Ilość danego smaku w konkretnej lokalizacji (Magazyn Główny, POS Rynek, Auto Kierowcy).
- **Location (Lokalizacja)**: Fizyczne miejsce przebywania towaru.
