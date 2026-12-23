# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Operator · runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: commit na gałęzi `claude-wip/d5-parity-ci` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-parity-ci`, parent `e56d10cba`). Allowlista tej rundy: `.github/workflows/frontend-v2.yml` (krok „Testy frontend-v2”: dodany `shell: bash`, poprawiony komentarz w linii 82) oraz nowy plik `runs/.../22-operator-r4.md`. Kod testów, `package.json`, `tools/`, `locales/`, `gra/`, Rust: bez zmian. SHA: pole `commit` wyniku. Nieśledzone `11-`, `13-`, `15-`, `19-`, `21-` nie wchodzą do commita.

## Poprawka wg ustalenia 1 Final Control r3 (`frontend-v2.yml:79–89`)

Diagnoza FC potwierdzona: krok „Testy frontend-v2” nie miał `shell:`, więc domyślna powłoka to `bash -e {0}` bez pipefail. Obrona r3 twierdziła, że `pipefail` działa domyślnie — teza była fałszywa.

Zmiany w pliku:
- dodano `shell: bash` (linia 80), wzór jak krok pinów (linia 66); `shell: bash` daje `bash --noprofile --norc -eo pipefail {0}`;
- komentarz linia 82 poprawiony: `# shell: bash = bash --noprofile --norc -eo pipefail {0}: blad find (brak src/ lub tools/) przerywa krok; pusty wynik tez.`

Diff: 2 linie dodane, 1 zmieniona (`git diff --check` rc=0).

## Reprodukcja w obu powłokach (ten sam skrypt, wyciągnięty z kroku pliku yml)

Katalog bez `src/`, `tools/` z dwoma plikami `*.test.mjs`:

| Powłoka | Wynik | rc |
|---|---|---|
| `bash --noprofile --norc -e` (zachowanie kroku bez `shell:`, PRZED poprawką) | `find: 'src': No such file or directory`, `Testy: 2 plikow`, testy zielone | 0 (cicha niepełna lista) |
| `bash --noprofile --norc -eo pipefail` (`shell: bash`, PO poprawce) | `find: 'src': No such file or directory` i przerwanie kroku | 1 |

Katalog z `src/` obecnym (szczęśliwa ścieżka, `shell: bash`): `Testy: 3 plikow`, `# pass 3`, `# fail 0`, rc=0. Przed poprawką ta sama ścieżka też dawała rc=0 — zmiana dotyczy wyłącznie błędu find.

## Bramki tej rundy (worktree, `e56d10cba` + poprawka)

- Krok testów w układzie CI (wyciągnięty z yml, `bash --noprofile --norc -eo pipefail`, working-directory `src-tauri/frontend-v2`): rc=0, `Testy: 38 plikow`, `# tests 280`, `# pass 280`, `# fail 0`, `# skipped 0`. Wynik zgodny z K2 (bez utraty testów, lista z ustalenia 1 r2/r3).
- `npm run check`: rc=0 (uruchomione dwukrotnie; piny 86d510c, 9b019a7d, dde5e903, edb8fb56 obecne w repo worktree, więc ten przebieg nie dowodzi działania na płytkim klonie — dowód płytkiego klonu z FC r3 nie jest zmieniany, bo krok `check` i pinów nie zmieniono).
- `npm run typecheck`: rc=0 (`tsc --noEmit`).
- `/usr/local/bin/actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `node tools/cargo-locked-check.mjs`: rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`.
- `git diff --check`: rc=0.
- Cargo: nie uruchamiano (brak zmian w Rust, `CARGO_TARGET_DIR` nie utworzono, nic do usunięcia).
- Natywnej aplikacji Tauri nie uruchamiano.

## Wpływ na kryteria końca

- K1–K4: bez zmian względem r3 (FC r3: spełnione; poprawka dotyczy tylko powłoki kroku testów).
- K5: czas bez zmiany szacunku (`shell: bash` nie dodaje kroków ani pobrań); szacunek ok. 6–7 min, poniżej 15 min; szacunek, nie pomiar na runnerze.
- K6: NIE WYKONANO (push i rerun CI poza zakresem agentów, po stronie działu).

## Uwagi (bez wpływu na werdykt)

- Atrybucja commita: w zleceniu podano trailer `Co-Authored-By: Claude <noreply@anthropic.com>`, a obowiązująca reguła sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Zastosowano regułę sesji, jak w rundach 1–3. Decyzja orkiestratora, jeśli ma być inaczej.
- Poza zakresem tej rundy (bez zmian, z raportów r2/r3): nit `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs:517` (komunikat sugeruje pełny klon, sprzeczny z komentarzem yml:61–62); automatyzacja pinów; warunek na przyszłość dla `verify-repin-render3-scope.mjs` (filtr `paths` musiałby dostać `rust-port/renderer/**`). To osobne tematy lub decyzje właściciela.

## BLOKADY

Brak blokad technicznych. K6 wymaga pushu i rerunu CI przez dział.

RUNDY: 4/5. Po tej rundzie pozostaje runda 5/5 (ostatnia). Jeśli Final Control r4 wyda FAIL, runda 5/5 jest ostatnia; po niej LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Evaluator r4, potem Final Control r4 sprawdza wyłącznie zmieniony krok (linie 79–89), komentarz linia 82 i reprodukcję w obu powłokach. Integracja orkiestratora dopiero po PASS.
DEPLOY/PUSH: NIE WYKONANO
- Korekta numeracji (obrona r4, zarzut 1 Evaluatora r4): komentarz `shell: bash = bash --noprofile --norc -eo pipefail {0}` jest w linii 82 `.github/workflows/frontend-v2.yml` (linia 81 to `run: |`). Powyżej poprawiono odwołania 81 → 82. Treść commita c987a895 nadal podaje „linia 81” i nie jest przepisywana (bez zmiany historii); korekta jest w tym raporcie i w commicie obrony r4. Kod bez zmian.
