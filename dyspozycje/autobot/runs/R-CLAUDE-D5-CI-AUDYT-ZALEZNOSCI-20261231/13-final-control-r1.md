STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231
GOAL: CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.
ZMIANY/COMMIT: przegląd stanu 1cf0ffae627e405d655e8953da7ca0945b5c2bc6 (gałąź claude-wip/d5-audyt), baza b373280944977615510d181ab7dfb3dac7bdc8d9, merge-base zgodny z bazą. Zakres git diff baza..HEAD = 5 plików, wszystkie w allowliście: .github/workflows/dependency-audit.yml (+121), tools/bramki-przed-push.map.json (+18), katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Brak zmian w gra/, lockfile'ach i zależnościach. git diff --check: rc 0. Nie zmieniano kodu, nie commitowano. Katalog raportów (poza 00-dispatch) nie był czytany zgodnie ze zleceniem.

## Wada blokująca (zarzut 1 jest fałszywy)

Job `audit` nie spełnia K2 („znalezione podatności nie dają czerwonego joba"). Kroki `Audit Cargo.lock files (report only)` (.github/workflows/dependency-audit.yml:58-88) i `Audit package-lock.json files (report only)` (:90-121) nie mają `shell:`, więc GitHub Actions uruchamia je z domyślnym `bash -e {0}` (opcja -e obowiązuje także przy `bash --noprofile --norc -eo pipefail {0}`). `set -uo pipefail` nie wyłącza -e.
- Linia :72 `cargo audit --json --file "$lock" > "$out" 2> "$out.err"` i :74 `rc=$?` — przy znalezionych podatnościach cargo audit kończy się kodem 1; z -e skrypt przerywa się na tej linii, zanim zapisze wiersz do GITHUB_STEP_SUMMARY i zanim `rc=$?` zostanie przypisane. Analogicznie :106 `(cd "$dir" && npm audit ...) > "$out"` (npm audit kończy się kodem 1 przy podatnościach) — przerywa skrypt przy pierwszym lockfile z findingiem.
- Efekt: job czerwieni się przy pierwszym znalezisku (exit 1), a podsumowanie jest niepełne (nagłówki, bez wierszy). Dokładnie to, czego GOAL i K2 zabraniają.
- Dowód lokalny (symulacja, nie GitHub): wyodrębniono bloki `run:` z YAML i uruchomiono je `bash -e`. Krok cargo: rc=1, 0 wierszy tabeli w summary (rc=1 już przy pierwszym locku z 3 podatnościami). Krok npm: rc=1, brak wiersza.
- Poprawka do wdrożenia przez Operatora (zweryfikowana tylko na kopii roboczej w scratchpadzie, nie w repo): na wywołaniach `cargo audit` i `npm audit` dodać `|| true` (lub `rc=0; ... || rc=$?`) przed sprawdzeniem JSON, tak aby tylko brak poprawnego JSON dawał TOOL ERROR. Po poprawce ta sama symulacja: rc=0, 8 wierszy tabeli cargo z `reported`. Warto dodać także `shell: bash` z jawnym `set -eo pipefail` lub zachować obecną semantykę, ale jednoznacznie w obu krokach.
- Uwaga: wynik realnego joba w GitHub Actions nie jest zweryfikowany (push zakazany). Symulacja opiera się na semantyce `bash -e`, którą GitHub stosuje domyślnie dla `run:`.

## Ocena zarzutów

1. Zarzut „nie ma wady wymagającej naprawy”: NAPRAW. Teza fałszywa; patrz wada powyżej (defekt K2, dwa kroki).
2. Akcje przypięte tagiem (`actions/checkout@v4`, `dtolnay/rust-toolchain@1.100.1`): ODDAL. Konwencja repo: 30x `actions/checkout@v4`, 17x `dtolnay/rust-toolchain@1.100.1`, 4x `@1.88.0`, 12x `actions/setup-node@v4` (grep po .github/workflows). K3 dispatchu nie wymaga SHA. Polityka przypinania SHA dla całego repo to osobna decyzja (poza tematem).
3. Liczba `workflow=13` w raporcie Operatora: NAPRAW (dokumentacyjnie). Zmierzono: `node tools/cargo-locked-check.mjs` na HEAD = `workflow=14 komend-cargo=58 Cargo.lock=8 naruszeń=0` rc 0; na bazie = `workflow=13 komend-cargo=51 Cargo.lock=8 naruszeń=0` rc 0. Wynik bramki poprawny; w dokumencie musi być 14 (lub porównanie 13→14). Samej korekty w katalogu raportów nie oceniałem (poza zakresem).
4. Rozbieżność numeracji rund (dispatch RUNDA 1/5, zlecenie 1/10): DO DECYZJI CZŁOWIEKA (orkiestrator). Kontrakt CLAUDE.md wymaga `RUNDY: <nr>/<5`, więc 1/5 jest zgodne z kontraktem; 1/10 nie ma podstawy w CLAUDE.md. Nie wpływa na ocenę kodu.
5. Brak weryfikacji wyniku joba w GitHub Actions: DO DECYZJI CZŁOWIEKA (czy zlecić push w celu weryfikacji po autoryzacji). Samo ograniczenie jest prawdziwe i uczciwie opisane; poza tym tematem nie ma wady.

## Kryteria końca (K1-K4 z dispatchu; dopisków rund brak poza nagłówkiem dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis śledzonych Cargo.lock i package-lock.json poza gra/, gra-robocza/, gra-kanon/ | `git ls-files '*Cargo.lock' '*package-lock.json' \| grep -vE '^(gra\|gra-robocza\|gra-kanon)/'` = 9 plików: rust-port/client, engine, i18n, renderer, renderer/tools/web_compare/engine_inputs, spike-gpu-embed, view-model, src-tauri (8x Cargo.lock) oraz src-tauri/frontend-v2/package-lock.json. Ta sama lista w bazie (9). | spełnione |
| K1: lokalny wynik cargo audit PRZED | Lockfile'y nie zmieniły się między bazą a HEAD (git diff --name-only: brak locków), więc pomiar HEAD = PRZED. `cargo audit 0.23.0 --json --file <lock>` (rc, vuln/warn): client 1 rc=1 3/7; engine 1 rc=1 3/4; i18n rc=0 0/0; renderer rc=1 4/8; web_compare/engine_inputs rc=1 3/4; spike-gpu-embed rc=1 5/15; view-model rc=1 3/3; src-tauri rc=1 5/18. Suma: 26 podatności, 59 ostrzeżeń. Advisory DB pobrana poprawnie. | spełnione |
| K1: lokalny wynik npm audit PRZED | `npm audit --package-lock-only --json` w src-tauri/frontend-v2: metadata.vulnerabilities = critical 1, high 1, moderate 1, low 0, total 3 (rc=1). | spełnione |
| K1: „PRZED” jako wartości wg wagi | Podano wagi (critical/high/moderate/low, vuln/warn) dla każdego locka. | spełnione |
| K2: job raportujący (nowy workflow albo job) | Job `audit` w dependency-audit.yml, osobny workflow, nazwa „cargo audit and npm audit (report only)”. | spełnione |
| K2: wynik w GITHUB_STEP_SUMMARY | Zapis do summary jest w krokach (:64-68, :83, :95-101, :116). | spełnione co do zapisu |
| K2: znalezione podatności nie dają czerwonego joba | Symulacja `bash -e` na blokach run: cargo rc=1, npm rc=1 przy pierwszym znalezisku; summary bez wierszy. Wiersze podpisane `reported` pojawiają się tylko po poprawce `|\| true` (symulacja rc=0, 8 wierszy). | NIESPEŁNIONE |
| K2: awaria narzędzia widoczna | Wiersz `TOOL ERROR`, `::error`, `tool_fail=1` i exit 1 (:74-88, :106-121). Poprawne logicznie, ale patrz wyżej: dla znalezisk działa to samo, co wada. | niespełnione (z powodu wady K2) |
| K3: wersja cargo-audit przypięta | `CARGO_AUDIT_VERSION: "0.23.0"` (:42); `cargo info cargo-audit@0.23.0` potwierdza wersję; instalacja `cargo install --version 0.23.0 --locked` rc 0. | spełnione |
| K3: akcje przypięte | Tagami `@v4` / `@1.100.1`, zgodnie z konwencją repo (patrz zarzut 2). Nie SHA. | spełnione w sensie konwencji repo (dispatch nie wymaga SHA) |
| K3: uprawnienia contents: read | `permissions: contents: read` (:28-29). | spełnione |
| K3: bez sekretów | Brak `secrets.` w pliku; checkout z `persist-credentials: false`. | spełnione |
| K3: paths obejmują pliki lock | `**/Cargo.lock`, `**/package-lock.json`, `!gra/**` w pull_request i push (:14-25). | spełnione |
| K4: actionlint | `actionlint -no-color` rc 0 (shellcheck zintegrowany). | spełnione |
| K4: shellcheck | `shellcheck -s bash` na blokach run obu kroków audytu rc 0. | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `tests 715, pass 715, fail 0, skipped 0` (rc 0). | spełnione |
| K4: tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9 | `new-code-en: 0 hit(s); 0 warning(s); 121 in-scope added line(s) in 1 file(s) checked`, rc 0. | spełnione |
| K4: git diff --check | `git diff --check b373… HEAD` rc 0. | spełnione |
| Zależności i lockfile'y bez zmian | `git diff --name-only` baza..HEAD: brak locków i package.json. | spełnione |
| Zakres allowlisty | Patrz ZMIANY/COMMIT: wszystkie pliki w allowliście. | spełnione |

Nie da się zmierzyć: wynik joba `audit` w GitHub Actions (push zakazany). Powód: brak uruchomienia w CI. Zastąpione symulacją lokalną semantyki `bash -e` (patrz wada).

Dodatkowo, `cargo-locked-check` (workflow=14, naruszeń=0) i `bramki-przed-push.test.mjs` przechodzą w ramach 715 testów node.

## Werdykt

FAIL. Powód: wada K2 w dwóch krokach raportujących (podatności przerywają job przez `bash -e`). Wszystkie pozostałe kryteria K1, K3, K4 spełnione; zarzuty 2 i 5 oddalone, zarzut 3 do poprawy w dokumencie, zarzut 4 do decyzji człowieka. Teza zarzutu 1 fałszywa.

## Ustalenia do naprawy (defenseNeeded=true)

1. .github/workflows/dependency-audit.yml:72-74 — `cargo audit ... > "$out" 2> "$out.err"` przerywa skrypt przy kodzie 1 (bash -e). Dodać `|| true` (zachowując `rc=$?` niepotrzebne, bo wynik weryfikowany przez JSON; albo `rc=0; ... || rc=$?`).
2. .github/workflows/dependency-audit.yml:106 — `(cd "$dir" && npm audit --package-lock-only --json) > "$out" 2> "$out.err"` przerywa skrypt przy kodzie 1. Dodać `|| true` analogicznie.
3. Po poprawce: ponowna symulacja (bash -e na blokach run) z oczekiwaniem: rc 0 przy znaleziskach, wiersze `reported` dla 8 locków cargo i 1 locka npm, TOOL ERROR tylko przy braku JSON (np. bez cargo-audit w PATH → rc 1).
4. Dokument Operatora: `workflow=13` → `workflow=14` (HEAD), z porównaniem do bazy 13.
5. Rozbieżność numeracji rund (1/5 vs 1/10): decyzja orkiestratora; zgodnie z CLAUDE.md właściwe jest 1/5.

## Sprzątanie

Usunięto worktree fc-UDYT-ZALEZNOSCI-20261231-r1 i fc-base-r1, katalog .target (wt-audyt) oraz pliki pomiarowe. Worktree wt-audyt nietknięty (HEAD 1cf0ffae627e405d655e8953da7ca0945b5c2bc6, brak zmian poza untracked 11-evaluator-r1.md, którego nie czytałem).

BLOKADY: wada K2 w krokach raportujących (patrz wyżej); wynik joba w CI niezweryfikowany.
RUNDY: 1/5 (zgodnie z kontraktem CLAUDE.md; zlecenie podało 1/10, patrz zarzut 4).
NASTĘPNY KROK: Operator (ta sama gałąź claude-wip/d5-audyt, to samo ID) naprawia punkty 1-4; następnie Evaluator i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO.
