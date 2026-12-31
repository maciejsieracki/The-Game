STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SHELLCHECK-APT-20261231
GOAL: Bramka shellcheck-sledzone czerwona na shellcheck >=0.11: .github/scripts/apt-install.sh:33 SC2337 (grep -q za potokiem przy pipefail). Naprawić bez wyłączania reguły i bez zmiany zachowania.
ZMIANY/COMMIT: Oceniany commit a9862b0f25c693699573a6b2cdc41a7aca926db3 (claude-wip/d5-sc-apt, rodzic ec817fdea3, dispatch na bazie 443661c2e7). Diff względem 443661c2e7: .github/scripts/apt-install.sh (1 linia, 33), dyspozycje/autobot/runs/R-CLAUDE-D5-SHELLCHECK-APT-20261231/00-dispatch.md, 10-operator-r1.md. Allowlista zachowana: brak zmian w apt-install.test.sh, gra/, innych skryptach. Zmiana linii 33: `grep -v ... | grep -q '://'` na `grep -q '://' < <(grep -v ... "$mirror_file")`. Brak zmian w gra/. Raport evaluatora zapisany bez commitu.
TESTY:
  - Świeży worktree --detach a9862b0f25 (usunięty po ocenie).
  - shellcheck 0.12.0 (pip shellcheck-py 0.12.0.1 w venv scratchpad): `bash .github/scripts/shellcheck-sledzone.sh` -> "shellcheck-sledzone: 10 file(s)", exit 0.
  - shellcheck 0.9.0 (systemowy): `git ls-files -- '.github/*.sh' 'tools/*.sh' | xargs shellcheck` -> exit 0.
  - Base 443661c2e7 pod shellcheck 0.12.0 daje SC2337 na linii 33 (potwierdza, że bramka była czerwona i zmiana usuwa przyczynę).
  - `bash .github/scripts/apt-install.test.sh` -> "apt-install: all tests pass", exit 0.
  - Mutacja (warunek zamieniony na `false`, cofnięcie z kopii, cmp): test exit 1, 2 linie FAIL; po przywróceniu test exit 0. Zweryfikowana tylko mutacja warunku (nie mutacja sed; Operator raportuje ją jako czerwoną, nie powtarzałem).
  - Równoważność starego i nowego warunku (pipefail, bash) na plikach: pusty, tylko azure, jeden niezazure `http://a/x`, azure+niezazure, śmieci, nieistniejący plik. Wyniki old=new we wszystkich przypadkach (0 dla pliku z innym mirrorem, 1 w pozostałych). Różnica istnieje tylko w wyścigu SIGPIPE pod pipefail (dokładnie to, co naprawia SC2337), nie w zachowaniu skryptu.
  - `git diff --check 443661c2e7 a9862b0f25`: exit 0.
  - Pokrycie testów gałęzi warunku: "slow-update"/"slow-download" (inny mirror istnieje) i "one mirror" (brak innego mirrora) - zgodnie z K2.
  - Cargo: nie uruchamiano (zmiana wyłącznie w bashu), nic do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control (sonnet/medium od rundy 6; w rundzie 1 haiku/medium wg dispatchu) — weryfikacja tych samych bramek i dopiska o rust-testy-po-lint (nie ruszane przez commit, zgodnie z dispatchem). Bez integracji i bez pusha przez Evaluatora.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (nie blokują PASS, bez poprawki kodu wymaganej przez Obronę):
1. dyspozycje/autobot/runs/R-CLAUDE-D5-SHELLCHECK-APT-20261231/10-operator-r1.md, pole ZMIANY/COMMIT: raport nie podaje pełnego SHA commita (Operator odsyła do `git rev-parse HEAD`). Oczekiwana poprawka w kolejnej rundzie raportu Operatora albo w raporcie integracji: SHA a9862b0f25c693699573a6b2cdc41a7aca926db3 wpisany w polu ZMIANY/COMMIT.
2. 10-operator-r1.md, pole ZMIANY/COMMIT podaje bazę `ec817fdea3` (dispatch), podczas gdy dispatch deklaruje BAZA: 443661c2e7. Diff względem 443661c2e7 zawiera tylko allowlistę, więc to nazewnictwo, nie wada. Oczekiwana poprawka (opcjonalna): doprecyzować w raporcie, że ec817fdea3 to commit dispatchu leżący na 443661c2e7.
3. 10-operator-r1.md: Operator pisze, że pokrywa mutacje "usunięcia sed" i "usunięcia grep" jako czerwone. Tego nie powtórzyłem (zweryfikowałem tylko mutację warunku); nie jest to ustalenie blokujące.
4. Zmiana wymaga wyjaśnienia w opisie: "bez zmiany zachowania" jest prawdziwe dla wszystkich ścieżek, poza wyścigiem SIGPIPE pod pipefail, który zostaje usunięty. Oczekiwana poprawka: brak; ewentualnie jedno zdanie w commit message.
