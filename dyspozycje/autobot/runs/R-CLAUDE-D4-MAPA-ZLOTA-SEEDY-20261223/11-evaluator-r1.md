STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223
GOAL: Test złotych map dowodzi, że dla 5 seedów i 3 rozmiarów (76x52, 108x74, 168x120) hash pełnej mapy z generatora portu jest równy hashowi mapy z webu przy tych samych genOpts.
ZMIANY/COMMIT: oceniony e42cc4a57f2459c7dd4d37793836b08aa813144d; Evaluator nic nie zmienił ani nie commitował.

ZARZUTY: brak.

KRYTERIA (własny pomiar, świeży worktree):
1. PRAWDA. 15/15 zgodnych; 4 typy w każdym rozmiarze; seedy inne niż w p6_m18_* (1234, 987654). genOpts porównane z applyMenuParams/doStartGame w main.ts pinu; kreator w jsdom ładuje prawdziwe dane (15 cywilizacji).
2. PRAWDA. Składowe i serializacja takie same w golden.rs i .mjs; hash pełny i 9 składowych.
3. PRAWDA. Ponowne wektory z własnej wypakowanej kopii pinu: wszystkie 3 pliki identyczne bajtowo (15 map, także 168x120 wyspy/17, której Operator nie powtórzył).
4. PRAWDA. Test woła generate z jawnymi opcjami; brak session_gen_opts.
5. PRAWDA. Mutacja stałej strumienia złóż 0x9e3779b9 -> ...b8: 5/5 map 76x52 czerwonych. Mutacja szumu lasu 0.15 -> 1.5: 3/5 czerwonych na 108x74, 76x52 zielone; 0.15 -> 0.16 na 76x52 niewykryta (108x74 nie sprawdzano).
6. PRAWDA. Bez #[ignore], podział według rozmiaru, opcje opisane.
7. PRAWDA. Sonda po fazach: nazwa bez znacznika pojawia się pierwszy raz po reliefie w pass_final_gates (14,57 cyna; 105,31 miedź), zgodnie z raportem. Bez naprawy czerwienieją dokładnie 108x74 wyspy/4711 i kontynenty/314159.

DODATKOWO: 8 nowych map 76x52 (seedy 901-908, hashe z webu) zgodne 8/8; bez naprawy 4/8 rozbieżne. Naprawa nie jest dopasowana do 15 przypadków.

TESTY:
- p6_d4: 6/6, 5/5, 5/5; p6_m00_skeleton 5/5; p6_m18_a 4/4; p6_m18_b 5/5
- p6_sesja_ai_a 12/12; playable_map_generation 10/10 (1 ignorowany, plik spoza diffu); playable_mapgen_d1b 9/9; session_map_features 11/11
- fmt --check OK; clippy --all-targets -D warnings: 0; git diff --check OK; diff = allowlista (11 plików)
- mutacje i sondy cofnięte przez kopię pliku

CZAS 168x120 (debug, load 6,2 na starcie): 253 s.

§9 i §16a: bez naruszeń; brak sekretów, usunięć, zmian w gra/, params.rs i cluster_*.rs; GOAL zgodny z dispatchem.

UWAGI (nie blokują):
- Mapa w first_city.rs jest odtwarzana z seeda. Zapis sprzed naprawy, wykonany przed założeniem pierwszego miasta, może teoretycznie dostać mapę po naprawie; skutku NIE_ZMIERZONO.
- Drugie wywołanie sync_deleted (przed końmi) nie usunęło niczego w 18 mapach objętych sondą; działa zapobiegawczo.

NIE_ZMIERZONO: pełny zestaw testów silnika; czasy na bezczynnej maszynie.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
