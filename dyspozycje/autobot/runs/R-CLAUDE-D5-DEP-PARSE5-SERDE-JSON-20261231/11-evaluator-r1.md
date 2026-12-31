STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-PARSE5-SERDE-JSON-20261231
GOAL: Usunąć podatności z poz. 134 (parse5, pośrednio przez jsdom) i 135 (serde_json, RUSTSEC-2026-0649/0650/0659) podbiciem wyłącznie w zgodnym zakresie. Ocena obejmuje poz. 135 oraz poprawność uzasadnienia dla 134 (dopisek D5 po r1).
ZMIANY/COMMIT: oceniany commit 6ea9cc8f395d9ff0c9ce3074fa8caa61b5f331de (gałąź claude-wip/d5-deps-patch, baza 9cab19ed6b). Zakres diffu względem bazy = 7 plików Cargo.lock (client, engine, renderer, renderer/tools/web_compare/engine_inputs, spike-gpu-embed, view-model, src-tauri) + katalog runu (10-operator-r1.md). Zmiana wyłącznie serde_json: 1.0.154 -> 1.0.157 (6 locków), 1.0.151 -> 1.0.157 (spike-gpu-embed); checksum debc07d7... Brak zmian w gra/, manifestach, package-lock.json, WERSJE.md. Zakres mieści się w allowliście. Diff nie zmienia żadnych innych pakietów w lockach. Worktree topicu (HEAD b76c729) zawiera tylko późniejszy dopisek do 00-dispatch.md; nie wchodzi w ocenę. Ten raport nie jest commitowany.
TESTY:
- K2 (zakres): tylko linie `version`/`checksum` serde_json w 7 lockach; brak zmian nagłówka `version = 3` w src-tauri/Cargo.lock; `git diff --check` (9cab19ed..6ea9cc8f) rc=0.
- Checksum: pobrany static.crates.io serde_json-1.0.157.crate sha256 = debc07d7854b58dfc9e9b75c1ed833dbc8fa7e5a1458fc0c7e33d217567eb9cc (zgodny z lockiem); 1.0.154 sha256 = e7e9cc8b... (zgodny z wartością usuniętą).
- Lista zależności serde_json 1.0.154 vs 1.0.157 (sekcja [dependencies] z Cargo.toml.orig): identyczna, więc brak potrzeby zmiany listy `dependencies` w lockach; potwierdza to też `cargo metadata --locked` (rc=0) w 7 katalogach lockowanych, oraz `cargo +1.100.1 metadata --locked` dla src-tauri i rust-port/engine (rc=0).
- K1/K3 (advisory, ręcznie, bo cargo-audit nie jest zainstalowany): lokalna baza ~/.cargo/advisory-db (commit 3231c623, 2026-12-30): RUSTSEC-2026-0649 patched >= 1.0.157; RUSTSEC-2026-0650 patched >= 1.0.157; RUSTSEC-2026-0659 patched >= 1.0.156. 1.0.157 spełnia wszystkie trzy. Zgodne z raportem operatora.
- Narzędzie projektowe: `node tools/cargo-locked-check.mjs` rc=0 (workflow=13, komend-cargo=51, Cargo.lock=8, naruszeń=0); `node --test tools/cargo-locked-check.test.mjs` pass.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 715, pass 715, fail 0.
- npm audit --package-lock-only (src-tauri/frontend-v2, lock niezmieniony względem bazy): total 3 = critical vite (<=6.4.5, fix tylko major 8.4.6), high parse5 (7.0.0 - 8.1.0, isDirect false), moderate esbuild (<=0.24.2, fix tylko major 0.28.2). Zgodne z raportem operatora.
- K4 (pełne bramki cargo test --locked / clippy dla 7 crate'ów, ok. 1 h 40 min wg operatora): NIE powtórzone przeze mnie (koszt czasu i dysku na współdzielonej maszynie). Ocena opiera się na raporcie operatora oraz na niezależnych sprawdzeniach spójności locka (metadata --locked) i treści samego crate'a (zależności identyczne). Ryzyko kompilacji dla patch-bumpa bez zmiany zależności jest niskie.
- Uzasadnienie dla poz. 134 (parse5) sprawdzone w rejestrze npm:
  * parse5@8.1.1 deps: entities ^9.0.0; parse5@8.1.0 deps: entities ^9.0.0. Najmniejsze wyjście z zakresu podatnego 7.0.0 - 8.1.0 to 8.1.1, a to wymaga entities 9 (major transitywny). Potwierdzone.
  * W package-lock.json: parse5 8.0.1 (dev: true), entities 8.1.0 (dev: true). Jedynym dependentem entities jest parse5. Jedynym dependentem parse5 jest jsdom 29.1.1 (parse5 ^8.0.1, dev: true). Potwierdzone: łańcuch dev-only.
  * jsdom 29.0.x-29.1.x wymagają parse5 ^8.0.x/^8.0.1, więc w linii 29.x nie ma ścieżki bez zmiany entities. Najnowszy jsdom (31.3.0) wymaga parse5 ^8.1.1, czyli naprawa poz. 134 wymaga major jsdom albo wstrzymania. Uzasadnienie operatora w dopisku jest poprawne.
- Uwaga: npm audit podaje parse5 z `fixAvailable: true` (bez `isSemVerMajor`). To mylące, bo ścieżka wymaga zmiany entities 8 -> 9. Nie zmienia to wniosku z dopisku.
BLOKADY: brak blokad w zakresie oceny. Poz. 134 pozostaje otwarta zgodnie z dopiskiem D5 (decyzja właściciela/orkiestratora, nie wada tej rundy). cargo-audit nie jest zainstalowany (weryfikacja advisory ręczna). Pełne bramki cargo nie były powtarzane przez Evaluatora.
RUNDY: 1/10 (treść zadania) — uwaga: 00-dispatch.md w repo nadal mówi "RUNDA: 1/5" i "Po 5 rundach LIMIT-5-EXCEEDED". Operator przyjął 1/10. Rozbieżność do rozstrzygnięcia przez orkiestratora.
NASTĘPNY KROK: Final Control (przy poz. 134 zostaje decyzja właściciela: (a) major entities 8->9 wyłącznie dev-only, (b) czekanie na jsdom z parse5 8.1.x, (c) pozostawienie dev-only z adnotacją; najbliższa droga przez jsdom to major 29->31, wymaga osobnej decyzji). Integracja i READY_FOR_DEPLOY po stronie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia:
Brak ustaleń wymagających poprawki w zakresie tematu (defenseNeeded = false).
Uwagi nie-blokujące:
1. Rozbieżność limitu rund: dispatch w repo (RUNDA 1/5, LIMIT 5) vs treść zadania (1/10). Orkiestrator powinien ujednolicić dispatch przed r2.
2. Nagłówek `version = 3` w src-tauri/Cargo.lock przywrócony ręcznie po tym, jak cargo 1.97 chciał zapisać 4. Stan obecny przechodzi `cargo metadata --locked` (także +1.100.1), więc nie blokuje.
3. Pełne cargo test/clippy nie były powtórzone przez Evaluatora (raport operatora jest jedynym dowodem K4 dla cargo).
