STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-HEX-20261223
GOAL: Dla tych samych map i ustawień port wybiera ten sam heks startowy gracza co web, zarówno przez findBestPlayerStartHex, jak i przez plan klastra używany w nowej grze, a dowodzi tego test na ustalonych seedach.
ZMIANY/COMMIT: oceniany a7dafd71aa0e78c7265d7575a01a5db7cda9d9eb; baza 20d43dc10 jest przodkiem; 5 plików, wszystkie w allowliście; wytwór bez zmian

WERDYKTY: brak zarzutów, brak nowych wad.

TESTY (własny świeży worktree i target, web z pinu 07d2fbd72):
- Wektory wygenerowane od nowa: identyczne bajtowo z zacommitowanymi.
- K1: p6_d4_start_hex 3/3, 86,3 s; 11 map (5 Malenki, 4 Mały, 2 Standardowy), 4 typy świata.
- K1, próba własna: 11 innych seedów (90001-90011, ten sam układ rozmiarów) 11/11 zgodnych: hash mapy, best, wynik, stolica, start planu, sloty.
- K2: test woła generate::generate z jawnymi opcjami; session_gen_opts nie jest używane.
- K3: cofnięcie naprawy (cluster_compute.rs:608, &ladowe) czerwieni test: Malenki/kontynenty/1234 daje (60,39), web (61,37). Przywrócone kopią pliku. Mutacji punktacji nie powtarzałem (NIE_ZMIERZONO tutaj, zmierzyli ją Operator i Evaluator).
- K4: osiągalne w webie. "Wyłączone" zeruje miasta-państwa (main.ts, applyMenuParams), cluster-spawn.ts zwraca (0,0) bez slotów; zmierzone na Standardowy/wyspy/7920/20%. validateFirstPlayerCityPlacement odrzuca miasto poza kręgiem startu. Port: playable_map_gen.rs, build_session_cluster_start_plan zwraca None, a gałąź None w planie sesji bierze heks z punktacji. Opis reszty do pozycji 13 zgodny z kodem.
- K5: naprawa zgodna z clusters.ts (ostatni argument ladowePlayer). Zielone: p6_1c_start_cluster 8/8, p6_m10_* (16, 14, 4, 3, 2), p6_m12_* (12, 4, 8, 5), playable_map_generation 10 (1 ignorowany pomiar, plik niezmieniony w temacie), p6_sesja_ai_a 12, p6_sesja_ai_b 18.
- cargo fmt --check, clippy --all-targets -D warnings, git diff --check: OK.
- NIE_ZMIERZONO: pełny zestaw testów silnika, mapy większe niż Standardowa, UI webu.

CHECKLISTA §16b: dispatch jest, GOAL i ID bez zmian; zarzutów brak, Evaluator podał własne pomiary; licznik 1/5 zgodny; tematu nie ma jeszcze w REJESTR-PROSB-I-ZADAN.md (wpis przy integracji, poza allowlistą); temat bez węzłów.

UWAGI (poza kryteriami, do zapisania jako osobne pozycje):
1. Generator: na części seedów mapa portu różni się od webu o kilka heksów reliefu (np. Malenki/wyspy/555001/40%/relief high, Standardowy/wyspy/1/20%); według Operatora i Evaluatora, sam nie mierzyłem.
2. Pozycja 13, decyzja właściciela: przy braku klastra (0,0) jak w webie albo heks z punktacji.
3. Naprawy pilnuje w tym teście jedna mapa: Malenki/kontynenty/1234 (pomiar Evaluatora). Nie usuwać jej z wektorów.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
