> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 656adb827bf16e44d769b21d0a196d7cc7f303c4 (gałąź claude-wip/d5-straznik-luki). Merge-base z bazą 57157e176f7af333d45f2812c66a6dd808360f3a = baza. Zakres (git diff --name-only): tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, katalog runu R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230/ (00, 10, 11, 12). Workflow i gra/ nietknięte. Worktree FC (fc-K-POKRYCIA-LUKI-20261230-r1) usunięty; cargo nie uruchamiano.

## Zarzuty (numer = numer zarzutu)

1. NAPRAW. Job-level continue-on-error / if: false po bloku steps są wykrywane (splitJob, analyzeJob). Próbki: fmt, clippy i test z kluczem po steps → BYPASS job-level. Mutacja realnego rust-lint.yml: continue-on-error po steps w view-model → linie 90 (fmt) i 94 (clippy); w view-model-tests → linia 151 (test). Test: 145/145.
2. NAPRAW. `|| cat log.txt`, `|| /bin/true`, `|| (exit 0)` → BYPASS dla fmt. Mutacja realnego workflow (`|| cat log.txt` na linii 90) → BYPASS 90. Nie obejmuje `||` przed cargo (ustalenie 3).
3. NAPRAW. `! cargo fmt ...` → BYPASS (negated). Nie obejmuje `! ( cargo ... )` (ustalenie 4).
4. NAPRAW. `if: 0`, `if: ''`, `if: ${{ 0 }}`, `if: null` na kroku → BYPASS. Wyrażenia zawsze fałszywe (np. `if: 1 == 2`) nie są wykrywane (ustalenie 5, nit).
5. NAPRAW (część pipefail). `shell: bash -e {0}` z potokiem `| tee` → BYPASS; mutacja realnego workflow (view-model-tests, linia 151) → BYPASS. Część procesowa („raport P1 nieobecny w commicie"): ODDAL. 10-operator-r1.md jest w zakresie 57157e1..656adb8 (potwierdzone nazwą w git diff --name-only); jego treść nie była oceniana (katalog raportów poza zakresem FC). Shell bez errexit (ustalenie 1) to osobna luka, której zarzut nie obejmuje.

## Ustalenia do naprawy (Obrona R2, ten sam ID)

1. [ważne] Shell bez errexit przepuszcza cargo nie będące ostatnim poleceniem. Próbka: krok `shell: bash {0}` z `cargo fmt --all -- --check` i następną linią `echo done` → fmt policzony jako pokrycie (covered). Mutacja realnego rust-lint.yml, linia 151 (view-model-tests) z `shell: bash {0}` + `echo done` → BYPASS total 0. Sprawdzone w bash: `bash --noprofile --norc` na pliku `false; echo done` daje exit 0. Miejsce: tools/rust-lint-coverage.mjs:199-202 (stepShell / pipefailOn), :216-222 (reason). Poprawka: ustalać errexit osobno od pipefail (domyślny bash bez shell: `bash -e {0}`; `bash` (plain) `-eo pipefail`; `sh` `sh -e {0}`; szablon bez `-e` nie ma errexit). Bez errexit każde cargo, po którym w kroku jest kolejne polecenie, jest BYPASS. Dodać próbki dla fmt, clippy i test oraz mutację linii 151.

2. [ważne] Polecenie w tle przepuszczane jako pokrycie testów. `cargo test --locked --all-targets --no-fail-fast &` → tested (pokrycie), BYPASS 0. Mutacja realnego workflow linia 151 → NONE, tested: rust-port/view-model. Miejsce: tools/rust-lint-coverage.mjs:49 (CARGO_TEST), :209 (kinds), :216-222 (reason). Poprawka: pojedyncze `&` bezpośrednio za poleceniem cargo (nie `&&`, nie `2>&1`, nie `>&`, nie `&>`) = BYPASS dla każdego rodzaju. Próbki: `2>&1` i `&> log` muszą przejść bez alarmu (sprawdzono: przechodzą obecnie).

3. [ważne] Polecenie cargo, które nie zawsze się uruchamia. `run: true || cargo test --locked` → test policzony jako pokrycie (OR_FALLBACK sprawdza tylko tekst za cargo, :216). `if cargo fmt --all -- --check; then echo ok; fi` razem z clippy → fmt policzony jako pokrycie (sprawdzono). Miejsce: tools/rust-lint-coverage.mjs:216-222. Poprawka: BYPASS dla cargo poprzedzonego `||` lub `&&` w tej samej linii logicznej, oraz dla cargo w warunku `if`, `elif`, `while`, `until`. Dodać próbki dla fmt, clippy i test.

4. [drobne] Negacja w nawiasie nie jest wykryta. `run: ! ( cargo test --locked )` → test policzony jako pokrycie, BYPASS 0 (sprawdzono). Miejsce: tools/rust-lint-coverage.mjs:68 (NEGATED_CARGO = /!\s*cargo\b/). Poprawka: `!` przed `cargo` lub przed `(` grupy zawierającej cargo; próbka.

5. [nit, nie blokuje integracji] `if: 1 == 2` (wyrażenie zawsze fałszywe) nie jest wykryte, bo isNonBlockingKey (:134) zna tylko literały. Do odnotowania jako granica parsera w spisie P1 albo jako jawna granica w teście; nie wymaga poprawki w tej rundzie.

## Kryteria końca K1 (dispatch R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230, Runda 1/5; brak dopisków rund)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| P1 spis sposobów i które strażnik przepuszcza, zmierzone próbkami | Próbki FC na 656adb8 (node, rust-lint-coverage.mjs): przepuszczane jako pokrycie: shell bez errexit (`shell: bash {0}` + kolejna linia), `cargo test ... &`, `true \|\| cargo test`, `if cargo fmt ...; then ... fi`, `! ( cargo test )`. Wykryte: after-steps continue-on-error / if: false, `\|\| cat log.txt`, `\|\| /bin/true`, `\|\| (exit 0)`, `! cargo`, if: 0 / '' / ${{ 0 }} / null, `shell: bash -e {0}` z potokiem. | Niespełnione: część form z listy („i inne”) przepuszczana |
| P2 strażnik odrzuca formy dla fmt, Clippy i testów z komunikatem (plik, krok, powód); brak fałszywych alarmów | `node tools/rust-lint-coverage.mjs --root .` → exit 0; 7× OK, 1× WYJATEK (spike), `bypass total: 0`. Komunikat BYPASS zawiera plik, linię, zadanie, krok i powód (formatBypass). Odrzucenie form z ustaleń 1–4 nie działa. | Niespełnione (ustalenia 1–4); brak fałszywych alarmów spełniony |
| P3 test z próbką na każdą formę z P1; mutacja realnego workflow czerwieni | `node --test tools/rust-lint-coverage.test.mjs` → 145/145 pass. Mutacje rust-lint.yml: A (continue-on-error po steps, view-model) → BYPASS 90, 94; B (view-model-tests po steps) → 151; C (`\|\| cat log.txt`, 90) → 90; D (`2>&1 \| tee`, 151) → 151. Mutacje E (`shell: bash {0}` + echo, 151) i F (`&`, 151) → brak BYPASS. | Niespełnione (E, F i formy z ustaleń 1–4 bez próbek) |
| P4a `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 594 pass, 0 fail, exit 0 | Spełnione |
| P4b strażniki workflow | Uruchomione w zestawie tools/*.test.mjs (w tym check-web-pins-ci, msrv-spojnosc, cargo-locked-check) w 594 testach | Spełnione |
| P4c actionlint | `actionlint .github/workflows/*.yml` → exit 0 | Spełnione |
| P4d KOD-EN z --base | `node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a` → 0 hit, 436 linii w 2 plikach, exit 0 | Spełnione |
| P4e git diff --check | `git diff --check 57157e1 656adb8` → exit 0 | Spełnione |
| Allowlista i granice | `git diff --name-only 57157e1 656adb8` → tylko tools/rust-lint-coverage.mjs, jego test i katalog runu; brak zmian w workflow i gra/ | Spełnione |
| Treść 10-operator-r1.md (spis P1) i 11-pomiar-po-obrona.txt | Nie mierzone: powód — zakaz czytania katalogu raportów przez FC. Obecność plików w zakresie potwierdzona nazwami. | Nie mierzone (poza zakresem FC) |

## TESTY

- node --test tools/rust-lint-coverage.test.mjs: 145/145 pass.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 594/594 pass, exit 0.
- node tools/rust-lint-coverage.mjs --root (repo): exit 0, bypass total 0.
- Próbki FC i mutacje realnego rust-lint.yml: opisane w zarzutach i tabeli. Probe'y w scratchpadzie, usunięte.
- actionlint: exit 0. KOD-EN --base 57157e1: exit 0. git diff --check: exit 0.

## BLOKADY

- Ustalenia 1–4 (shell bez errexit, `&`, polecenie cargo nie uruchamiane, negacja w nawiasie): realne luki wobec GOAL (krok, którego porażka nie czerwieni CI, liczy się jako pokrycie). Blokują PASS.
- Treść spisu P1 operatora niezmierzona (katalog raportów poza zakresem FC).

## RUNDY

1/5. Ostatni werdykt: FAIL (FC r1). Decyzja właściciela: nie wymagana.

## NASTĘPNY KROK

Obrona R2 (Operator) z tym samym ID i gałęzią: poprawki z ustaleń 1–4 w tools/rust-lint-coverage.mjs i tools/rust-lint-coverage.test.mjs, próbki i mutacje E/F/G dla fmt, clippy i test. Potem Evaluator i Final Control r2. Ustalenie 5 do odnotowania, bez blokady.

DEPLOY/PUSH: NIE WYKONANO
