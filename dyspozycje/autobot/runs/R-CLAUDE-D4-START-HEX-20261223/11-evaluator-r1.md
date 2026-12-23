STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-HEX-20261223
GOAL: Dla tych samych map i ustawień port wybiera ten sam heks startowy gracza co web, zarówno przez findBestPlayerStartHex, jak i przez plan klastra używany w nowej grze, a dowodzi tego test na ustalonych seedach.
ZMIANY/COMMIT: oceniany a7dafd71aa0e78c7265d7575a01a5db7cda9d9eb, bez zmian w wytworze

ZARZUTY: brak

TESTY (własny świeży worktree, własny target, web z pinu 07d2fbd72):
- Allowlista: 5 plików, wszystkie dozwolone. Granice §9: brak naruszeń. Istniejące asercje bez zmian. GOAL w raporcie Operatora zgodny z dispatchem.
- Wektory: generator uruchomiony od nowa na pinie, wynik identyczny bajtowo z zacommitowanym plikiem.
- p6_d4_start_hex: 3/3, 168,9 s przy obciążonej maszynie. 11 map (5 Malenki, 4 Mały, 2 Standardowy), 4 typy świata.
- Naprawa: web clusters.ts:3599-3612 podaje ladowePlayer; cluster_compute.rs:608 robi teraz to samo.
- Mutacja A (cofnięcie naprawy): czerwony, Malenki/kontynenty/1234 daje (60,39), web (61,37). Pozostałe 10 map zielone, więc naprawy pilnuje jeden przypadek.
- Mutacja B (s - dev_bonus): czerwony na Malenki. Obie cofnięte kopią pliku.
- Próba niezależna: 16 innych konfiguracji (8 Malenki, 4 Mały, 4 Standardowy, z czego 8 bez miast-państw). Best, wynik, stolica, start planu i sloty zgodne 16/16. Na 15 mapa jest identyczna; Standardowy/wyspy/1 ma inną mapę (różnica generatora podana przez Operatora), a start i tak się zgadza.
- p6_m10_* (5 plików), p6_1c_start_cluster, p6_m12_compute, p6_m12_integration: zielone. fmt, clippy -D warnings, git diff --check: OK.

KRYTERIUM 4: potwierdzone w kodzie pinu i pomiarem. "Wyłączone" zeruje liczbę miast-państw (main.ts, applyMenuParams). Standardowy/wyspy/1/20% daje plan (0,0), najbliższy ląd poza górami jest 62 heksy dalej, promień odsłonięcia to 5/8/10, a pierwsze miasto poza kręgiem jest odrzucane (first-player-city.ts:45). Opis reszty do pozycji 13 (playable_map_gen.rs, None przy braku klastra i heks z punktacji) zgodny z kodem.

UWAGI (nie zarzuty):
- Różnice samych map (relief) są poza allowlistą; wymagają osobnego tematu.
- Wybór między (0,0) jak w webie a heksem z punktacji należy do właściciela.
NIE_ZMIERZONO: pełny zestaw testów silnika; p6_m12_spawn, p6_m12_tables, p6_sesja_ai_*, playable_map_generation; mapy większe niż Standardowa; UI webu.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
