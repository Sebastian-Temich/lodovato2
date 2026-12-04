# Decyzje projektu

Plik wspólny, aktualizuje orkiestrator. Decyzje workerów przenosi z raportów `T-NR.md`.

| Data | Źródło | Pytanie | Decyzja |
|---|---|---|---|
| 2026-12-03 | wlasciciel | Rozwój, uruchomienie i testy na lokalnym Supabase (Docker), z bazą odtworzoną z migracji w repo; baza w Supabase Cloud bez zmian do decyzji o publikacji i produkcji | decyzja właściciela 2026-12-03 przy analizie (zmienia wcześniejsze 'rozwój na oryginalnej bazie w chmurze'): pełne uruchomienie lokalne, potem testy funkcjonalne, bezpieczeństwa i weryfikacja kodu, dopiero potem publish w Lovable i decyzja o produkcji. Cofnięcie: polecenie właściciela; migracje z repo można zastosować w chmurze dopiero po decyzji |
| 2026-12-04 | wlasciciel | E-001: przyjęcie ryzyka funkcji serwerowych bez autoryzacji (admin-users bootstrap, qa-*) w Supabase Cloud do akceptacji analizy | odpowiedź właściciela 'E-001: C' 2026-12-04; funkcje mogą być wdrożone w chmurze, agenci nie mają do niej dostępu. Cofnięcie: właściciel w panelu usuwa funkcje qa-* i zmienia hasła kont; naprawa admin-users jako zadanie po M1 |
