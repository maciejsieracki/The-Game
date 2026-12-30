# 00-dispatch — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 16de03b37dcaca03f83ebff04b1b4b1968194cd5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-lokalnie, gałąź claude-wip/d5-gpu3d-lokalnie

## WYZWALACZ
Rejestr D5 poz. 81. Mapa bramek twierdzi, że testy gpu3d potrzebują GPU i powłoki, a CI robi je programowo na Mesa lavapipe.

## GOAL
Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.

## KRYTERIA
- N1: pomiar: czas kompilacji i przebiegu całości i kilku filtrów (CARGO_BUILD_JOBS=2, profil jak w CI).
- N2: bramka w tools/bramki-przed-push.map.json (tylko z --pelne) i skrypt w tools/ wybierający filtr po zmienionym module; reguła wyboru jawna i przetestowana; zmiana pliku wspólnego (scene.rs, runtime.rs, mod.rs itd.) = cały zestaw.
- N3: REQUIRE_GPU=1; brak adaptera, SKIPPED albo 0 uruchomionych testów = NIE SPRAWDZONO (kod 3); wzór klasyfikacji: tools/web-compare-lokalnie.mjs.
- N4: prawdziwy przebieg zielony i mutacja w kodzie gpu3d czerwona na wybranym filtrze (mutację cofnij przez kopię pliku).
- N5: mapa (test K2), strażniki workflow, node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN z --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5, git diff --check zielone.

## ALLOWLISTA
tools/ (nowy skrypt i test), tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs i test (tylko gdy konieczne), katalog runu. Bez zmian w src-tauri i workflow. Komentarze po angielsku.

## PLAN TESTÓW
N1, N4, N5. Sprawdź df przed budową; przy mniej niż 8 GB zgłoś.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
cargo test z filtrem bez dopasowań kończy się kodem 0 i „0 passed”. Zielone tylko gdy log pokazuje uruchomione testy.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
