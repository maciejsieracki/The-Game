# 10-operator-r1 — R-CLAUDE-D5-PARTIA10-BRAMKA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA10-BRAMKA-20261231
GOAL: Partia 10 ma czerwony test tools/bramki-przed-push.test.mjs (K2, nr 50) po scaleniu kroków z f6f6ab21b. Każdy krok CI ma lokalną bramkę albo udokumentowaną różnicę; bez osłabiania testu.
ZMIANY/COMMIT: `c2d428cec64407de232669545e3026026325cee5` na gałęzi `claude-wip/d5-p10` (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p10). Poprzedzone merge `ba52f82f23` (`git merge --no-ff f6f6ab21b`, bez konfliktów, 12 plików).
  Allowlista: `tools/bramki-przed-push.map.json` (jedyny zmieniony plik kodu). Raport: `dyspozycje/autobot/runs/R-CLAUDE-D5-PARTIA10-BRAMKA-20261231/10-operator-r1.md`.
  Nie zmieniano: `gra/`, `frontend-v2.yml`, `dom-harness-ci-exceptions.json`, testów, pinów.

## Czerwień (K1)
Po merge test K2 pada na pierwszym brakującym kroku. Pełna lista (wyliczona sondą, która wypisuje wszystkie braki, nie tylko pierwszy):
1. `.github/workflows/frontend-v2.yml`, job frontend-v2, katalog src-tauri/frontend-v2: `node tools/dom-harness/run-k01b.mjs --pin-dir "$pin_dir"` (krok „K-series harnesses B”)
2. ten sam krok: `node tools/dom-harness/run-k02-styles.mjs --pin-dir "$pin_dir"`
3. ten sam krok: `node tools/dom-harness/run-k05a-units.mjs --pin-dir "$pin_dir"`

Inne workflowy: brak braków. Brak wpisów odstępstw „stale”.

## Zmiany
- Bramka `frontend-v2-harnesy-kb`: dopisano te trzy harnessy na końcu łańcucha `bash -c` (ta sama kolejność co krok CI, ten sam pin `git archive 9b019a7d…`, `--pin-dir "$pin_dir"`). Opis gałęzi uzupełniono.
- Trzy wpisy `rozbieznosci` dla `frontend-v2.yml` z powodem (argv `bash -c` nie pasuje do polecenia kroku CI; tak samo jak pozostałe harnessy partii B).
- Pinu ani harnessów nie zmieniano. Wpisy `run-k01b`, `run-k02-styles`, `run-k05a-units` były już usunięte z `dom-harness-ci-exceptions.json` przez scalenie f6f6ab21b, więc harnessy są w CI jako zielone wymagane.

## TESTY
Przed (baza 2aed55901 po merge, bez zmian mapy): `node --test tools/bramki-przed-push.test.mjs` = 68 pass, 1 fail (K2).
Po (`c2d428ce`):
- `tools/bramki-przed-push.test.mjs`: 69/69 pass.
- Mutacja: usunięty wpis `run-k01b` → K2 czerwone z komunikatem „no local gate of this workflow and no documented difference”. Plik przywrócony z kopii (cmp OK), 69/69 ponownie.
- Wszystkie `tools/*.test.mjs` i `tools/i18n/*.test.mjs` w korzeniu repo: 25/25 OK. Czas (real/user): przed 62,9 s / 35,6 s CPU, po 60,2 s / 34,6 s CPU (Równolegle działają inne tematy, na 4 rdzeniach).
- `src-tauri/frontend-v2`: wszystkie `tools/*.test.mjs` (22) i `tools/dom-harness/*.test.mjs` (12) = 32/32 OK, w tym `check-dom-harness-ci.test.mjs` (22/22 pass) i `check-frontend-ci-paths.test.mjs`. Czas 115 s real / 122 s CPU (npm ci w worktree, 60 pakietów).
- Lokalna bramka `frontend-v2-harnesy-kb` (łańcuch z mapy uruchomiony poleceniem z katalogu frontend-v2, pin `git archive 9b019a7d`): rc=0. Trzy nowe harnessy: run-k01b ZIELONE (F wartości+DOM roznice 0, przypadki 1707; X, E, N, P, J OK), run-k02-styles ZIELONE (asercji 14, różnic 0), run-k05a-units ZIELONE (porównań 6136, różnic 0).
- `actionlint .github/workflows/*.yml`: rc=0.
- `git diff --check`: bez uwag.
- Nie uruchamiano: harnesy przeglądarkowe (Playwright/Chromium), natywnej aplikacji Tauri, cargo (nie dotyczy zmian).
- Cargo: nie uruchamiano, katalog CARGO_TARGET_DIR nie powstał.

## BLOKADY
Brak blokad technicznych. Uwagi do Evaluatora:
- Zatwierdzone przez CI czas kroków `run-k01b` (ok. 22 s wall na tej maszynie) jest mierzony lokalnie; w CI (2 vCPU) nie zweryfikowano. Krok ma limit `timeout-minutes: 3`.
- Commit: dispatch żądał stopki `Co-Authored-By: Claude <noreply@anthropic.com>`, a reguła atrybucji sesji wskazuje `Claude Haiku 5.5`. Użyto wariantu z reguły sesji (zgodnie z zasadą, że instrukcje użytkownika mają pierwszeństwo nad poleceniem z workflow). Pozostałe linie: `Claude-Session` jak w dispatchu.

## RUNDY
1/10. Brak eskalacji. Brak DECISION_REQUIRED (web nie był potrzebny: rozstrzygnięcie wynika z istniejącego wzorca w mapie i z pinu 9b019a7d w gałęzi kb).

## NASTĘPNY KROK
Evaluator (runda 1): sprawdzić commit `c2d428ce` (diff tylko `tools/bramki-przed-push.map.json`), powtórzyć test K2 i mutację, sprawdzić czy trzy harnessy na pinie 9b019a7d są zielone. Potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
(brak push, brak PR, brak merge do wip, brak zmian w gra/)
