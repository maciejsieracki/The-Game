STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SHELLCHECK-APT-20261231
GOAL: Bramka shellcheck-sledzone czerwona na shellcheck >=0.11: .github/scripts/apt-install.sh:33 SC2337 (grep -q za potokiem przy pipefail). Naprawić bez wyłączania reguły i bez zmiany zachowania.
ZMIANY/COMMIT: Gałąź claude-wip/d5-sc-apt, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sc-apt, baza ec817fdea3 (dispatch). Zmieniony plik (allowlista): .github/scripts/apt-install.sh, linia 33:
  przed: if [ -f "$mirror_file" ] && grep -v 'azure\.archive\.ubuntu\.com' "$mirror_file" | grep -q '://'; then
  po:    if [ -f "$mirror_file" ] && grep -q '://' < <(grep -v 'azure\.archive\.ubuntu\.com' "$mirror_file"); then
  Wzorzec zalecany przez SC2337 (wejście bez potoku). Zachowanie bez zmian: warunek jest prawdziwy wtedy i tylko wtedy, gdy plik mirrorów istnieje i zostaje jakikolwiek mirror inny niż azure; przy błędzie odczytu wewnętrznego grep pusty wynik daje tę samą gałąź (fałsz) co przed zmianą. apt-install.test.sh bez zmian. Katalog runu: dodano wyłącznie ten raport. Commit: pełne SHA w polu commit wyniku Operatora (wynik `git rev-parse HEAD` na gałęzi claude-wip/d5-sc-apt; SHA nie może być wpisane do własnego commita).
  Git: git diff --check bez uwag. git add konkretnych plików, bez git add -A. Nie zmieniano gra/, nie pushowano, nie tworzono PR, nie mergowano.
TESTY:
  PRZED:
  - shellcheck-sledzone (shellcheck 0.12.0 z venv pip shellcheck-py>=0.11 w scratchpad, PATH na początku): exit 1, SC2337 (warning) w apt-install.sh linia 33, 10 plików, real 0.745 s, user 0.705 s.
  - shellcheck 0.9.0 (systemowy) na .github/scripts/apt-install.sh: exit 0.
  - apt-install.test.sh: "apt-install: all tests pass", exit 0, real 6.04 s, user 0.43 s (maszyna współdzielona).
  PO:
  - shellcheck-sledzone (0.12.0): "shellcheck-sledzone: 10 file(s)", exit 0, real 0.748 s, user 0.701 s.
  - shellcheck 0.9.0 na apt-install.sh: exit 0.
  - apt-install.test.sh: "apt-install: all tests pass", exit 0, real 8.18 s, user 0.41 s (maszyna współdzielona, czasy zgodne z PRZED w user).
  - git diff --check: exit 0.
  Mutacje (czerwień testów, po każdej przywrócono plik z kopii, cmp potwierdził przywrócenie, testy znów zielone):
  - warunek zawsze fałszywy (zzzz zamiast '://'): czerwona, 2 FAIL (gałąź "other mirror kept" i "azure dropped").
  - usunięty grep w warunku (&& true): czerwona, 1 FAIL ("one mirror: file not emptied").
  - usunięte sed (bez usunięcia azure): czerwona, 2 FAIL.
  Pokrycie obu gałęzi warunku: "slow-update"/"slow-download" (mirror inny istnieje, sed usuwa azure) oraz "only one mirror" (brak innego mirrora). Gałąź "fast" nie wchodzi w warunek (zachowana).
  Cargo: nie uruchamiano (zmiana tylko w bashu); CARGO_TARGET_DIR nie powstał, nic do usunięcia.
  Uwaga: pip zainstalował shellcheck 0.12.0 (nie 0.11.x); wymóg K1 (>=0.11) spełniony.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje diff i wyniki PRZED/PO, potem Final Control. Bez integracji i bez pusha przez Operatora.
DEPLOY/PUSH: NIE WYKONANO
