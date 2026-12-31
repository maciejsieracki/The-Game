STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231
GOAL: Naprawić czerwony test "prawdziwy cargo build: proces build-script-build wystartowal" w tools/clean-test-binaries.test.sh (Tools tests na ad37b028e5), bez osłabiania asercji, z diagnostyką drzewa procesów cargo przy porażce.
ZMIANY/COMMIT: Stan badany: 9573533e67 (gałąź claude-wip/d5-cb-ci), baza 6d91bd9568, merge-base = 6d91bd9568. Zakres diff = 3 pliki, wszystkie w allowliście: tools/clean-test-binaries.test.sh (+41/-2), dyspozycje/autobot/runs/R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231/00-dispatch.md, .../10-operator-r1.md. Nie zmieniono gra/. FC nie commitował ani nie zmieniał plików.

TESTY (pomiary na 9573533e67, w świeżym worktree detached, usuniętym po badaniu):
- git diff --check 6d91bd9568 9573533e67: czysto.
- bash tools/clean-test-binaries.test.sh jako root: "== wynik: 85 ok, 0 FAIL, 0 SKIP", RC=0.
- bash tools/clean-test-binaries.test.sh --mutations: "mutacje: zabitych 15 z 15", RC=0.
- Reprodukcja bazy: plik testu z 6d91bd9568 z CARGO_BUILD_BUILD_DIR (osobny build-dir): "FAIL prawdziwy cargo build: proces build-script-build wystartowal", wynik 84 ok, 1 FAIL.
- Nowy test z CARGO_BUILD_BUILD_DIR: 85 ok, 0 FAIL, 0 SKIP. Nowy test w układzie domyślnym: 85 ok, 0 FAIL, 0 SKIP.
- Kontrola asercji: detektor build_script_alive zamieniony w kopii testu na zawsze-fałsz: "FAIL prawdziwy cargo build: proces build-script-build wystartowal", 84 ok, 1 FAIL. Diagnostyka wypisała tylko drzewo CARGO_PID (pid, ppid, cmdline: cargo build i potomek build-script-build) oraz linię "katalogi build" z liczbą wpisów w $ROOT/debug/build.
- shellcheck 0.9.0 (system) na obu skryptach: RC=0, bez uwag.
- shellcheck 0.12.0 (shellcheck-py 0.12.0.1, venv w scratchpad, usunięty): RC=0, bez uwag. Spełnia wymóg >=0.11.
- Diff asercji: linia check "prawdziwy cargo build: proces build-script-build wystartowal" [ "$bs" -eq 1 ] bez zmian. Zmienił się tylko sposób wykrywania (build_script_alive, potomkowie CARGO_PID, 300 x 0,1 s jak wcześniej). Nie osłabia asercji.

ZARZUTY:
1. ODDAL (nieaktualny). Zarzut opisuje host-wide "pgrep -a -f 'cargo|rustc|build-script|build_script' | head -20" w tools/clean-test-binaries.test.sh:428-433. W 9573533e67 tego kodu nie ma: grep nie znajduje pgrep -a ani head -20 w tym bloku. Blok diagnostyczny to diag_cargo_tree (linie 128-135, wywołanie ok. 439-443): pid/ppid/cmdline samego CARGO_PID i jego potomków (rekurencyjnie przez pgrep -P, bez procesów hosta), plus linia o katalogach build. Wymaganie dispatchu jest spełnione i zmierzone (patrz mutacja wyżej).
2. Brak zarzutu (oznaczone "Bez zastrzeżeń"). Teza zweryfikowana pomiarem: diff = 3 pliki w allowliście, git diff --check czysto, stop_cargo i build_script_alive poprawne, reprodukcja i 85/0/0 w obu układach zgodne z opisem. ODDAL jako zarzut bez podstawy; nic do naprawy.

KRYTERIA KOŃCA (K1 z dispatchu i dopisków rund; dopisków rund w 00-dispatch.md brak poza K1-K3, runda 1/10):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: test jako root 85/0/0 | bash tools/clean-test-binaries.test.sh (root) -> "wynik: 85 ok, 0 FAIL, 0 SKIP", RC=0 | spełnione |
| K1b: mutacje 15/15 | bash tools/clean-test-binaries.test.sh --mutations -> "mutacje: zabitych 15 z 15", RC=0 | spełnione |
| K2: asercja nieosłabiona, czerwieni gdy build.rs nie startuje | kopia testu z build_script_alive=zawsze-fałsz -> FAIL na "proces build-script-build wystartowal"; diff asercji bez zmian | spełnione |
| K3a: shellcheck 0.9 | shellcheck 0.9.0 na test i skrypt -> RC=0 | spełnione |
| K3b: shellcheck >=0.11 | shellcheck 0.12.0 (shellcheck-py 0.12.0.1) -> RC=0 | spełnione |
| K3c: tools tests | bash tools/clean-test-binaries.test.sh -> 85/0/0 (patrz K1a) | spełnione |
| K3d: git diff --check | git diff --check 6d91bd9568 9573533e67 -> czysto | spełnione |

Kryteria niezmierzone: brak. Nie uruchamiano rerunu CI na GitHub (zakazane w dispatchu); czerwień Ubuntu 26.04 z runu 52981838051 nie była odtwarzana na tym runnerze, a jedynie reprodukowana przez osobny CARGO_BUILD_BUILD_DIR.

Uwaga (nie blokuje): diagnostyka wypisuje się tylko przy bs=0, czyli w przypadku porażki; zmierzono ją wymuszoną porażką (patrz wyżej).

BLOKADY: brak. Wykonano: git fetch origin rust-port-wip/civ3-claude-20261220; worktree detached 9573533e67 (usunięty); cargo z CARGO_TARGET_DIR w scratchpad (usunięty po bramkach). Nie uruchomiono natywnej aplikacji Tauri, nie zmieniono gra/, nie pushowano, nie mergowano, nie tworzono PR.
RUNDY: 1/10
NASTĘPNY KROK: Integracja/decyzja orkiestratora zgodnie z obiegiem (poza zakresem FC). Brak poprawek do wykonania przez Operatora.
DEPLOY/PUSH: NIE WYKONANO
