> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224
GOAL: Wynik testów CPU i GPU renderera jest widoczny w każdym przebiegu, także gdy fmt lub Clippy są czerwone; job nadal kończy się czerwono.
ZMIANY/COMMIT: przegląd stanu 40585ee6b5617a2c78a0f95870b46738c07c85db (gałąź claude-wip/d5-testy-po-clippy). Baza b4bb94000836e27dfbe3c399d94e2ef7c046a61a jest merge-base. Zakres 8 plików, wszystkie w allowliście: .github/workflows/rust-renderer.yml, .github/workflows/rust-engine.yml, tools/rust-testy-po-lint.mjs, tools/rust-testy-po-lint.test.mjs, tools/bramki-przed-push.map.json, katalog runu. gra/ i WERSJE.md nietknięte. `git diff --check` czysty. FC nie zmieniał kodu i niczego nie commitował.
RUNDY: 1/5
NASTĘPNY KROK: Obrona R2 — poprawki C3 wg findings 1-5 (ten sam TEMAT, ta sama gałąź), potem Final Control R2.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

FAIL. Zarzuty 1-3 są przyjęte i naprawione w 40585ee6b, a pomiary C1, C2, C4, C5 i C6 są spełnione. Kryterium C3 (przegląd pozostałych workflow Rust) nie jest spełnione: w wytworze nie ma zmian ani opisu dla pięciu miejsc tej samej klasy, a odpowiedzi na zarzuty w ogóle nie odnoszą się do C3. Katalogu raportów nie czytałem, więc ewentualny opis w raporcie operatora nie był oceniany. Gdyby był, Obrona musi go przenieść do wytworu albo potwierdzić wprost w odpowiedzi na zarzut C3.

## Zarzuty

1. NAPRAW (wykonane w 40585ee6b). Strażnik sprawdza job-level `continue-on-error` we wszystkich liniach joba (tools/rust-testy-po-lint.mjs l.41, l.125-131, l.159-166). Mutacja A (`continue-on-error: true` pod `timeout-minutes: 30` w jobie linux rust-renderer.yml) daje `FAIL ... job=linux step="(job)": job-level continue-on-error would hide a red result`, rc=1. Mutacja C (ten sam klucz przed `steps:` w jobie linux rust-engine.yml) daje rc=1. Testy strażnika 22/22 (tools/rust-testy-po-lint.test.mjs l.172, l.182, l.190, l.203). Repo bez naruszeń, rc=0.

2. NAPRAW (wykonane). rust-renderer.yml l.62-69 podaje sześć przebiegów. Sprawdziłem je przez `gh api` (odczyt, job „Format, clippy and tests (no GPU)”), wszystkie `success`:

   | run | całość s | Tests (CPU only) s | Tests (feature gpu) s |
   |---|---|---|---|
   | 51677271171 | 797 | 226 | 466 |
   | 51675582025 | 1065 | 311 | 636 |
   | 51670077299 | 854 | 240 | 501 |
   | 51664311903 | 804 | 223 | 456 |
   | 51659917698 | 1054 | 320 | 633 |
   | 51657566815 | 784 | 223 | 464 |

   Zakresy 784-1065, 223-320, 456-636 zgadzają się z komentarzem. Pomiar jest wall-clock kroku, nie czasem CPU (patrz nit 2).

3. NAPRAW (wykonane). rust-renderer.yml l.64-68 oznacza zdanie o czerwonej ścieżce jako „Predicted, not measured”. Teza jest logicznie uzasadniona: krok Clippy (feature gpu) nie ma `if:`, a kroki testów mają `(success() || failure()) && steps.rust.outcome == 'success'`. Przebiegu dla tego SHA nie ma: `gh api repos/maciejsieracki/The-Game/actions/runs?head_sha=40585ee6b...` zwraca `total_count` 0.

## Tabela kryteriów końca (K1)

Źródło: dispatch 00-dispatch.md (C1-C6). Dopisków rund poza dispatchem nie było.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| C1: kroki testów rust-renderer linux po czerwonym fmt/Clippy, warunek wzorem rust-engine, bez always() | rust-renderer.yml l.104 (Tests CPU), l.109 (lavapipe), l.114 (Tests gpu) mają `(success() || failure())` plus `steps.rust` / `steps.lavapipe`. `grep always()` w rust-renderer.yml i rust-engine.yml: tylko l.318 (krok uploadu web-compare, nie krok testów). Nie ma `continue-on-error` w krokach testów. | spełnione |
| C2: czerwony krok czerwieni job, bez continue-on-error | `grep -rn continue-on-error .github/workflows/`: tylko komentarze (rust-renderer.yml:99, frontend-v2.yml:146, :213). Mutacje A i D (strażnik) dają rc=1. | spełnione |
| C3: przegląd pozostałych workflow Rust, zmiana tam, gdzie ta sama klasa i prosty warunek, reszta opisana | Strażnik na repo: test-po-lint = 11, naruszeń 0 (rust-engine zmieniony poprawnie). Przegląd pozostałych: patrz sekcja „C3” poniżej. Brak zmian w tauri-gpu3d.yml, bridge-contract.yml, rust-lint.yml, msrv.yml. | niespełnione |
| C4: pełny przebieg z czerwonym Clippy mieści się w timeout-minutes; liczby z przebiegów (gh api) | Sześć zielonych przebiegów: całość max 1065 s, limit 1800 s (zapas ok. 12 min). Czerwona ścieżka z testami: brak przebiegu na SHA (total_count 0), oszacowanie oznaczone jako przewidywane. | spełnione (z zastrzeżeniem: ścieżka czerwona nie zmierzona) |
| C5: strażnik w tools/ z testem; mutacja usunięcia `if` czerwieni | `node --test tools/rust-testy-po-lint.test.mjs`: 22/22. Mutacja B (usunięcie `if:` z „Tests (CPU only)”): FAIL `no 'if:'`, rc=1. Repo: rc=0. Wyjątków brak (nie są deklarowane). | spełnione |
| C6: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, KOD-EN z --base, `git diff --check` | `actionlint .github/workflows/*.yml`: rc=0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 262 pass, 0 fail. KOD-EN `--base b4bb94000...` (zakres --push i PR): 0 trafień, 610 linii, 4 pliki. `node --test tools/i18n/check-new-code-en.test.mjs`: 94 pass. `git diff --check b4bb94000..HEAD`: czysty. | spełnione |

Kryteria niemierzalne lokalnie (wymienione osobno): zachowanie warunków GitHub Actions (dispatch sam to stwierdza; potwierdzi CI tematu), czerwona ścieżka z testami w CI (nie istnieje przebieg na tym SHA), czas CPU (user) (gh api podaje tylko czas kroków).

## C3: miejsca tej samej klasy poza zmianą

Klasa: niezależny, wcześniejszy krok (lint lub test) z domyślnym `if: success()` pomija późniejszy krok, więc jego wynik nie jest widoczny.

1. tauri-gpu3d.yml l.94, krok „Guard (adapter named, e2e ran, nothing skipped)” bez `if:`, po „Tests (feature gpu3d, serial, REQUIRE_GPU=1)” l.87. Czerwony test pomija guard. Brak zmiany i brak opisu.
2. bridge-contract.yml l.96, krok „Test leaves the repository unchanged” bez `if:`, po „Bridge contract (node tests/bridge_contract.cjs)” l.93. Czerwony test pomija kontrolę zmian w repo. Ten sam prosty warunek (`if: success() || failure()`) byłby wystarczający. Brak zmiany.
3. rust-lint.yml l.85, 112, 141, 190, 195: Clippy po „Format check” (view-model, client, web-compare-engine-inputs, src-tauri), bez `if:`. Czerwony fmt pomija Clippy (lint ukrywa lint). Ten sam warunek co w rust-engine wymaga `id:` na instalacji Rust. Plik jest w allowliście (poz. 72) przy C3. Brak zmiany.
4. msrv.yml l.96, „Check bridge contract target” bez `if:`, po „Check library” l.87. Niezależny krok kompilacji jest pomijany. Brak zmiany i opisu.
5. rust-renderer.yml l.91 i l.94, Clippy (CPU only) i Clippy (feature gpu) bez `if:`, po „Format check” l.88. Ta sama klasa w pliku tematu. C1 obejmuje tylko testy, więc to decyzja Obrony: zmienić albo opisać.

Sprawdzone i poprawne: rust-engine.yml (Clippy l.102, l.220 ma `success() || failure()`, więc czerwony test go nie pomija); rust-lint src-tauri bez testów; msrv bez lintu przed testami; strażnik na repo: 0 testów po lincie bez warunku.

## Ustalenia do naprawy przez Obronę (findings)

1. tauri-gpu3d.yml l.94: dodać warunek kończący się na czerwony test (`(success() || failure()) && steps.<id>.outcome == 'success'` z `id:` na instalacji Rust l.84), albo opisać w wytworze, dlaczego nie.
2. bridge-contract.yml l.96: dodać `if: success() || failure()`, albo opisać.
3. rust-lint.yml l.85, 112, 141, 190, 195: Clippy po Format check dostaje ten sam warunek co rust-engine (`id: rust` na instalacji, `(success() || failure()) && steps.rust.outcome == 'success'`), albo opisać.
4. msrv.yml l.96: ten sam warunek na „Check bridge contract target”, albo opisać.
5. rust-renderer.yml l.91, l.94: Clippy po czerwonym fmt, zmienić albo opisać w wytworze (decyzja Obrony, nie blokuje samego C1).

Po zmianach: uruchomić strażnika, actionlint, `node --test`, KOD-EN i `git diff --check` (C5, C6), a C3 udokumentować w wytworze.

## Nity (nie blokują)

1. Odpowiedź na zarzut 1 podaje „rust-renderer.yml:96” dla komentarza o `continue-on-error`. Właściwa linia to :99. Teza (brak klucza w repo) jest prawdziwa.
2. Komentarz rust-renderer.yml l.62-69 nazywa „CPU tests” czas kroku wall-clock. Dispatch prosi o czas CPU (user), którego gh api nie podaje. Warto to napisać wprost.
3. Strażnik wykrywa `continue-on-error` tylko jako dosłowne `true`. Wyrażenie `${{ ... }}` jest przepuszczane. Nie jest to wymagane przez C5.
4. Strażnik nie sprawdza kroku lint po kroku testu (odwrotna kolejność). C5 tego nie wymaga.

## Sprzątanie

Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-TESTY-PO-CLIPPY-20261224-r1 usunięty po zapisie raportu. Katalog mutacji /tmp/claude-0/s/978716030049/scratchpad/fc-mut-r1 i plik /tmp/claude-0/s/978716030049/scratchpad/fc-dur-r1.jq usunięte. Cargo nie było uruchamiane (brak katalogu target). Brak node_modules.
