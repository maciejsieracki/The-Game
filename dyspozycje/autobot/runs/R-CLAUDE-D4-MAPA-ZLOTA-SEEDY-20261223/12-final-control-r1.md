STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223
GOAL: Test złotych map dowodzi, że dla 5 seedów i 3 rozmiarów (76x52, 108x74, 168x120) hash pełnej mapy z generatora portu jest równy hashowi mapy z webu przy tych samych genOpts.
ZMIANY/COMMIT: oceniony e42cc4a57f2459c7dd4d37793836b08aa813144d; Final Control nic nie zmienił ani nie commitował.

ZARZUTY: Evaluator nie zgłosił żadnych; własnych brak.

KRYTERIA (własny pomiar, świeży worktree, własna kopia pinu i własne esbuild/jsdom):
1. PRAWDA. 15/15 zgodnych; 4 typy w każdym rozmiarze; seedów nie ma w p6_m18_*. genOpts porównane z applyMenuParams i doStartGame w main.ts pinu.
2. PRAWDA. Serializacja w golden.rs i .mjs ta sama; 9 hashy składowych i pełny.
3. PRAWDA. Wszystkie 3 pliki wektorów wygenerowane ponownie, identyczne bajtowo (15 map).
4. PRAWDA. Test woła generate z jawnymi opcjami, bez session_gen_opts.
5. PRAWDA. Mutacja 0x5eed -> 0x5eec: 5/5 map 76x52 czerwonych, tylko część villages.
6. PRAWDA. Brak #[ignore], podział na 3 pliki, opcje z liczbami w raporcie Operatora.
7. PRAWDA. Bez naprawy czerwienieją 108x74 wyspy/4711 (deposits) i kontynenty/314159 (deposits, randCalls). Przyczyna potwierdzona w kodzie: web kasuje hex.zloze w reliefie (gen-helpers.ts:2115), port kasował tylko znacznik. Samej sondy po fazach nie powtarzałem.

BRAMKI:
- p6_d4: 6/6, 5/5, 5/5; p6_m00_skeleton 5/5; p6_m18_a 4/4; p6_m18_b 5/5
- pełne cargo test silnika (wcześniej NIE_ZMIERZONO): 605 zestawów, 4847 zielonych, 0 czerwonych, 2 ignorowane
- fmt --check 0; clippy --all-targets -D warnings 0; git diff --check 0
- baza d1ec17fb jest przodkiem; diff = allowlista (11 plików); params.rs, cluster_*.rs i gra/ bez zmian
- mutacje cofnięte przez kopię pliku, worktree czysty

CZAS (debug, load ok. 6-7, maszyna obciążona): 76x52 14 s, 108x74 62 s, 168x120 274 s. Czasy przy niskim obciążeniu: NIE_ZMIERZONO.

§16b: dispatch jest, GOAL i ID bez zmian, runda 1/5, Evaluator objął §16a. Rejestr aktualizuje orkiestrator przy integracji.

UWAGI (poza kryteriami):
1. Mutacja ostatniego pierścienia wybrzeża 2 -> 1 w pass_final_gates nie czerwieni map 76x52; większych rozmiarów z nią nie sprawdzano.
2. Całość testów trwa ponad 3 min mimo podziału; przyspieszenie to pozycja 15 D4.
3. Naprawa zmienia złoża części map odtwarzanych z seeda. Skutek dla starych zapisów: NIE_ZMIERZONO; do zapisania jako osobna pozycja D4.
4. Domyślne liczby cywilizacji i miast-państw kreatora różnią się od defaultów z etykiety mapy: do pozycji 6 i 10 D4.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
