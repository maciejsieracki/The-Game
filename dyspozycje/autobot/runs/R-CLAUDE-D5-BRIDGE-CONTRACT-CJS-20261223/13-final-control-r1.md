# 13-final-control-r1: R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223
GOAL: tests/bridge_contract.cjs zielony na aktualnym kodzie i nadal wykrywa naruszenie kontraktu mostu (brak engine_command, niezatwierdzona nowa komenda); kryteria K1-K6 z dispatchu.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan zweryfikowany: 7ba6092fc22c5e0ae92b57c19c7ef242aa325e9e (claude-wip/d5-bridge-cjs). Baza acf85d14e jest przodkiem 7ba6092fc. Diff od bazy: 3 pliki, wszystkie w allowliście: .github/workflows/bridge-contract.yml (+98), tests/bridge_contract.cjs (240 linii zmienionych), dyspozycje/autobot/runs/R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223/00-dispatch.md (+43). Worktree FC: świeży, detached, usuwany po raporcie.

## TESTY

### Bramki

| bramka | pomiar (polecenie, wynik) | wynik |
|---|---|---|
| node tests/bridge_contract.cjs | exit 0 (HARNESS_EXIT=0); "frontend contract: PASS"; "tauri shell behavioral probe: PASS (registration/event mutation controls)"; "bridge contract tests: PASS"; cargo test rust-port/engine bridge_contract: ok | spełnione |
| actionlint .github/workflows/bridge-contract.yml | exit 0 | spełnione |
| node tools/cargo-locked-check.mjs | "naruszeń=0", exit 0 | spełnione |
| git diff --check acf85d14e HEAD | exit 0 | spełnione |
| git status --porcelain po teście (w worktree FC) | pusty | spełnione |

Czas: node tests/bridge_contract.cjs real 22 min 45 s, user 19 min 19 s (4 rdzenie, load avg 20-22 od innych tematów w trakcie przebiegu; pomiar nieporównywalny z czystym). Limit joba 45 min.

### Kryteria końca (K1-K6)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: asercja rejestracji porównuje pełny zbiór z jawną listą, spójną z bridge_contract.rs | Skrypt node wyciągnął listy: EXPECTED_TAURI_HANDLERS (tests/bridge_contract.cjs:67-76) = 8, generate_handler! (src-tauri/src/lib.rs:428-437) = 8, assert_eq handlers (rust-port/engine/tests/bridge_contract.rs:1645-1656) = 8; wynik: równe jako zbiory (equal_all true). Test używa sort + deepStrictEqual (cjs:97-109). Rozbieżność → błąd: kontrole w pamięci cjs:120-146 (assert.throws) przeszły, exit 0. | spełnione |
| K2: mutacja z okolic dawnej linii 273 dostosowana i czerwona; mutacje: usunięty engine_command, dodana nieznana komenda | Mutacja rejestracji (cjs:347-365) i zdarzenia (cjs:324-343) przeszły z asercjami na nazwę testu i komunikat; harness: "tauri shell behavioral probe: PASS (registration/event mutation controls)". Usunięty engine_command: cjs:120-128 (assert.throws, /differs from EXPECTED_TAURI_HANDLERS/). Nieznana komenda: cjs:129-137. | spełnione |
| K3: pozostałe asercje bez osłabienia; zmiany z uzasadnieniem i commitem | Porównanie asercji base/HEAD: usunięte są wyłącznie (a) nieaktualna asercja `generate_handler![engine_command]` (base linia 86) i (b) helper artifact() z asercją liczności (base linia 60-66). Helper dotyczył prebuilt artifacts w starej sondzie i nie ma odwołań w HEAD. Zmiana AddPlayer 7→77 (cjs:216-220): commit wskazany w odpowiedzi, bca73cb0e (2026-12-21), jest przodkiem 7ba6092fc. Przed nim konstruktor miał players: Vec::new() (bca73cb0e^:rust-port/engine/src/domain/playable.rs:1151). Po nim sync_ai_players_from_plan jest wołany w from_params_and_plan (HEAD:1770) i from_save_snapshot (HEAD:2706). Błąd "player 7 already exists" potwierdzony w logu przebiegu (after-run3). | spełnione |
| K4: test działa w CI; krok w workflow; wyzwalacze na src-tauri/src/**, rust-port/engine/src/bridge.rs, tests/bridge_contract.cjs i pliki, które test czyta; zaproponowany podział przy >10 min | Krok CI: .github/workflows/bridge-contract.yml:89-90 (node tests/bridge_contract.cjs), cargo fetch --locked :84-87. Wyzwalacze :25-47 obejmują src-tauri/**, rust-port/engine/**, view-model, client, renderer, i18n, tests/*.cjs, workflow. Probe kompiluje civ-i18n, który przez include_str! (rust-port/i18n/src/lib.rs, 5 wywołań, ścieżki ../../../locales/{pl,en}/*.ftl) wbudowuje pliki repo-root locales/. Ścieżka locales/** NIE jest w wyzwalaczach (grep: 0 trafień). Czas 22 min 45 s < timeout 45 min; podział zaproponowany w nagłówku (linie 18-19) jako niewdrożony. | NIESPEŁNIONE (locales/** poza wyzwalaczami, patrz F1) |
| K5: test sprząta po sobie, nie zostawia zmian w repo | GIT_STATUS_AFTER po przebiegu: pusty. Katalogi tymczasowe civ-engine-bridge-* i the-game-bridge-contract-tauri-* po przebiegu: 0. | spełnione |
| K6: przebieg CI na gałęzi po pushu przez dział | Nie wykonywane (brak pushu, zgodnie z granicami). | NIE WYKONANO (nie mierzalne tutaj) |

## BLOKADY

- F1 (poniżej): wyzwalacze workflow nie obejmują locales/**, a probe je kompiluje.
- Decyzja orkiestratora (nie blokuje tej rundy): czas joba 22 min 45 s pod obciążeniem; podział na szybką część kontraktową i probę nadal niewdrożony.
- Brak pushu, PR i przebiegu CI na gałęzi (K6).

## ZARZUTY

1. NAPRAW. Dodane trzy globy: rust-port/client/**, rust-port/renderer/**, rust-port/i18n/** w obu listach (.github/workflows/bridge-contract.yml:33-35 pull_request, 44-46 push). Zweryfikowane: src-tauri/Cargo.toml:22 (civ-client), :25 (civ-i18n), :32 (civ-renderer); rust-port/client/Cargo.toml:24 (civ-renderer bez warunku); renderer/src/cities/overlay/badge_assets.rs wbudowuje renderer/assets. Uwaga: pełne pokrycie probe wymaga także locales/** (F1); odpowiedź 1 tego nie obejmuje, ale zakres zarzutu (trzy globy) jest zamknięty.
2. NAPRAW. Komentarz nagłówka (linie 15-19) nie odwołuje się do nieśledzonego raportu (grep 10-operator, runs/, NASTEPNY: 0 trafień). Czasy: real 18-26 min, user 17-20 min, probe 9-12 min, engine 2-3 min są zgodne z pomiarami z odpowiedzi i z przebiegu FC (22 min 45 s real, 19 min 19 s user). Trzeci pomiar 25 min 42 s zgadza się z SECONDS=1542 w logu obrona-r1-harness.log.
3. NAPRAW. SHA bca73cb0e ustalony i zweryfikowany (patrz K3). Komentarz w cjs:216-220 poprawny.
4. NAPRAW. Mutacja zdarzenia cjs:324-327 zachowuje typ Result, asercje cjs:333-342 wymagają nazwy testu i komunikatu "registered command emits state event". Zarzut o pierwotnej mutacji potwierdzony rozumowaniem: `let _ = event.channel()` z istniejącym `.map_err(...)?` daje błąd E0599 na &'static str. Uwaga: przebieg 985 s z odpowiedzi nie występuje w katalogu logów bridge-cjs-logs; nie zmienia werdyktu.

## USTALENIA DO NAPRAWY

F1 (important, K4). Plik: .github/workflows/bridge-contract.yml, listy paths w pull_request (:25-36) i push (:37-47), oraz komentarz :21-23.
Fakt: rust-port/i18n/src/lib.rs (5 wywołań include_str! w liniach 20-27) wbudowuje ../../../locales/{pl,en}/*.ftl, czyli repo-root locales/. Probe (tests/bridge_contract.cjs:259-266 kopiuje src-tauri i symlinkuje cały rust-port) kompiluje civ-i18n, więc zmiana lub usunięcie locales/** zmienia wejście probe bez wyzwolenia workflow. Komentarz w :21-23 twierdzi, że wyzwalacze obejmują wszystkie zależności probe.
Poprawka: dopisać "locales/**" do obu list (pull_request i push); w komentarzu :21-23 dopisać locales (i18n embeds repo-root locales/). Po zmianie: actionlint, git diff --check. Pełny przebieg harnessu nie jest wymagany, bo zmiana dotyczy wyłącznie wyzwalaczy YAML i nie zmienia testu (decyzja orkiestratora).

## NOTATKI (nie blokują)

- N1: Decyzja podziału joba (K4, około 22-26 min pod obciążeniem) należy do orkiestratora: DO DECYZJI CZŁOWIEKA.
- N2: Artefakt z odpowiedzi 4 (przebieg 985 s z E0599) nie występuje w bridge-cjs-logs; wniosek zgodny z kodem.
- N3: Usunięty helper artifact() z base nie jest osłabieniem aktywnej asercji, bo przebudowana sonda nie używa prebuilt artifacts.

## RUNDY

1/5 (Final Control r1). Werdykt FAIL, wraca do Obrony z tym samym ID, bez poprawek do innych zarzutów.

## NASTĘPNY KROK

Obrona r2: dopisać locales/** w obu listach paths oraz w komentarzu nagłówka (F1), po czym commit na claude-wip/d5-bridge-cjs. Następnie Final Control r2: actionlint, git diff --check, cargo-locked-check, weryfikacja listy paths.

DEPLOY/PUSH: NIE WYKONANO
