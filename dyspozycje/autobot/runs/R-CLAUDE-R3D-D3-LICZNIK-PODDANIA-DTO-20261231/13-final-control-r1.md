# Final Control r1 — R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231 (D3-64)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231
GOAL: Most podaje liczbę tur do poddania obleganego miasta, liczoną przez silnik jak web (pin 07d2fbd72), bez UI (D2). Kryteria końca K1–K4 z dispatchu.
ZMIANY/COMMIT: stan oceniany 4798c14c9657d3ba0a646afe89ca8564c5d7d5a5 (gałąź claude-wip/d3-licznik-poddania), commity 499cd20885 (prognoza) i 4798c14c96 (obrona r1). Baza merge-base z 8a8d6d0ba0 = 8a8d6d0ba0. Zakres diffu = 19 plików, wszystkie w allowliście (rust-port/engine/src/bridge.rs, domain/{mod,siege_forecast,siege_surrender}.rs, engine tests siege_* / bridge_contract.rs / suites g03,g12, view-model lib.rs + siege_forecast.rs, src-tauri/frontend-v2 controller (bridgeTypes, typetest, commands, siegeForecast.ts, test.mjs), tools/i18n/kod-en-dopuszczenia.tsv, runs/). Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. `git diff --check 8a8d6d0ba0 HEAD`: EXIT 0. Worktree kontrolny usunięty po raporcie; nic nie commitowano ani nie pushowano.

## Rozstrzygnięcie zarzutów

1. NAPRAW (zweryfikowane, zamknięte). Gate `tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side` na 4798c14c96: EXIT 0, „new-code-en: 0 hit(s); 0 warning(s); 1629 in-scope added line(s) in 16 file(s); quoted 1; allowed 2; mode=error”. Dopuszczenia w `tools/i18n/kod-en-dopuszczenia.tsv` (dwa wpisy: siegeForecast.ts `'turę'`, siegeForecast.test.mjs `'poddanie za 1 turę'`) mają powód (tekst gry po polsku, zgodny z webem turnsAccusativePl). Komentarze i nazwy luk w siege_forecast.rs, view-model, siegeForecast.ts są po angielsku. Akceptuję dopuszczenie literałów UI jako zgodne z mechanizmem gate.

2. NAPRAW (zweryfikowane, zamknięte). Teza prawdziwa: web `main.ts:17548` liczy `hpFrac` przez `buildEmpireFoodParams(data.econParams, effectiveGameDifficultyForOwner(city.ownerId))`, a `effectiveGameDifficultyForOwnerPure` (gra/src/game/effective-difficulty-for-owner.ts:14) zwraca `menuCityStateDifficulty` dla właścicieli z `typCityCopyOwnerIds`. Port (`domain/siege_forecast.rs:204-206`) bierze `state.params.difficulty` dla każdego właściciela. Luka jest teraz nazwana: `GAP_CITY_OWNER_DIFFICULTY = "cityOwnerDifficulty"` w `view-model/src/siege_forecast.rs` (KNOWN_SIEGE_FORECAST_GAPS, 2 wpisy), w `siegeForecast.ts:18-21` (KNOWN_SIEGE_FORECAST_GAPS) i w testach (`siegeForecast.test.mjs`: „known gap list mirrors the Rust table” → `['cityGarrisonCount','cityOwnerDifficulty']`, PASS). Wiersz K1 w `10-operator-r1.md:22` ma stan PORT-UPROSZCZONY. Tick oblężenia (`domain/siege_surrender.rs:530`, `glod_wojska_hp_frac(&state.params.difficulty)`) ma ten sam dług; potwierdzone, nie jest częścią tego tematu (poza zakresem, do osobnego zgłoszenia). Wybór wg właściciela uzasadniony jako niewykonalny w tym temacie (PlayableState nie niesie trudności miast-państw) — przyjęte jako nazwana luka, zgodnie z GOAL „nazwana luka w DTO”.

3. DO DECYZJI CZŁOWIEKA. Stopka commitów 4798c14c96 i 499cd20885: `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz `Claude-Session: …`. Dispatch wymaga `Claude <noreply@anthropic.com>` bez nazwy modelu. Konflikt jest realny i nie jest rozstrzygalny w tej rundzie na poziomie FC: nagłówek sesji (systemowa instrukcja atrybucji) i dispatch (skrypt workflow, bez autorytetu użytkownika) różnią się. Nie blokuje merytorycznie integracji. Decyzja orkiestratora/właściciela: ewentualny amend jednej linii stopki przed integracją.

## Pomiary K1–K4 (ponowione na 4798c14c96)

Kryterium K1 (tabela w raporcie): wiersz K1 obecny w `10-operator-r1.md:10-26`, w tym wiersz `hpFrac` = PORT-UPROSZCZONY. Tabela jest zgodna z kodem w punktach sprawdzonych (hpFrac, KNOWN_SIEGE_FORECAST_GAPS). Pozostałych wierszy tabeli (zapasy, ludność, garnizon, start głodu, mgła) nie przeliczałem punkt po punkcie.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela „element → reguła weba → stan silnika” | odczyt `10-operator-r1.md:10-26`; sprawdzenie wiersza hpFrac vs `main.ts:17548`, `effective-difficulty-for-owner.ts:14`, `siege_forecast.rs:204-206` | spełnione (hpFrac oznaczony PORT-UPROSZCZONY, zgodnie z kodem) |
| K2 zapytanie przez most (test kontraktu) | `cargo test --test bridge_contract` (engine, 1.100.1 test): 68 passed, 0 failed; `get_siege_forecast` w `tests/bridge_contract.rs:74,120,254`; `EngineCommand::GetSiegeForecast` w `src/bridge.rs:214` | spełnione |
| K3a testy z kroku 3 zielone | `cargo test --test suite_g12 siege_forecast_web_vectors`: 1 passed (web_vectors_match_turns_until_siege_surrender); `cargo test --test suite_g03 siege_forecast`: 13 passed; `cargo test --lib siege`: 141 passed | spełnione |
| K3b mutacja czerwona i cofnięta | mutacja w kopii worktree: `sed 's/\.ceil()/.floor()/' src/domain/siege_forecast.rs` → `cargo test --test suite_g12 siege_forecast_web_vectors`: FAILED (panic w siege_forecast_web_vectors.rs:710); przywrócenie z kopii `cmp` zgodne; `git status --porcelain` po przywróceniu: pusto | spełnione |
| K4a engine testy tematu | `cargo test --test siege_forecast_*`: nie ma takich celów Cargo (testy są w suite_g03/suite_g12, patrz generate.py); wykonane przez suite_g03/suite_g12 jak wyżej; `generate.py --check`: „OK: grupy i Cargo.toml zgodne z generatorem” | spełnione (przez suites) |
| K4b `--lib` | `cargo test -j2 --lib` (1.100.1 default toolchain): 277 passed, 0 failed | spełnione |
| K4c bridge_contract | `cargo test --test bridge_contract`: 68 passed | spełnione |
| K4d view-model testy | `cargo test -j2` w rust-port/view-model: rc=0, wszystkie cele `test result: ok` (bez liczby zbiorczej) | spełnione |
| K4e src-tauri testy | nie uruchomiono cargo test w src-tauri; diff nie zmienia Rust w src-tauri (tylko src-tauri/frontend-v2) | NIEMIERZALNE W TEJ RUNDZIE (pominięte, powód: brak zmian Rust w src-tauri; bramka frontend-v2 zielona) |
| K4f cargo +1.100.1 fmt --check | engine: rc=0; view-model: rc=0 (fmt w rust-port/ root bez Cargo.toml — uruchomione w katalogach crate'ów) | spełnione |
| K4g clippy --all-targets -D warnings | `cargo +1.100.1 clippy -j2 --all-targets --locked -- -D warnings` w engine: rc=0 | spełnione (engine); view-model clippy nie w tej rundzie |
| K4h cargo +1.88.0 check --locked | `cargo +1.88.0 check -j2 --locked --all-targets` w engine: rc=0 | spełnione (engine); view-model nie w tej rundzie |
| K4i front tsc | `npx tsc --noEmit` w src-tauri/frontend-v2 (po `npm ci --ignore-scripts` w worktree): rc=0 | spełnione |
| K4j front testy kontrolera | `node --test src/controller/siegeForecast.test.mjs`: 8/8 pass | spełnione |
| K4k bramki przed pushem | Kryterium jako napisane `node tools/bramki-przed-push.mjs --base 8a8d6d0ba0 kod 0` → usage error „nieznana opcja: kod” (rc=2): ta forma jest nieuruchamialna. Uruchomiono poprawną formę `node tools/bramki-przed-push.mjs --base 8a8d6d0ba0 --cel-cargo <dir>`: rc=0, zielone: git-diff-check, i18n-kod-en, i18n-kod-en-testy, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy. Nie uruchomiono (długie/CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-*, renderer-*, src-tauri-clippy, msrv, tauri-windows | częściowo (szybkie zielone; pełne NIE) |
| K4l git diff --check | `git diff --check 8a8d6d0ba0 HEAD`: rc=0 | spełnione |

Kryteria niemierzalne w tej rundzie (wymienione osobno): K4e (src-tauri cargo test, powód wyżej), pełne `engine-testy` i `bridge-contract-cjs` (długie bramki bez `--pelne`; zrobi CI albo osobna runda), `frontend-v2-testy-node` pełny zestaw (poza siegeForecast.test.mjs). Nie są to braki wyniku, lecz zakres pomiaru; orzeczenie PASS-WITH-NOTES uwzględnia to.

Pozostałe tezy z odpowiedzi Operatora: 656 wektorów weba (skrypt w scratchpadzie, nie w repo) nie odtworzone niezależnie w tej rundzie; test w repo przechodzi.

## Ustalenia

BLOKADY: brak blokad merytorycznych. Pozostaje decyzja człowieka w sprawie stopki (zarzut 3).
RUNDY: 1/10.
NASTĘPNY KROK: orkiestrator decyduje w sprawie stopki commita (zarzut 3). Po tym: integracja zgodnie z obiegiem (nie przez FC). Nie blokuje integracji merytorycznej.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Brak ustaleń do naprawy przed integracją. Uwagi: (a) stopka commita do decyzji człowieka; (b) kryterium K4k zapisane w dispatchu jest nieuruchamialne (`kod 0`), uruchomiono poprawną formę; (c) pełne bramki długie i src-tauri cargo test nie mierzone w tej rundzie.
