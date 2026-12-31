# 15-evaluator-r2 — R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231
GOAL: CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.
ZMIANY/COMMIT: ocenia commit 5c97a2390c (claude-wip/d5-audyt). Evaluator nie zmienia kodu i nie commituje. Ten raport jest niezacommitowany (jak 11-evaluator-r1.md i 13-final-control-r1.md).
  Diff baza b373280944977615510d181ab7dfb3dac7bdc8d9 .. 5c97a2390c: 6 plików, wszystkie w allowliście:
  - `.github/workflows/dependency-audit.yml` (nowy, 124 linie, kod)
  - `tools/bramki-przed-push.map.json` (+18, wpis workflow)
  - `dyspozycje/.../00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md` (katalog runu)
  Lockfile'e, `gra/`, `gra-robocza/`, `gra-kanon/`, `tools/*.test.mjs`: BEZ ZMIAN.
TESTY (wyniki własne, świeży worktree `--detach 5c97a2390c`, usunięty po pomiarze):
  - K1 spis: 9 śledzonych locków poza gra/ (8× Cargo.lock: rust-port/{client,engine,i18n,renderer,renderer/tools/web_compare/engine_inputs,spike-gpu-embed,view-model}, src-tauri; 1× src-tauri/frontend-v2/package-lock.json). Zgodne z 10-operator-r1.md.
  - K1 PRZED (cargo-audit 0.23.0 zainstalowane lokalnie z `--locked`, advisory-db pobrana przez proxy): tabela Cargo identyczna z 10-operator-r1.md (client 3/7, engine 3/4, i18n 0/0, renderer 4/8, web_compare/engine_inputs 3/4, spike-gpu-embed 5/15, view-model 3/3, src-tauri 5/18). npm audit: critical 1, high 1, moderate 1, low 0. Zgodne z raportem Operatora.
  - K2 / K3: uruchomiłem bloki `run:` obu kroków audytu (wyciągnięte z YAML, `bash -eo pipefail`) na prawdziwych narzędziach w worktree: rc 0 obu kroków; tabele w GITHUB_STEP_SUMMARY wypełnione wierszami `reported`, zero `TOOL ERROR`. Lockfile'e nienaruszone (`git status` czysty poza katalogiem wynikowym `audit-out/`, który usunąłem).
  - K2 ścieżka awarii: nie symulowałem ponownie; Operator r2 pokazał ją stubem (rc=1 + `TOOL ERROR` + `::error`). Odczytem kodu potwierdzam: brak poprawnego JSON → TOOL ERROR → `tool_fail=1` → `exit 1` (linie 76-90 i 111-124). Poprawka Operatora r2 (`rc=0` i `|| rc=$?`, linie 74-75 i 109-110) jest na miejscu: exit 1 narzędzia przy znaleziskach nie przerywa skryptu pod `-e`.
  - K4 actionlint `-no-color .github/workflows/dependency-audit.yml`: rc 0.
  - K4 shellcheck `-s bash` na 3 blokach `run:` (install, cargo, npm): rc 0 ×3.
  - K4 `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 715, pass 715, fail 0, rc 0.
  - K4 `node --test tools/bramki-przed-push.test.mjs`: 66/66 pass. `bramki-przed-push.map.json` parsuje się jako JSON.
  - K4 `node tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9`: `0 hit(s); 0 warning(s)`, rc 0. Uwaga: w moim worktree policzono 124 dodane linie w zakresie (Operator podał 121); różnica wynika z liczby commitów własnych w zakresie, nie z defektu kodu.
  - K4 `git diff --check b373280944 5c97a2390c`: rc 0.
  - `node tools/cargo-locked-check.mjs`: `workflow=14 komend-cargo=58 Cargo.lock=8 naruszeń=0`, rc 0 (zgodne z 10-operator-r1.md po korekcie Obrony).
  - Akcje: `actions/checkout@v4`, `dtolnay/rust-toolchain@1.100.1` — przypięte tagiem; w całym `.github` nie ma ani jednego pinu SHA (30× checkout@v4, 17× rust-toolchain@1.100.1), więc to zgodne z konwencją repo.
  - Uprawnienia: `permissions: contents: read`, `persist-credentials: false`, brak sekretów w pliku (zgodnie z K3).
  - Cargo: `CARGO_TARGET_DIR` tego przeglądu użyty tylko do instalacji cargo-audit w katalogu poza repo; katalogi `eval-r2-target` i `eval-r2-bin` usunięte.
BLOKADY: brak blokad technicznych dla oceny. Ograniczenie z góry znane: realny run joba w GitHub Actions nie był i nie może być uruchomiony (push zakazany w temacie); dowód obejmuje actionlint, shellcheck, faktyczne uruchomienie kroków z prawdziwymi narzędziami i odczyt semantyki błędów.
RUNDY: 2/5 wg 00-dispatch.md (RUNDA 2/5 w raporcie Operatora). Zlecenie podaje „Runda 2/10”. Rozbieżność limitu pozostaje do rozstrzygnięcia przez orkiestratora (nie blokuje werdyktu).
DEFENSE NEEDED: nie. Nie stwierdzono wady w zakresie tematu wymagającej poprawki kodu.

## Ustalenia

Brak wad, które wymagają poprawki w zakresie tematu. Poniższe to uwagi do świadomej decyzji (nie FAIL):

1. `.github/workflows/dependency-audit.yml:111-117` — awaria narzędzia (np. niedostępna advisory-db albo registry npm) czerwieni job i tym samym PR/wip. Jest to zgodne z K2 („awaria samego narzędzia jest widoczna”), ale w tension z GOAL („nie czerwieni PR ani wip”). Do decyzji właściciela, czy awaria narzędzia ma być czerwona, czy tylko żółta/widoczna w podsumowaniu. Nie blokuje werdyktu.
2. `.github/workflows/dependency-audit.yml:50` i `:45` — pin akcji tagiem (nie SHA). Zgodne z konwencją repo (zob. TESTY); notatka na przyszłość, nie wymaga zmiany w tym temacie.
3. `14-operator-r2.md` (raport Operatora r2, pkt 1) podaje linie 72-75 i 109-111 — faktycznie `rc=0` jest w liniach 74 i 109, wywołanie audytu w 75 i 110. Drobna nieścisłość numeracji, bez wpływu na wynik.
4. Wynik `check-new-code-en` 124 linie (Evaluator) vs 121 (Operator) — różnica zakresu commitów, bez wpływu na rc 0.
5. Realne zachowanie joba w GitHub Actions (w tym czas `cargo install` i dostęp do advisory-db z runnera) pozostaje niezweryfikowane do pierwszego pusha poza tym tematem.

NASTĘPNY KROK: Final Control r2 (przegląd allowlisty, zgodności K1-K4 z tym raportem i decyzji w pkt 1 oraz limitu rund).

DEPLOY/PUSH: NIE WYKONANO
