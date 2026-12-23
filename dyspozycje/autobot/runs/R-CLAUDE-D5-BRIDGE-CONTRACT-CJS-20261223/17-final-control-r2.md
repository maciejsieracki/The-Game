> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 — R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223 (RUNDA 2/5)
GOAL: tests/bridge_contract.cjs zielony na aktualnym kodzie i nadal wykrywa naruszenie kontraktu mostu (brak lub usunięcie engine_command, niezatwierdzona nowa komenda).
ZMIANY/COMMIT: stan badany c0d7b0efe9a3afed3564aa703fe778e5efe9dd6f (gałąź claude-wip/d5-bridge-cjs). merge-base z bazą acf85d14e875016f36888e36586e8646d0890f4f. Diff względem bazy: tests/bridge_contract.cjs, .github/workflows/bridge-contract.yml, dyspozycje/autobot/runs/R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223/00-dispatch.md. Zakres mieści się w allowlisty dispatchu. Nie zmieniano src-tauri, rust-port/engine ani gra/. Brak zmian w worktree po weryfikacji.
ZAKRES WERYFIKACJI: świeży worktree detach na c0d7b0ef (usunięty po badaniu), cargo z prywatnym TMPDIR i CARGO_INCREMENTAL=0, bez uruchamiania aplikacji Tauri, bez pusha i merge.

## Zarzuty
Brak zarzutów i brak odpowiedzi w dispatchu, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA per numer.

## Tabela kryteriów końca (K1–K6) — pomiar na c0d7b0efe

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — asercja rejestracji porównuje pełny zbiór z jawną listą, spójną z bridge_contract.rs | EXPECTED_TAURI_HANDLERS (tests/bridge_contract.cjs:67-76, 8 komend z ścieżkami settings::...) porównane przez deepStrictEqual posortowane z: (a) generate_handler! w src-tauri/src/lib.rs (8 komend, zgodnie z l.428-437 wg dispatchu), (b) assert_eq!(handlers, [...]) w rust-port/engine/tests/bridge_contract.rs:1644-1656 (te same 8). Rozjazd którejkolwiek listy daje błąd. Skrypt `node tests/bridge_contract.cjs` exit 0 (log: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/bridge-full.log, linia EXIT=0). | spełnione |
| K2 — mutacja przy rejestracji dopasowana do obecnego lib.rs i czerwieni; dodatkowo usunięty engine_command i dodana nieznana komenda | (1) Mutacja rejestracji (test l.347-365) szuka `"            engine_command,\n            render_session,\n"`, co pasuje do aktualnego lib.rs (funkcja configure, generate_handler! wiersz po wierszu). Runtime: runExpectedFailure przeszło (niezerowy exit i nazwa testu registered_command_returns_and_emits_through_mock_shell w wyjściu). (2) In-memory: usunięcie engine_command (l.120-128), nieznana komenda unknown_probe (l.129-137), lista Rust bez engine_command (l.138-146). Wszystkie assert.throws przeszły z oczekiwanym komunikatem. (3) Dodatkowo mutacja zdarzenia (l.324-343) przeszła z oczekiwanymi komunikatami. Komunikat "tauri shell behavioral probe: PASS (registration/event mutation controls)" obecny w logu. Surowe wyjście mutacji nie zostało zalogowane poza tym, co skrypt sam asertuje. | spełnione |
| K3 — pozostałe asercje bez osłabienia; zmiany z uzasadnieniem i commitem | git diff acf85d1..c0d7b0e: usunięta wyłącznie asercja `generate_handler![engine_command]` (zastąpiona przez K1, z mutacjami). Asercje l.159-180 bez zmian. Zmiana AddPlayer id 7→77 uzasadniona commitem bca73cb0e ("AI jako pełni gracze w state.players", dotyka rust-port/engine/src/domain/playable.rs). Potwierdzono, że DuplicatePlayer istnieje w playable.rs (l.1357, 1406). Zmiana dotyczy danych wejściowych probe, nie wykrywania naruszeń. Dodane asercje (zdarzenie, rejestracja w runtime) wzmacniają test. | spełnione |
| K4 — test działa w CI: krok w workflow z wyzwalaczami na src-tauri/**, rust-port/engine/src/bridge.rs, tests/bridge_contract.cjs i pliki czytane przez test; przy czasie >~10 min zaproponować podział | .github/workflows/bridge-contract.yml ma krok `node tests/bridge_contract.cjs`, wyzwalacze pull_request i push na: tests/bridge_contract.cjs, tests/frontend_contract.cjs, src-tauri/**, rust-port/engine/** (w tym bridge.rs), rust-port/{view-model,client,renderer,i18n}/**, locales/**, sam workflow. Czas pomiaru: real 15m31s, user 16m42s, sys 0m43s (4 rdzenie, load ok. 4-5). Próg ~10 min przekroczony. Komentarz w workflow podaje 18-26 min i pisze, że podział nie jest wdrożony i wymaga decyzji orkiestratora, ale nie proponuje konkretnego podziału. actionlint rc 0. | spełnione co do wyzwalaczy i kroku; część "zaproponuj podział" częściowo spełniona, do decyzji orkiestratora (N1) |
| K5 — test sprząta po sobie, nie zostawia zmian w repo | Po przebiegu: `git status --porcelain --ignored` w worktree puste. Katalog TMPDIR (scratchpad/fc-r2-tmp) pusty po przebiegu (4K), usunięty po badaniu. Kod cleanup() usuwa mkdtemp-y i Cargo.lock, jeśli go wcześniej nie było. | spełnione |
| K6 — przebieg CI na gałęzi po pushu | Niezmierzalne bez pusha (wykluczone przez dispatch). Zapisane jako NIE WYKONANO. | niezmierzalne |

## Bramki
- `node tests/bridge_contract.cjs`: exit 0 (EXIT=0). Testy: engine bridge_contract 34 passed; probe Tauri bridge_shell_integration 1 passed; frontend_contract PASS (w skrypcie); mutacje czerwone wg asercji skryptu.
- `actionlint .github/workflows/bridge-contract.yml`: rc 0. `actionlint` (wszystkie workflow): rc 0.
- `node tools/cargo-locked-check.mjs`: workflow=9, komend-cargo=37, Cargo.lock=7, naruszeń=0, rc 0.
- `git diff --check acf85d1..c0d7b0e`: rc 0, brak wyjścia.
- git status po teście: czysty.
- Repo główne /home/user/The-Game: bez zmian z mojej strony.

## Uwagi (nie blokują integracji)
- N1 (decyzja orkiestratora, K4): czas 15-26 min przekracza próg 10 min. Proponowany podział, do decyzji: job "contract" (asercje in-memory, frontend_contract.cjs, cargo test --test bridge_contract, wg komentarza ok. 2-3 min) i osobny job "tauri-probe" (ok. 10-12 min) z tymi samymi wyzwalaczami. Decyzja o dodaniu dwóch jobów należy do orkiestratora.
- N2 (nit): mutacja rejestracji w probe (l.360-364) sprawdza tylko nazwę testu w wyjściu, nie konkretny komunikat błędu rejestracji. Test może czerwienieć z innego runtime-powodu i nadal przejdzie. Nie zmienia wyniku.
- N3 (nit, niezweryfikowane): stary krok rustc z `-D warnings` (dla tests/bridge_contract.rs, pliku nieobecnego w bazie) został zastąpiony przez cargo test bez -D warnings. Nie sprawdziłem, czy clippy -D warnings lub inny workflow obejmuje target bridge_contract silnika.
- N4 (akceptowane): probe uruchamia tylko filtr bridge_shell_integration (`-- bridge_shell_integration`). Pozostałe 24 testy src-tauri nie są w tej bramce. Komentarz w teście to opisuje, a stara wersja probe też ich nie uruchamiała.
- N5 (informacja): stanu PRZED na bazie acf85d14e nie mierzyłem ponownie (poza zakresem K1). Dispatch opisuje czerwień na linii 86.

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false. Brak ustaleń wymagających poprawki przed integracją. Decyzja orkiestratora w sprawie podziału joba (N1). K6 wymaga przebiegu CI po pushu przez dział.

NASTĘPNY KROK: decyzja orkiestratora w sprawie podziału joba (N1). Po pushu przez dział — przebieg CI na gałęzi (K6).
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/5
TESTY: patrz tabela i bramki powyżej; surowy log: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/bridge-full.log
