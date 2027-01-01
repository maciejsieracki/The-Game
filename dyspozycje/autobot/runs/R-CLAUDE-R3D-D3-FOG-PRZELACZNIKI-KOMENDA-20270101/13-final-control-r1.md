# FINAL CONTROL r1: R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 (D3-83)
GOAL: komenda mostu przełącza fog_on i reveal_all_land w PlayableFogSession, 1:1 jak web toggleDevFogFull / toggleDevRevealAllLand (pin 07d2fbd72). Klawisze F/M podpina D2.
ZMIANY/COMMIT: stan końcowy b46a040264 (gałąź claude-wip/d3-fog), baza 844e34b2b8 (merge-base = 844e34b2b8). Zakres diff (9 plików, allowlista): 00-dispatch.md, rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/playable.rs, rust-port/engine/tests/bridge_contract.rs, src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, fogToggle.ts, fogToggle.test.mjs}. Poza allowlistą: brak. gra/, WERSJE.md, playbook.json, D2-klawisze: nie dotknięte. git diff --check 844e34b2b8..b46a040264: czysto (rc=0). Nie pushowano, nie mergowano.
TESTY: patrz tabela K1 poniżej. Skrót: bridge_contract 71/71, lib 281/281, view-model wszystkie zielone, fogToggle.test.mjs 3/3, controller 311/311, tsc rc=0, npm run check rc=0, fmt 1.100.1 rc=0, clippy -D warnings (engine --all-targets) rc=0, cargo +1.88.0 check --locked (engine --all-targets) rc=0, mutacja M-on czerwona i cofnięta. Jedyny czerwony element bramki przed pushem: frontend-v2-testy-node, jeden test PL perf-report (data jednocyfrowa), CZERWONY IDENTYCZNIE na bazie 844e34b2b8 (zweryfikowane w osobnym worktree); to nie jest wada tematu.
BLOKADY: (a) stopka commitów 13d81fdad7 i b46a040264 (<model> + Claude-Session) a dispatch wymaga "Co-Authored-By: Claude <noreply@anthropic.com>" bez nazwy modelu: decyzja człowieka, patrz zarzut 4. (b) Niezmierzone w tej rundzie: engine-testy (pełny zestaw silnika), src-tauri testy i clippy, client, renderer, bridge-contract-cjs (długie bramki, NIE URUCHOMIONO przez bramki-przed-push; CI). Powody w tabeli K1.
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator decyduje w sprawie stopki (zarzut 4). Jeśli wybrany jest zapis z dispatchu, potrzebny git commit --amend na b46a040264 i ponowna bramka. Poza tym brak poprawek kodu; kolejny etap wg obiegu: integracja orkiestratora (nie FC).
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW (zarzut zasadny, poprawka obecna). Blok FOG (doc i fn toggle_dev_fog) stoi przed dokumentem DYPLOMACJA, który bezpośrednio poprzedza fn diplo_list w rust-port/engine/src/bridge.rs. Doc dyplomacji wrócił do diplo_list. Brak osieroconych komentarzy.

2. NAPRAW (zarzut zasadny, poprawka obecna). Doc EngineCommand::ToggleDevFogFull i ToggleDevRevealAllLand (rust-port/engine/src/bridge.rs, ok. 318-327) oraz nagłówek src-tauri/frontend-v2/src/controller/fogToggle.ts (linie 1-10) mówią wprost, że guard `if (galleryOn) return;` (web main.ts:13578, :13593) jest po stronie UI (D2), a UI nie może wysyłać komendy przy otwartej galerii. Web ma guard (zweryfikowano w 07d2fbd72). Silnik przełącza bezwarunkowo, co dokument opisuje. Uwaga: to precondition dla D2, nie egzekwowane w silniku; D2 musi go spełnić przy podpinaniu klawiszy.

3. NAPRAW (nit, poprawka obecna). Ramię CivEngineAdapter::execute (bridge.rs ok. 2570-2576) zwraca BridgeError::engine_rejected("toggle_dev_fog: handled before execute") zamiast mutować stan. Ścieżka handle (matches! ok. 2029-2050, z require_session_generation) jest jedyną osiągalną. Wzorzec zgodny z MockEngineAdapter (ok. 2997-3001). Zweryfikowano, że nic poza bridge.rs nie konstruuje BridgeResponse literalnie ani nie robi wyczerpującego match na EngineCommand z tymi wariantami (grep: src-tauri/src/gpu3d/* to tylko sygnatury `-> crate::bridge::BridgeResponse`).

4. DO DECYZJI CZŁOWIEKA. Fakt: commity 13d81fdad7 i b46a040264 mają stopkę "Co-Authored-By: Claude <model> <noreply@anthropic.com>" oraz "Claude-Session: https://claude.ai/code/session_01Eq7NKEN6zBQ2EBXZQCQ7Pf". Dispatch (00-dispatch.md, linia 20) wymaga "Co-Authored-By: Claude <noreply@anthropic.com>" bez nazwy modelu. Dwie instrukcje są sprzeczne; kod tego nie rozstrzyga. FC nie zmienia SHA. Jeśli wybrany zapis z dispatchu: git commit --amend na b46a040264 (nowy SHA), ponowna bramka.

## K1 tabela kryteriów (dispatch + dopiski; stan b46a040264)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela zachowań weba | Odczyt 07d2fbd72:gra/src/main.ts. F: guard `if (galleryOn) return;` (:13578), `fogOn = !fogOn`, `if (!fogOn) revealAllLand = false` (:13579-13580), refreshFog, updateHud, toast. M: guard (:13593), `revealAllLand = !revealAllLand`, `if (revealAllLand) fogOn = true` (:13594-13595), refreshFog, toast. Brak zapisu fogOn/revealAllLand w kodzie zapisu (grep). Tabela zachowań w teście kontraktu fog_switches_flip_through_the_bridge_and_answer_the_flags (bridge_contract.rs ok. 2649-2730) zgodna z powyższym. | spełnione |
| K2 komenda działa przez most | cargo test --locked --test bridge_contract: 71 passed, 0 failed (w tym fog_switches_flip_through_the_bridge_and_answer_the_flags). Wire: fogToggle.fogOn / revealAllLand (camelCase) potwierdzone asercjami. Bez sesji: refused (test). | spełnione |
| K3 testy zielone, mutacja czerwona | Testy zielone (jak wyżej). Mutacja M-on (usunięte `self.fog_on = true` w toggle_dev_reveal_all_land, domain/playable.rs): cargo test --test bridge_contract fog -> FAILED, panic tests/bridge_contract.rs:2706 "toggle_dev_reveal_all_land: fogOn". Cofnięto git checkout, git status czysty. | spełnione |
| K4a engine testy tematu, --lib, bridge_contract | cargo test --locked --lib: 281 passed, 0 failed. bridge_contract: 71 passed, 0 failed. | spełnione dla --lib i bridge_contract; pełny zestaw engine-testy (bramka długa) NIE URUCHOMIONO, patrz niezmierzone |
| K4b view-model testy | cd rust-port/view-model && cargo test --locked: wszystkie binarki ok, 0 failed. | spełnione |
| K4c src-tauri testy | NIE ZMIERZONO (patrz niezmierzone). | niezmierzone |
| K4d cargo +1.100.1 fmt --check | cd rust-port/engine && cargo +1.100.1 fmt --check: rc=0. view-model nie zmieniany (diff nie zawiera jego plików). | spełnione (engine) |
| K4e clippy -D warnings | cargo clippy --locked --all-targets -- -D warnings (engine, toolchain domyślny 1.97.0): rc=0. | spełnione (engine) |
| K4f cargo +1.88.0 check --locked | cd rust-port/engine && cargo +1.88.0 check --locked --all-targets: rc=0. | spełnione (engine) |
| K4g front tsc | npx tsc --noEmit w src-tauri/frontend-v2: rc=0. | spełnione |
| K4h npm run check | npm run check w src-tauri/frontend-v2: rc=0 (łącznie verify-port-completeness, verify-pin-copies itd.). | spełnione |
| K4i testy kontrolera | node --test fogToggle.test.mjs: 3/3. Pełne testy *.test.mjs w src/ i tools/ (ta sama lista co bramka): 1018 testów, 1010 pass, 1 fail, 7 skipped. Jedyny fail: "PL: header, pl-PL date and build stamp" (perf-report-pl-en.test.mjs:68, data 1.01.2027 jednocyfrowa). TEN SAM FAIL na 844e34b2b8 (osobny worktree): czerwony przed tematem. | spełnione z wyjątkiem pre-existing (wyjątek zgodny z dispatchem) |
| K4j bramki-przed-push --base 844e34b2b8 bez czerwonych | Wynik: CZERWONA tylko frontend-v2-testy-node (powód j.w.). Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, engine-inputs-clippy. | niespełnione formalnie (1 czerwona = pre-existing na bazie; dispatch przewiduje ten wyjątek) |
| K4k git diff --check | git diff --check 844e34b2b8..b46a040264: rc=0. | spełnione |

Niezmierzone w tej rundzie (z powodami):
- engine-testy (pełny zestaw testów silnika), engine-clippy na wszystkich celach poza zakresem K4e: długie bramki, bramki-przed-push oznaczył NIE URUCHOMIONO (CI lub --pelne). Zmiana jest addytywna (nowe warianty, nowe pola z serde default), nie ruszono istniejących ścieżek.
- src-tauri testy i src-tauri-clippy: długa kompilacja Tauri; bramka oznaczyła NIE URUCHOMIONO. src-tauri/src/ nie jest w diff (kontrola grepem: brak literalnych BridgeResponse ani wyczerpujących match na EngineCommand poza engine).
- client-testy, client-clippy, gpu3d-lokalnie, bridge-contract-cjs, msrv.yml (rust 1.88 dla wszystkich crate'ów): NIE URUCHOMIONO (długie lub CI-only). Rust 1.88 sprawdzony dla engine.
- Kontrola rozstrzygnięcia harnessu DOM/przeglądarki (nie dotyczy zakresu silnika/mostu; D2 podepnie klawisze).

## Uwagi poza zarzutami (nie blokują)
- Start sesji mgły: PlayableFogSession w domain/playable.rs (ok. linia 2095) ustawia fog_on: true, reveal_all_land: false, czyli zgodnie z web seedStartingFog (main.ts:12870-12871). Nie sprawdzono szczegółowo, czy każda nowa gra tworzy nową sesję; poza zakresem D3-83.
- Wszystkie odwołania do linii w odpowiedziach (np. bridge.rs 2034-2036) są przybliżone; treść się zgadza.
