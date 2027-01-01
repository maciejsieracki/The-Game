# 13 Final Control, runda 1 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Przy czerwonym jobie zapisywać log testów jako artefakt (K1 lista jobów z testami; K2 wyjście do pliku z tee i pipefail, zachowany kod wyjścia, upload-artifact tylko przy failure(), akcja przypięta SHA; K3 test/strażnik reguły, actionlint, tools/*.test.mjs, git diff --check, rust-testy-po-lint zielony).

Zakres badania: stan 1c798e40b32872a2018883b7de2dcdb40cf02f6b (gałąź claude-wip/d5-logi), świeży worktree detached. Baza 0f451c4675 jest przodkiem HEAD. Diff 0f451c4675..HEAD: 16 plików, +628/-48, wszystkie w allowliście (.github/workflows/**, .github/scripts/**, tools/**, katalog runu). Brak zmian w gra/. Katalogu raportów poza tym plikiem nie czytano. Worktree FC usunięto po badaniu. Raport zapisano w worktree tematu (katalog runu jest tam śledzony), bez commitu.

ZMIANY/COMMIT: brak zmian w kodzie przez FC; nowy plik raportu (untracked) w worktree tematu; SHA stanu: 1c798e40b3.

## Ustalenia per zarzut

1. NAPRAW (zrealizowane, zweryfikowane). rust-engine.yml:252-253, 259-260, 268-269, 286-287 maja `shell: bash` przed `bash ../../.github/scripts/run-logged.sh`. Reguła 4 w tools/ci-logi-guard.mjs:105-115. Test w tools/ci-logi.test.mjs (3 testy, 12/12 pass). Mutacja: po usunięciu 4 linii `shell: bash` strażnik zgłasza 4 naruszenia (rust-engine.yml:250, 256, 264, 281) i kończy się kodem 1. Drobna korekta odpowiedzi: reguła 4 to linie 105-115, nie 103-113.

2. NAPRAW (zrealizowane, zweryfikowane). run-logged.sh:13 `set -uo pipefail`, status z PIPESTATUS[0] (:37). Pomiar: `run-logged.sh t1 bash -c 'exit 4'` daje rc=4; `run-logged.sh t2 true` daje rc=0; shellcheck .github/scripts/run-logged.sh rc=0.

3. NAPRAW (nie DO DECYZJI CZŁOWIEKA). Wyjątki w EXEMPT_FILES (ci-logi-guard.mjs:32-36) wyłączają całe pliki. Dyspozycja K1 obejmuje „listę jobów z testami” bez wyłączeń, a K2 wymaga uploadu przy failure() dla ich wyjścia. Decyzja zakresowa nie wynika z dispatchu. Pomiar: strażnik z pustą mapą EXEMPT_FILES zgłasza 4 linie: rust-renderer.yml:160 (job linux, cargo test bez run-logged, bez uploadu), tauri-gpu3d.yml:213 (job gpu3d, ma własny upload failure() na :282-287, więc to luka tylko strażnika), tools-testy.yml:99 i :167 (job tools-testy, bez uploadu; wyjście wypisywane przez cat dopiero przy błędzie). Odpowiedź 3 potwierdza fakty numerami linii, ale błędnie klasyfikuje lukę względem K2.

4. ODRZUCAM ODPOWIEDŹ (NAPRAW). Job `ignorowane` w tauri-gpu3d.yml (linie ok. 307-357, matrix) uruchamia `node "$GITHUB_WORKSPACE/tools/ignorowane-testy.mjs" --uruchom --grupa "$GRUPA"` (:357), czyli testy #[ignore] przez cargo. Nie jest owinięty, nie ma logu ani uploadu, więc narusza K2. Dispatch K1 nie zawiera wyjątku dla joba ręcznego. Odwołanie do „blokady 2 Operatora” nie zmienia kryteriów. Ponadto strażnik tego joba nie widzi: regex TEST_COMMAND nie łapie `node "$GITHUB_WORKSPACE/...ignorowane-testy.mjs" --uruchom`. Fałszywa teza w odpowiedzi 4: „tauri-gpu3d.yml nie zmieniono”. Plik ma +10 linii (krok „Test log (only on failure)”, tauri-gpu3d.yml:280-287, upload SHA b7c566a7…, path ${{ runner.temp }}/gpu3d-tests.log). Zarzut 4 jako nit jest prawdziwy, ale jego zakres jest szerszy niż opisano.

## K1 — lista jobów z testami (pomiar: enumeracja linii testowych w 14 plikach .github/workflows)

| job (plik :: job) | linie testowe | owinięte run-logged | upload test-logs |
|---|---|---|---|
| actionlint.yml :: actionlint | apt-install.test.sh | tak | tak (failure) |
| bridge-contract.yml :: bridge-contract | node tests/bridge_contract.cjs | tak | tak (failure) |
| cargo-locked.yml :: guard | node --test cargo-locked-check | tak | tak (failure) |
| code-language.yml :: new-code-en | 2x node --test | tak | tak (failure) |
| frontend-v2.yml :: frontend-v2 | 26 linii, 24 owinięte (2 to nazwy kroków) | tak | tak (failure) |
| rust-engine.yml :: linux | 4x cargo test | tak | tak (failure) |
| rust-engine.yml :: i18n | cargo test | tak | tak (failure) |
| rust-engine.yml :: windows | 4x cargo test | tak (shell: bash) | tak (failure) |
| rust-lint.yml :: view-model-tests | cargo test | tak | tak (failure) |
| rust-lint.yml :: client-tests | 3 linie, 2 owinięte (1 to nazwa) | tak | tak (failure) |
| rust-renderer.yml :: linux | cargo test :160 | NIE | NIE |
| tauri-gpu3d.yml :: gpu3d | cargo test :213 (tee, pipefail) | NIE (własny mechanizm) | tak (failure, :282) |
| tauri-gpu3d.yml :: ignorowane | ignorowane-testy.mjs --uruchom :357 | NIE | NIE |
| tools-testy.yml :: tools-testy | node --test :99, bash *.test.sh :167 | NIE | NIE |

Pominięte jako nie-testy: rust-lint.yml :: coverage-guard (tylko nazwa kroku), rust-renderer.yml :: msrv (tylko cargo test --no-run).

Wynik K1: niespełnione. Lista jest kompletna tylko po ręcznym dodaniu joba ignorowane, którego strażnik nie wykrywa.

## K2 — wyjście do pliku (tee, pipefail, kod zachowany), upload tylko przy failure(), SHA przypięty

- Pomiar: run-logged.sh:13 i :36-37; exit 4 zachowany (rc=4), sukces rc=0; shellcheck rc=0.
- Pomiar: 16 wystąpień `actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6` we wszystkich workflow; jedna wartość SHA, zgodna z UPLOAD_SHA w strażniku.
- Pomiar: uploady test-logs w jobach owiniętych mają `if: failure()` i są ostatnim krokiem (strażnik, bez wyjątków przechodzi).
- Luki: rust-renderer.yml :: linux (:160 bez run-logged i bez uploadu), tauri-gpu3d.yml :: ignorowane (:357), tools-testy.yml :: tools-testy (:99, :167 bez uploadu).

Wynik K2: niespełnione dla 3 jobów (rust-renderer linux, gpu3d ignorowane, tools-testy). Job gpu3d spełnia K2 własnym mechanizmem (tee, set -eo pipefail, upload failure() ostatni krok).

## K3 — testy, strażnik, actionlint, diff

- node --test tools/ci-logi.test.mjs: 12/12 pass.
- node tools/ci-logi-guard.mjs: ok (14 workflows, 32 jobs), rc=0.
- find tools -name '*.test.mjs' | xargs node --test: 880/880 pass, 0 fail.
- node --test tools/bramki-przed-push.test.mjs: 69/69; tools/rust-lint-coverage.test.mjs: 229/229.
- node tools/rust-testy-po-lint.mjs: violations=0, rc=0 (jobs=32, test-steps-after-lint=12).
- actionlint .github/workflows/*.yml: rc=0.
- git diff --check 0f451c4675 HEAD: rc=0.
- Mutacja shell: bash: patrz zarzut 1.
Wynik K3: spełnione (lokalnie). Zielony wynik w CI nie jest mierzony.

## Tabela kryteriów końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 lista jobów z testami | enumeracja linii testowych w 14 workflow (tabela wyżej) | niespełnione (ignorowane pominięte przez strażnika) |
| K2 tee, pipefail, kod zachowany | run-logged.sh:13, :36-37; exit 4 -> rc=4; shellcheck rc=0 | spełnione dla owiniętych jobów |
| K2 upload tylko przy failure() | grep if: przy 16 uploadach; strażnik na jobach owiniętych | spełnione dla owiniętych; niespełnione dla rust-renderer linux, gpu3d ignorowane, tools-testy |
| K2 akcja przypięta SHA | 16 wystąpień, jedna wartość b7c566a7… | spełnione |
| K3 test/strażnik reguły | ci-logi.test.mjs 12/12; mutacja shell: bash daje 4 naruszenia | spełnione |
| K3 actionlint | actionlint rc=0 | spełnione |
| K3 tools/*.test.mjs | 880/880 | spełnione |
| K3 git diff --check | rc=0 | spełnione |
| K3 rust-testy-po-lint zielony | node tools/rust-testy-po-lint.mjs rc=0, violations=0 | spełnione (lokalnie) |
| Allowlista i gra/ | diff 0f451c4675..HEAD: 16 plików w allowliście, brak gra/ | spełnione |

Kryteria niemierzalne (z powodu):
- Zielony wynik joba w GitHub Actions (CI nie jest uruchamiane, push zakazany).
- Działanie shell: bash i ścieżek w środowisku windows-latest (brak runnera Windows).
- Faktyczny upload artefaktu przy czerwonym jobie (wymaga uruchomienia CI).
- Poprawność SHA akcji względem tagu v6 (zmierzono tylko spójność wewnątrz repo).

## Werdykty per zarzut

- Zarzut 1: NAPRAW (zrealizowane).
- Zarzut 2: NAPRAW (zrealizowane).
- Zarzut 3: NAPRAW (wymagana zmiana, patrz findings 1 i 3).
- Zarzut 4: NAPRAW (odpowiedź odrzucona, patrz finding 2).

## Werdykt

FAIL. Realne wady: (a) trzy testowe jobe bez logu przy failure() (K2 niespełnione), (b) strażnik nie widzi joba ignorowane, (c) fałszywa teza w odpowiedzi 4 („tauri-gpu3d.yml nie zmieniono”). Zarzuty 1 i 2 są zamknięte.

## Ustalenia do naprawy (runda 2, to samo ID i gałąź)

1. rust-renderer.yml, job linux, krok „Tests (feature gpu...)” (:156-161): owinąć cargo test przez run-logged (zachować `set -eo pipefail`, zachować grep na log gpu-tests.log albo wskazać log w test-logs); dodać ostatni krok `if: failure()` z SHA b7c566a772e6b6bfb58ed0dc250532a479d7789f i path ${{ runner.temp }}/test-logs/. Usunąć rust-renderer.yml z EXEMPT_FILES (web-compare bez owiniętych testów nie zostanie zgłoszony). Dodać test syntetyczny w tools/ci-logi.test.mjs.
2. tauri-gpu3d.yml, job ignorowane (matrix, krok :341-357): owinąć `node ... ignorowane-testy.mjs --uruchom` przez run-logged; dodać failure()-only upload jako ostatni krok joba. Rozszerzyć TEST_COMMAND w tools/ci-logi-guard.mjs o cudzysłowy przed ścieżką (`node "...ignorowane-testy.mjs"`). Test w ci-logi.test.mjs.
3. tools-testy.yml, job tools-testy (:99 pętla node --test, :167 clean-test-binaries): zapisywać log każdego pliku do test-logs (zamiast mktemp), owinąć wywołania przez run-logged i dodać failure()-only upload jako ostatni krok. Usunąć tools-testy.yml z EXEMPT_FILES. Zachować obecne wypisywanie błędów.
4. tauri-gpu3d.yml: zamiast wyjątku całego pliku (EXEMPT_FILES) sprawdzać job gpu3d regułą 2 (upload failure() ostatni krok, SHA). Jeśli reguła 1 nie ma tu zastosowania, dodać wyjątek na poziomie linii z numerem :213.
5. Odpowiedź 4 poprawić: plik tauri-gpu3d.yml został zmieniony (+10 linii, :280-287). Odpowiedź 1: numer reguły 4 to tools/ci-logi-guard.mjs:105-115.
6. Po poprawkach: ponownie uruchomić node tools/ci-logi-guard.mjs (rc=0 przy pustym EXEMPT_FILES), node --test tools/ci-logi.test.mjs, find tools -name '*.test.mjs' | xargs node --test, actionlint, shellcheck, git diff --check.

## Czego nie zmieniono

Nie poprawiano kodu, nie commitowano, nie pushowano, nie tworzono PR, nie uruchamiano natywnej aplikacji Tauri. Cargo nie było uruchamiane (brak prywatnego CARGO_TARGET_DIR do usunięcia).

RUNDY: 1/10
NASTĘPNY KROK: runda 2 — Operator naprawia findings 1-6 na gałęzi claude-wip/d5-logi (to samo ID), następnie Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO
