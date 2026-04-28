Znalazłem przyczynę błędu: produkcja tworzy rekord partii (`production_batches`), ale drugi krok — wpis do ledgeru mroźni (`inventory_moves`) — próbuje użyć na sztywno starego ID mroźni:

```text
4e26573c-b007-4136-aea4-c2ba110dcda2
```

W bazie istnieje już „Mroźnia Centralna”, ale pod innym ID:

```text
e965e486-03ed-4d56-8d16-69f120d09d42
```

Dlatego po odświeżeniu widać produkcję w „Dziś wyprodukowane”, ale nie pojawia się w mroźni — pierwszy INSERT przeszedł, drugi INSERT do stanów mroźni nie przeszedł przez foreign key.

Plan naprawy:

1. **Ustabilizować systemową lokalizację mroźni**
   - Dodać migrację, która przywróci/utworzy rekord `Mroźnia Centralna` dokładnie z ID oczekiwanym przez kod i funkcje bazowe:
     ```sql
     4e26573c-b007-4136-aea4-c2ba110dcda2
     ```
   - Jeśli w bazie istnieje już mroźnia pod innym ID, nie usuwać jej automatycznie, tylko bezpiecznie dodać brakujący rekord systemowy. To natychmiast naprawi foreign key przy nowych produkcjach.

2. **Naprawić już dodane partie, które nie trafiły do mroźni**
   - Dodać migrację uzupełniającą brakujące wpisy `inventory_moves` dla partii produkcyjnych, które mają rekord w `production_batches`, ale nie mają ruchu typu `production`.
   - Każdy taki wpis zostanie dodany jako nowy rekord ledgerowy, bez modyfikowania istniejących ruchów, zgodnie z zasadą INSERT-ONLY.
   - Dla obecnie wykrytych partii oznacza to dopisanie ruchów do mroźni dla czterech partii Śmietanki widocznych w bazie.

3. **Zabezpieczyć UI przed podobnym problemem w przyszłości**
   - Zaktualizować `src/hooks/useBatches.ts`, żeby nie polegał wyłącznie na hardcodowanym ID bez żadnej kontroli.
   - Przed dodaniem ruchu produkcyjnego aplikacja sprawdzi, czy systemowa mroźnia istnieje.
   - Jeśli nie istnieje, użytkownik dostanie jasny komunikat typu: „Brak systemowej lokalizacji Mroźnia Centralna — skontaktuj się z administratorem”, zamiast częściowo zapisać produkcję i pokazać niezrozumiały błąd foreign key.

4. **Poprawić spójność widoków mroźni**
   - Upewnić się, że widoki i hooki nadal czytają stan z tej samej systemowej mroźni.
   - Po poprawce nowe produkcje będą od razu widoczne w mroźni bez konieczności ręcznej korekty.

Efekt po wdrożeniu:

```text
Dodanie produkcji
  -> tworzy partię produkcyjną
  -> dopisuje ruch inventory_moves do Mroźni Centralnej
  -> partia pojawia się w „Dziś wyprodukowane” i w „Mroźnia”
```

Nie będę usuwał istniejącej lokalizacji dodanej ręcznie, żeby nie ryzykować utraty powiązań. Jeśli później będzie potrzebne sprzątnięcie duplikatu mroźni, można zrobić to osobno po sprawdzeniu, czy nie ma do niego przypisanych danych.