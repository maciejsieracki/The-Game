STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów (tools/rust-lint-coverage.mjs).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 7236c8890ad3f5911fb922f93193d55088dd43cc (claude-wip/d5-straznik-luki), baza 57157e176f7af333d45f2812c66a6dd808360f3a (merge-base = baza). Zakres diff baza..HEAD: 6 plików, +921 / -39, wszystkie w allowliście: tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md, 11-pomiar-po-obrona.txt, 12-obrona-r1.md). gra/ i .github/: 0 linii diff.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad. Uwagi bez wpływu na integrację: N1–N4.
RUNDY: 2/5 (ostatni werdykt tej rundy: PASS-WITH-NOTES; brak decyzji wymaganej od człowieka).
NASTĘPNY KROK: integracja przez orkiestratora po tym werdykcie. Final Control nie integruje, nie pushuje, nie tworzy PR.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów (punkt po punkcie, na faktycznym stanie)

Metoda: świeży worktree --detach na 7236c88 (usunięty po pracy). Próbki wstrzykiwane w tekst workflow w pamięci (bypassFindings) oraz w prawdziwy .github/workflows/rust-lint.yml (kopia w pamięci, repo nietknięte). Stan PRZED = poprzedni commit 10fec2b72b (strażnik sprzed obrony R2), stan PO = 7236c88.

1. NAPRAW (zarzut trafny, poprawka zrobiona i zweryfikowana)
   - Teza obrony PRZED bypass 0 / PO bypass 1 dla `cargo test --locked && echo ok` + `echo done` (ubuntu, bez shell): potwierdzona (PRZED 0, PO 1, reason „chained with && after the command and a later command follows”).
   - Kontrola: `cargo test && echo ok` jako ostatnie polecenie: PO bypass 0 (potwierdzone).
   - Kontrola `cargo test --locked && echo ok; echo done` (jednolinijkowy): PO bypass 1, PRZED 0.
   - Prawdziwy workflow: dodanie `&& echo ok` + `echo done` po kroku view-model-tests (rust-lint.yml:151) daje bypass 1 (linia 152), bez `echo done` daje 0.
   - Testy: BYPASS_FORMS w tools/rust-lint-coverage.test.mjs zawiera „run followed by && echo ok, then a later command” (fmt, clippy, test: po 1 trafieniu każdy, potwierdzone); test „&& after cargo” obecny.

2. NAPRAW (zarzut trafny, poprawka zrobiona i zweryfikowana)
   - `runs-on: ${{ matrix.os }}` + `cargo test --locked` + `echo done`, bez shell: PRZED bypass 0, PO bypass 1 (reason „no errexit in this shell and a later command follows”). Potwierdzone.
   - Kontrola jawny `shell: bash -e {0}`: PO bypass 0 (potwierdzone).
   - Kontrola `runs-on: ubuntu-latest` + `echo done`: PO bypass 0 (potwierdzone, brak nadmiernego zaostrzenia dla Linuksa).
   - Mutacja prawdziwego workflow: job view-model-tests z `runs-on: ${{ matrix.os }}` i `echo done` → bypass 1; bez `echo done` → bypass 0 (potwierdzone). Testy na tę ścieżkę obecne (test „no errexit: cargo test before echo done on a runs-on matrix expression does not cover”, mutacja view-model).
   - Nagłówek pozycji 11 i 12 (linie 225–229) zgodny z kodem.

3. NAPRAW (nit, poprawka zrobiona i zweryfikowana)
   - `cargo test --locked -- --skip "a|b"`: PRZED bypass 1 (fałszywy alarm), PO bypass 0 (potwierdzone).
   - Prawdziwy potok `cargo test ... 2>&1 | tee out.log` nadal bypass 1 (PO, potwierdzone; w prawdziwym workflow również 1).
   - Testy: BYPASS_FORMS „pipe character inside double quotes / single quotes is not a pipe” obecne.

4. ODDAL (informacja, bez zmiany kodu)
   - Limit `if:` poza literalnymi formami jest udokumentowany w nagłówku analyzeJob (linie 231–232: „Known limits of this text-based check … if: expressions other than the literal forms above (e.g. if: 1 == 2)”). Zgodnie z dispatchem bez testu. Nie wymaga zmiany w tym temacie.

## Tabela K1 (kryteria końca z dispatchu i dopisków rund; pomiar na 7236c88)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| P1: spis sposobów (continue-on-error na kroku i jobie, `\|\| true`, `; true`, `set +e`, potok bez pipefail, if: false i inne) z przykładem | Nagłówek analyzeJob, pozycje 1–12 (linie ok. 200–231, zawierają wszystkie wymienione formy) | spełnione |
| P1: które sposoby strażnik przepuszcza dziś, zmierzone próbkami | Próbki na 10fec2b72b (PRZED): `cargo test && echo ok`+echo done → 0 (przepuszczone); `cargo test; echo done` w shellu bez errexit → przepuszczone; runs-on matrix → 0 (przepuszczone); pozostałe formy z listy → odrzucone (1) | spełnione |
| P2: odrzucenie dla fmt, clippy i testów z komunikatem (plik, krok, powód) | `bypassFindings` na `cargo fmt/clippy/test … \|\| true`: kind fmt, clippy i test @linia 9 z powodem; format wyjścia `BYPASS file:line job= step= kind - reason` (formatBypass) | spełnione |
| P2: bez fałszywych alarmów na obecnych workflow | `node tools/rust-lint-coverage.mjs --root .` → `bypass total: 0`, exit 0 (fmt: pokryte=7 wyjątki=1 brak=0; tests: covered=6 exceptions=1 missing=0) | spełnione |
| P2: uzasadnione wyjątki tylko jawne | EXCEPTIONS i TEST_EXCEPTIONS: po jednym wpisie (rust-port/spike-gpu-embed) z powodem; stale=0 | spełnione |
| P3: test z próbką na każdy sposób z P1 | `node --test tools/rust-lint-coverage.test.mjs`: 229/229 pass; BYPASS_FORMS (linie 431–523) z próbką na każdą formę, w tym cudzysłowy (520–521) i && (477) | spełnione |
| P3: mutacja prawdziwego workflow czerwieni | Mutacje w pamięci na rust-lint.yml: `&& echo ok`+echo done → 1; pipe bez pipefail → 1; runs-on matrix+echo done → 1; kontrole (cargo ostatnie, `--skip "a\|b"`, runs-on ubuntu, shell bash -e {0}) → 0 | spełnione |
| P4: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | `# tests 678 / pass 678 / fail 0` | spełnione |
| P4: strażniki workflow | Exit 0: `tools/msrv-spojnosc.mjs` (8 crates, 12 workflow, 20 pinów), `tools/cargo-lock-wersje.mjs` (rozjazdów 0), `tools/cargo-locked-check.mjs` (naruszeń 0), `tools/rust-testy-po-lint.mjs` (violations 0), `tools/check-web-compare-high.mjs` (OK), `tools/rust-lint-coverage.mjs` (exit 0) | spełnione (dla guardów uruchamialnych standalone) |
| P4: actionlint | `actionlint -no-color` (wersja 1.7.12), exit 0 | spełnione |
| P4: KOD-EN z `--base 57157e176f7af333d45f2812c66a6dd808360f3a` | `node tools/i18n/check-new-code-en.mjs --base 57157e…` → `new-code-en: 0 hit(s); 0 warning(s)`, exit 0 | spełnione |
| P4: `git diff --check` zielone | `git diff --check 57157e…...HEAD`, exit 0, brak wyjścia | spełnione |
| Allowlista: zmiany tylko w dozwolonych plikach | `git diff --stat 57157e…..HEAD`: tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, katalog runu | spełnione |
| Workflow bez zmian, gra/ nietknięte | `git diff 57157e…..HEAD -- gra .github` → 0 linii | spełnione |
| Komentarze po angielsku | KOD-EN (powyżej): 0 trafień | spełnione |
| Cargo niepotrzebne, brak prywatnego targetu do usunięcia | Cargo nie uruchamiany w FC; `.target` w worktree nieobecny | spełnione |
| Bez push / merge / PR | `git branch -r --contains 7236c88` → pusto (commit nie jest na zdalnym) | spełnione |
| FC nie zmienia kodu i nie commituje | Worktree FC: HEAD 7236c88, `git status` czysty przed usunięciem | spełnione |

Kryteria niemierzalne (wymienione osobno z powodem):
- Zielony przebieg CI na gałęzi wip (dispatch P2): gałąź nie istnieje na zdalnym (`git branch -r --contains` pusty), a dispatch zabrania rerunów CI. Nie mierzone.
- tools/check-web-pins-ci.mjs i src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs: wymagają argumentów z przebiegu CI (`--job/--log`, `--dynamic <probe-log>`); standalone nie dają pomiaru. Oba pliki poza diffem; testy `node --test` dla tools/*.test.mjs przechodzą (część wliczona w 678/678).

## Uwagi (N1–N4), bez wpływu na integrację w tym temacie

N1 (pre-existing, poza zarzutami). `exit 0` przed poleceniem cargo w tym samym kroku: cargo nie uruchamia się, krok jest zielony, a strażnik liczy pokrycie (bypass 0, potwierdzone). Obecna logika tego nie obejmuje (ani w 57157e, ani w 10fec2b). Nie blokuje. Proponowany osobny temat: traktować polecenie po `exit`/`return` w kroku jako nieosiągalne i nie liczyć go jako pokrycie.

N2 (konserwatywne). AND_AFTER, BEFORE_CHAIN i OR_FALLBACK nie wyłączają cudzysłowów (tylko PIPE i tylko w tym zakresie). `cargo test -- --skip "a && b"` z późniejszym poleceniem da fałszywy alarm. Świadomie zostawione przez obronę; bez wpływu na obecne workflow (bypass 0).

N3 (konserwatywne). `runs-on` z wyrażeniem `${{ … }}` traktowany jak Windows także dla jobów tylko-Linuksowych: krok bez shell z późniejszym poleceniem po cargo jest alarmem. Na obecnych workflow nie występuje (bypass 0).

N4 (proces, dla orkiestratora). W katalogu runu w worktree tematu są nieśledzone pliki 14-operator-r2.md i 16-obrona-r2.md (git status). Nie są w commicie 7236c88. Final Control nie czytał katalogu raportów, zgodnie z dispatchem. Decyzja, czy i jak je zacommitować, należy do orkiestratora.

## Orzeczenie

Wszystkie cztery tezy zarzutów są prawdziwe na stanie 7236c88 i zostały naprawione lub zamknięte zgodnie z obroną. Testy, strażniki, actionlint i KOD-EN są zielone. Nie ma realnej wady ani fałszywej tezy obrony. Werdykt: PASS-WITH-NOTES, defenseNeeded=false.
