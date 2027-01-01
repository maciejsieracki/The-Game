STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: push na rust-port-wip/claude-* nie uruchamia pełnego CI; CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow uruchamialny ręcznie (workflow_dispatch).
ZMIANY/COMMIT: stan końcowy 9e18f5fcbc (gałąź claude-wip/d5-kgal), baza 7a578196ce, commity bc75adce64 + 9e18f5fcbc. Zakres zgodny z allowlistą: .github/workflows/** (13 plików + code-language, tools-testy), tools/ci-wyzwalacze.mjs + test, katalog runu. Brak zmian w gra/, src-tauri/frontend-v2/tools/, brak zmian kodu przez FC. git diff --stat 7a578196ce..9e18f5fcbc: 16 plików, +332/-2. Worktree FC (detach 9e18f5fcbc) usunięty; node_modules w nim usunięte razem z worktree. Cargo nie uruchamiano.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (werdykty)

1. NAPRAW (naprawiono w 9e18f5fcbc). Zweryfikowane: na bc75adce64 gate KOD-EN daje 27 trafień, rc=1 (tryb push, base 7a578196ce) oraz 27 trafień, rc=1 (ścieżka zerowej bazy). Na 9e18f5fcbc: 0 trafień, rc=0 w obu trybach. Linie z zarzutu 1a-1c: w 9e18 nie ma już polskich liter w dodanych liniach (skan `git diff -U0` + regex polskich znaków: 0 trafień). Ostrzeżenia niebloku­jące (:101, :90) występowały na bc75; na 9e18 gate zgłasza 0 warning(s).
2. NAPRAW (korekta raportu Operatora, bez zmiany kodu). Liczby "0 trafień, 831 linii w 17 plikach, exit 0" nie odtworzono. Na 9e18f5fcbc:
   - ścieżka zerowej bazy (jak dispatch): `node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch rust-port-wip/claude-d5-kgal` → `new-code-en: 0 hit(s) ... 1134 in-scope added line(s) in 22 file(s) checked; own commits 19`, rc=0.
   - symulacja pusha: ta sama komenda z `--base 7a578196ce --push` → 0 hit(s), 303 linii w 15 plikach, rc=0.
   Operator ma podać te wyniki (z poleceniem) zamiast 831/17.
3. NAPRAW (drobne, uzupełnienie polecenia w raporcie). Zmierzone: tools/*.test.mjs uruchomione plik po pliku (`for f in $(find tools -type f -name '*.test.mjs' | sort); do node --test "$f"; done`): 27 plików, 902 pass, 0 fail, 0 skipped. Wynik 780/26 z oceny nie został odtworzony. Dla src-tauri/frontend-v2/tools po `npm ci` (w worktree): `node --test tools/*.test.mjs` → 215 testów, 210 pass, 0 fail, 5 skipped, rc=0. Operator ma podać polecenie powyżej.
4. DO DECYZJI CZŁOWIEKA. Potwierdzone faktycznie: code-language.yml:11-13 ma `branches-ignore: rust-port-wip/claude-*` także dla pusha, więc push na claude-* nie uruchamia gate KOD-EN (blokującego). Gate sprawdza pull_request (base..head) oraz ręczny workflow_dispatch. Linie claude-* scalone do civ3 nie są blokująco sprawdzane na pushu tego scalenia (scalenie generuje push na civ3, który jest sprawdzany na zakresie previous-tip..new-tip; linie wniesione przez merge nie są liczone). Nie jest to błąd zmiany względem celu; wymaga decyzji orkiestratora, czy akceptujemy tę lukę.

## Pomiary kryteriów końca (K1-K4) na 9e18f5fcbc

Tabela K1 (triggery, plik:linia; przed = linia `push:` w 7a578196ce, po = linia `branches-ignore:` w 9e18f5fcbc):

| Workflow | push przed | push po / branches-ignore | Zmiana |
|---|---|---|---|
| actionlint.yml | :14 | :16 | branches-ignore claude-* |
| bridge-contract.yml | :40 | :42 | branches-ignore claude-* |
| cargo-locked.yml | :17 | :19 | branches-ignore claude-* |
| code-language.yml | :10 | :12 | branches-ignore claude-*; + workflow_dispatch (:22); BASE_SHA z fallbackiem zerowej rewizji (:74) |
| dependency-audit.yml | :20 | :22 | branches-ignore claude-* |
| frontend-v2.yml | :44 | :46 | branches-ignore claude-* |
| msrv.yml | :18 | :20 | branches-ignore claude-* |
| rust-engine.yml | :12 | :14 | branches-ignore claude-* |
| rust-lint.yml | :16 | :18 | branches-ignore claude-* |
| rust-renderer.yml | :19 | :21 | branches-ignore claude-* |
| tauri-gpu3d.yml | :100 | :102 | branches-ignore claude-* |
| tauri-windows-check.yml | :44 | :46 | branches-ignore claude-* |
| tauri-windows.yml | :5 | brak (push tylko na autobot/real24-staging) | bez zmian |
| tools-testy.yml | :39 | :41-43 | branches-ignore claude-* (push bez filtra wcześniej) |

Kryteria K1 (pomiar):
- "push na claude-* nie uruchamia": pomiar statyczny — każdy z 13 plików z push ma `branches-ignore: "rust-port-wip/claude-*"` (grep). Mutacja guardu (usunięcie wpisu z rust-lint.yml) daje BLAD i rc=1; przywrócenie daje rc=0. Faktyczne zachowanie GitHub: niemierzalne lokalnie (patrz sekcja "Niemierzalne").
- "push na civ3-claude-20261220 uruchamia jak przedtem (te same paths)": diff 7a578196..9e18 dla `push:` — dodane wyłącznie linie branches-ignore (+ komentarz), paths bez zmian; guard `pushCovers` (test "pushCovers: excluding claude-* does not exclude civ3" i "repository passes the guard") — rc=0. Stan: spełnione (logika), realne uruchomienie na GitHub niemierzalne.
- "pull_request i schedule bez zmian": diff nie zmienia żadnej linii bloku pull_request; schedule: `grep -l '^  schedule:' .github/workflows/*.yml` → 0 plików. Spełnione.
- "main, parity-v2, autobot/* bez zmiany": branches-ignore obejmuje tylko claude-*; pozostałe gałęzie nadal wyzwalają jak przedtem (brak innych zmian w push). Spełnione (logika).

K2 (workflow_dispatch wszędzie, kroki działają ręcznie):
- `grep -c '^  workflow_dispatch:'` na wszystkich 14 plikach: każdy plik ma dokładnie 1 wpis (brak plików poza wynikiem). tauri-windows.yml ma dispatch już w bazie. Spełnione.
- event.before: jedyne użycie w code-language.yml:74, z fallbackiem `|| '0000…'`; ścieżka zerowa zmierzona (0 trafień, rc=0, patrz zarzut 2). Inne workflowy nie używają event.before. Spełnione.
- "nigdy fałszywa zieleń": zerowa baza nie wybiera pustego zakresu, tylko kandydatów (skrypt raportuje 1134 linii, 22 pliki, 19 commitów własnych). Spełnione (pomiar).

K3 (strażnik z mutacją):
- `node --test tools/ci-wyzwalacze.test.mjs` → 11/11 pass, rc=0 (w tym mutacje: workflow bez dispatch, push obejmujący claude-*, usunięcie wykluczenia).
- Realna mutacja w worktree: usunięcie `workflow_dispatch:` z actionlint.yml → `BLAD: actionlint.yml: no workflow_dispatch`, rc=1; usunięcie wykluczenia z rust-lint.yml → `BLAD: ... push covers branch rust-port-wip/claude-d5-przyklad`, rc=1; przywrócenie → `ci-wyzwalacze: OK`, rc=0. Spełnione.
- Uwaga: dodatkowy wpis w branches-ignore (claude-x) daje rc=0 — to poprawne (nie zwęża wykluczenia).

K4 (zielono):
- actionlint (v1.7.12, binarka z PATH) `actionlint -no-color` w worktree → rc=0.
- tools/**/*.test.mjs: 27 plików, każdy `node --test` osobno → 902 pass, 0 fail, 0 skipped, 0 plików z rc≠0. Spełnione.
- src-tauri/frontend-v2/tools/*.test.mjs po `npm ci` (rc=0, 60 pakietów) → 215 testów, 210 pass, 0 fail, 5 skipped, rc=0. Spełnione.
- ci-logi-guard: `node tools/ci-logi-guard.mjs` → `ci-logi-guard: ok (14 workflows, 34 jobs)`, rc=0. Spełnione.
- ci-wyzwalacze (guard): `node tools/ci-wyzwalacze.mjs` → `ci-wyzwalacze: OK`, rc=0. Spełnione.
- tools/i18n/check-new-code-en.test.mjs: 122 pass, 0 fail. Spełnione.

Niemierzalne lokalnie (z powodu):
- Faktyczne zachowanie GitHub Actions (czy push na claude-* nie startuje workflowów, czy push na civ3 startuje, czy workflow_dispatch działa w UI/API) — wymaga uruchomienia na GitHubie, FC nie pushuje ani nie odpala rerunów (granice dispatchu).
- Dotychczasowe gałęzie claude-* bez tej zmiany dalej uruchamiają CI (GitHub czyta workflow z wypychanej gałęzi) — to ograniczenie opisane w commicie bc75adce64, nie wada kodu.

## Uwagi poza zarzutami (bez poprawki kodu)
- Wzór `rust-port-wip/claude-*` nie obejmuje zagnieżdżonych nazw typu claude-x/y (GitHub: `*` nie przekracza `/`). Zgodne z guardem (test "globToRegExp"). Nie blokuje celu.
- Wariant NAPRAW dla zarzutu 2 i 3 wymaga ponownego raportu Operatora, stąd defenseNeeded=true; sam kod nie wymaga zmian.

## Wniosek
Kod na 9e18f5fcbc spełnia K1-K4 na poziomie pomiarów lokalnych; blokujący gate KOD-EN przechodzi (0 trafień, rc=0), actionlint, testy tools (902), testy frontend-v2 tools (210 pass) i guardy są zielone. Do zrobienia przez Operatora: korekta liczb i poleceń w raporcie (zarzuty 2, 3). Zarzut 4 do decyzji orkiestratora/właściciela. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/.
