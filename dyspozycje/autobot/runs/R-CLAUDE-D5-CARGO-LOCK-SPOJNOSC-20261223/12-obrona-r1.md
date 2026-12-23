# 12-obrona-r1 — R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223
GOAL: Każda komenda cargo w CI, która rozwiązuje zależności, używa zapisanego Cargo.lock (`--locked`); nieaktualny Cargo.lock daje czerwone CI.
RUNDA: 1/5 (obrona po Evaluatorze, ta sama runda)

## ZMIANY/COMMIT

- Nowy commit: `38b00ff3f` na gałęzi `claude-wip/d5-cargo-lock` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-cargo-lock`), rodzic `da194181c` (commit Operatora).
- Dołączone pliki (`git add` konkretnych ścieżek): `tools/cargo-locked-check.mjs` (46 zmienionych linii), `tools/cargo-locked-check.test.mjs` (33 linie wstawione). Razem `git diff --cached --stat`: 2 pliki, 70 wstawień, 9 usunięć.
- Poza commitem (pliki untracked w `runs/`, zgodnie z konwencją runu): `10-operator-r1.md` (poprawki zarzutów 2 i 3), `lockdiff-before.txt` (nowa kopia pełnej listy, zarzut 3), ten raport.
- Workflow, `Cargo.lock` i `gra/` nietknięte. Żadnych zmian w `.github/workflows` w tej rundzie, więc actionlint nie był wymagany.
- Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`. Stan PO: `git status` pokazuje tylko untracked pliki runu.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — poprawka w `tools/cargo-locked-check.mjs`: globalne opcje cargo przed podkomendą są pomijane (`CARGO_VALUE_FLAGS` = `-C`, `-Z`, `--color`, `--config`, `--explain`; `CARGO_INFO_FLAGS` = `--version`, `-V`, `--help`, `-h` zwracają null), basename ścieżki (`path.basename(toks[0]) !== 'cargo'`), wrappery `timeout`/`time`/`nice` zdejmowane przez `unwrap()` (z obsługą flag `-s`, `-k`, `-n` i czasu). Dowód przed poprawką (`da194181c`): `checkSegment('cargo -v build') => null`, `'cargo --quiet test' => null`, `'timeout 600 cargo test' => null`, `'/usr/bin/cargo build' => null`. Dowód po poprawce (`38b00ff3f`): te same wejścia dają `brak --locked`. Nowe testy w `tools/cargo-locked-check.test.mjs`: 13 (`cargo -v build`, `--quiet`, `--color always`, `-C dir`, poprawne `+stable -v test --locked`, `-v build --locked`, `--version`, `-v fmt`), 14 (`/usr/bin/cargo`, `timeout 600`, `time`, `nice -n 10`, `timeout -s KILL 600 ... --locked` jako poprawne, `timeout 600 node` jako niecargo), 15 (`cargo -v tauri build` czerwone, `-- --locked` zielone), 16 (workflow z trzema wariantami: linie 7, 8, 9). Wynik: `node --test tools/cargo-locked-check.test.mjs` → `# tests 18 / # pass 18 / # fail 0`, exit 0. Mutacja pre-fix: moduł z `da194181c` + nowe testy → `# pass 14 / # fail 4` (not ok 13, 14, 15, 16). Mutacja M2 (`toks = unwrap(toks);` wyłączone, kopia w `scratchpad/mut-r1-m2`) → `not ok 14`, `not ok 16`, `# fail 2`, exit 1. Kontrola: moduł i testy sprzed poprawki → 14/14.
2. PRZYJMUJĘ — opis poprawiony w `10-operator-r1.md`, sekcja BLOKADY. Sprawdzone: `git show d8fa59015:dyspozycje/autobot/runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/00-dispatch.md | grep -i 'co-authored|trailer|Claude-Session'` → brak trafień (exit 1). Opis teraz mówi, że wymóg trailera pochodzi z zlecenia orkiestratora rundy 1, a nie z pliku dispatchu. Kod commita `da194181c` nie był zmieniany. Kwestia trailera jest oznaczona dla Final Control (patrz niżej, DO DECYZJI).
3. PRZYJMUJĘ — pełna lista jest w repo runu: `dyspozycje/autobot/runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/lockdiff-before.txt` (skopiowane z `/tmp/claude-0/s/978716030049/scratchpad/lockdiff-before.txt`; 94 linie = nagłówek + licznik + 92 wiersze `crate {wersja: [lockfile...]}`; `grep -c '^[a-zA-Z0-9_-]* {'` → 92). W K5 w `10-operator-r1.md` odwołanie do listy wskazuje ścieżkę w runie. Przykłady w K5 zostały, są opisane jako przykłady, a bezpośrednie różnice dla `src-tauri` są podane kompletnie.

## DO DECYZJI CZŁOWIEKA / FINAL CONTROL

- Trailer commitów: zlecenie rundy wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja sesji ustawiona w systemie wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit `38b00ff3f` i `da194181c` używają wariantu Haiku 5.5 (linia `Claude-Session:` identyczna). Jeśli Final Control wymaga wartości ze zlecenia, zmiana to `--amend` obu commitów. Nie zmieniałem tego bez decyzji.

## TESTY

- `node --test tools/cargo-locked-check.test.mjs` (po poprawce): tests 18, pass 18, fail 0, exit 0.
- `node tools/cargo-locked-check.mjs` (repo, po poprawce): `cargo-locked-check: workflow=5 komend-cargo=26 Cargo.lock=7 naruszeń=0`, exit 0.
- Mutacja pre-fix (moduł `da194181c` + nowe testy): 4 czerwone (13, 14, 15, 16), exit 1.
- Mutacja M2 (`unwrap` wyłączone): 2 czerwone (14, 16), exit 1.
- `git diff --check` (HEAD~1..HEAD) i przed commitem: exit 0.
- Nie uruchomiono cargo build/test ani natywnej aplikacji Tauri. `.target` nie powstał (`ls -d .target` → brak), więc nic nie usunięto. Testy generują lockfile tylko w katalogach tymczasowych.

## BLOKADY

- Brak blokad technicznych.
- Ryzyko resztkowe strażnika (nie zgłoszone przez Evaluatora, poza zakresem tej poprawki, nie naprawiane): `checkSegment('(cargo build)') => null` (nawias podpowłoki zostaje w tokenie `build)`) oraz `checkSegment('${CARGO} build') => null` (nazwa binarki ze zmiennej). Obecne workflow tych form nie zawierają, więc stan repo jest czysty. Strażnik skanuje tylko `.github/workflows/*.yml|yaml`, nie skrypty `.sh`, co było już opisane w `10-operator-r1.md`.
- Składnia `cargo tauri build -- --locked` potwierdzona w źródle tauri-cli 2.11.5 (`src/build.rs`, `desktop.rs`), nie uruchomieniowo. Potwierdzi ją pierwszy przebieg CI.

## RUNDY

1/5. Werdykt obrony: PASS-WITH-NOTES. Trzy zarzuty przyjęte i naprawione, bez limitu.

## NASTĘPNY KROK

Final Control (ta sama runda 1, to samo ID i gałąź `claude-wip/d5-cargo-lock`, commit `38b00ff3f`): sprawdzić poprawkę strażnika, decyzję o trailerze i poprawione opisy w `10-operator-r1.md`. Potem integracja orkiestratora. Opcjonalnie osobny temat na `(cargo ...)` i `${CARGO}` w strażniku. Bez push, merge i PR na tym etapie.

## DEPLOY/PUSH

NIE WYKONANO.
