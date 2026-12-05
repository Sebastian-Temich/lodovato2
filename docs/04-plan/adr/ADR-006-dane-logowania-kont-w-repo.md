# ADR-006: Dane logowania kont usuwane z bieżącej wersji repo, bez przepisywania historii

Status: proponowana
Data: 2026-12-05

## Kontekst

- Repo jest publiczne (decyzja właściciela 2026-12-04, potwierdzona 2026-12-05).
- Kod funkcji `qa-create-driver`, `qa-cleanup-users`, `qa-reset-passwords` zawiera adresy e-mail kont
  (w domenie firmy i jeden adres prywatny) oraz stałe hasła; `docs/tested_users.md` zawiera listę
  kont ze wspólnym hasłem, a `docs/test/POS_test.md` login i hasło konta punktu (B-212, E-001).
- Obszar ryzyka **Dane osobowe** ma w specyfikacji ocenę `tak`. Minimalny dowód: usuwanie danych i
  brak danych osobowych w logach.
- Decyzje właściciela 2026-12-05: hasła kont i stara baza w chmurze bez zmian (nowa baza
  produkcyjna to osobne zlecenie); historia git zostaje (B-212 w raporcie M1). Odpowiedzi do
  specyfikacji: „Do potwierdzenia” 3 (listę kont usuwamy w całości, z planu testów punktu tylko dane
  logowania) i 5 (test B-212 bez wartości i skrótów).

## Decyzja

1. **Usunięcie z bieżącej wersji:** katalogi trzech funkcji `qa-*` i `docs/tested_users.md` są
   usuwane w całości; w `docs/test/POS_test.md` sekcja danych dostępowych odsyła do konta
   `pos_leader` z lokalnego `supabase/seed.sql` („konto kierownika punktu z lokalnych danych
   testowych”). Istniejące migracje (także z adresami kont technicznych) i archiwalne dokumenty cyklu
   M1 (`docs/cykle/M1/`, `docs/07-realizacja/`) się nie zmieniają: migracje są niezmienne (AGENTS.md),
   a archiwa nie zawierają wartości.
2. **Bez przepisywania historii:** żadnego `filter-repo`, `rebase` ani force-push; wartości zostają w
   historii publicznego repo (ryzyko przyjęte przez właściciela, zamknięcie przy nowej bazie).
3. **Brak wartości w nowych treściach:** commit, PR, raport zadania, testy, fikstury, logi testów i
   dokumentacja wydania nie cytują usuwanych adresów ani haseł, także w postaci skrótu (hash) czy
   fragmentu; opisują je ogólnie („hasła zapisane w kodzie funkcji”).
4. **Dowód bez wartości (B-212):** test B-212 sprawdza brak katalogów `supabase/functions/qa-*` i brak
   pliku `docs/tested_users.md`; wycieków w treści pilnuje job `gitleaks`; brak loginu i hasła w
   `docs/test/POS_test.md` sprawdza review ręcznie (W-02/K3).
5. **Logi:** testy integracyjne wypisują w komunikatach tylko indeks albo identyfikator konta
   fikstury `@example.test`, nigdy adresów kont spoza fikstury.

## Rozważane opcje

- **A. Usunięcie z bieżącej wersji bez przepisywania historii (wybrana):** zgodna z decyzją
  właściciela, bez ryzyka dla forków i synchronizacji Lovable.
- **B. Przepisanie historii (`git filter-repo`) i force-push:** odrzucona przez właściciela; psuje
  synchronizację Lovable i nie usuwa kopii z forków ani cache GitHuba.
- **C. Test z listą skrótów usuniętych haseł:** odrzucona (odpowiedź 5): skrót słabego hasła da się
  odwrócić, a lista zostawiłaby w repo nowy ślad danych.

## Konsekwencje

- Bieżąca wersja repo nie pozwala wdrożyć ani odczytać funkcji `qa-*` i danych logowania; stare
  wersje są w historii i w starej bazie w chmurze do zlecenia nowej bazy.
- Review PR zadania N1 sprawdza diff pod kątem cytowania wartości (🔴 przy wycieku).
- Cofnięcie: nie dotyczy usunięcia (pliki da się przywrócić z historii, czego nie robimy); decyzję o
  historii można zmienić nowym ADR i poleceniem właściciela.
