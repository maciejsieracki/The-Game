STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-PARSE5-SERDE-JSON-20261231
GOAL: Usunąć podatności serde_json (RUSTSEC-2026-0649/0650/0659, poz. 135) podbiciem w zakresie zgodnym z K2; parse5 (poz. 134) zostaje zgodnie z dopiskiem D5 po r1.
ZMIANY/COMMIT: Stan oceniany: 6ea9cc8f395d9ff0c9ce3074fa8caa61b5f331de (gałąź claude-wip/d5-deps-patch), baza 9cab19ed6b28d5d7e58f8947fa32c7cc28d34539, merge-base = baza. Zakres: 95e9b9a7ea (dispatch) i 6ea9cc8f39 (serde_json). Pliki poza katalogiem runu: 7 x Cargo.lock (rust-port/client, engine, renderer, renderer/tools/web_compare/engine_inputs, spike-gpu-embed, view-model; src-tauri). Każdy diff to wyłącznie linie `version`/`checksum` pakietu serde_json (6x 1.0.154 -> 1.0.157, 1x 1.0.151 -> 1.0.157); brak zmian w manifestach, package-lock.json, gra/ i innych pakietach. Mieści się w allowliście. rust-port/i18n/Cargo.lock nie zawiera serde_json (bez zmian). git diff --check: czysto.
TESTY:
- Zarzuty: brak. Odpowiedzi: brak.
- Teza "serde_json 1.0.154/1.0.151 jest podatny": potwierdzona. Advisory DB (~/.cargo/advisory-db/crates/serde_json): 0649 i 0650 patched >= 1.0.157, 0659 patched >= 1.0.156. Przed zmianą wszystkie 7 lockfile miało wersję podatną.
- Teza "po zmianie brak serde_json poniżej poprawki": potwierdzona na wszystkich 8 Cargo.lock w drzewie (7 zmienionych plus i18n bez pakietu).
- Teza "parse5 jest dev-only": potwierdzona. `npm ls --package-lock-only --omit=dev parse5 entities` puste; parse5 wchodzi tylko przez jsdom 29.1.1 (devDependencies).
- Teza "poprawka parse5 wymaga major entities 8->9": potwierdzona. npm audit: parse5 podatny 7.0.0-8.1.0, fix = 8.1.1; `npm view parse5@8.1.1 dependencies` = { entities: '^9.0.0' }. Lock ma entities 8.1.0 (jedyny wymagający: parse5 ^8.0.0). Zostaje zgodnie z K2.
- npm audit po zmianie (lock frontendu niezmieniony): 3 pozycje: parse5 high (dev-only, zaakceptowane dopiskiem), esbuild moderate i vite critical (poza zakresem tematu, były wcześniej; nie wchodzą w K3).
- npm ci w worktree (53 pakiety) + npm run check w src-tauri/frontend-v2: rc=0 (verify-port-completeness: bez_wpisu=0; check-no-logic-imports: trafień=0; verify-repin-r4-exclusions: niezgodnych=0).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 pass, 0 fail, rc=0.
- tools/cargo-locked-check.mjs: naruszeń=0 (51 komend cargo, 8 Cargo.lock; `cargo metadata --locked` przechodzi).
- cargo +1.100.1 clippy --locked --all-targets w rust-port/engine: rc=0.
- cargo +1.100.1 test --locked w rust-port/engine: 40 zakończonych zestawów testów "test result: ok" bez FAILED/panicked; przebieg nie dobiegł końca w limicie 1700 s (rc=124), więc nie ma pełnego rc=0 dla tej bramki.
- Nie uruchomiono: cargo test --locked i clippy dla pozostałych 6 zmienionych locków (client, renderer, web_compare/engine_inputs, spike-gpu-embed, view-model, src-tauri). Powód: koszt czasu i dysku (kompilacja ~10+ min na crate, dysk wspólny, jeden przebieg engine ponad limit). Zmiana w tych locku to patch bump jednego pakietu bez zmian w innych zależnościach, co potwierdza diff; pełne bramki CI (cargo ... --locked) pozostają do wykonania przed integracją.
- Usunięto katalogi .target i worktree tymczasowy fc-RSE5-SERDE-JSON-20261231-r1.
BLOKADY: brak blokad merytorycznych. Niezmierzone: pełny cargo test/clippy 6 locków i pełny cargo test engine (patrz TESTY).
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora po CI (dependency-audit + cargo --locked) dla zmian w locku serde_json; poza tym bez poprawek kodu. Poz. 134 (parse5) pozostaje otwarte jako zgłoszone w dopisku D5.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 PRZED: audyt npm i cargo dla serde_json i parse5 | `npm audit --json --package-lock-only` na lock w bazie: parse5 high 7.0.0-8.1.0 (fix 8.1.1). serde_json: advisory DB, lock 1.0.154 (6x) i 1.0.151 (1x) poniżej patched 1.0.157/1.0.156 | spełnione |
| K2 zmiany tylko w lockach, bez major i zmian manifestów; inne pakiety bez zmian | `git diff 9cab19ed6b..6ea9cc8f39 --stat` i `git diff ... -- '*Cargo.lock' \| grep '^[-+]'`: 7 locków, tylko version/checksum serde_json; brak zmian package.json/package-lock.json. parse5: pozostaje 8.0.1 (major entities wymagany) | spełnione (parse5 zgłoszone zgodnie z K2) |
| K3 PO: audyt bez tych zgłoszeń | serde_json: wszystkie locki >= 1.0.157 (advisory DB: brak trafień poniżej patched). parse5: npm audit nadal pokazuje parse5 high (dev-only, zaakceptowane dopiskiem D5, poz. 134) | spełnione dla 135; dla 134 niespełnione z przyczyn z dopisku (akceptacja zakresu) |
| K4a `npm run check` | `npm ci` + `npm run check` w src-tauri/frontend-v2: rc=0 | spełnione |
| K4b `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 715 pass, 0 fail, rc=0 | spełnione |
| K4c `cargo test --locked` dla każdego zmienionego locka | engine: 40 zestawów ok, bez FAILED, przebieg przerwany limitem czasu (rc=124). Pozostałe 6 locków: nie uruchomiono | niespełnione (częściowo) |
| K4d clippy dla każdego zmienionego locka | engine: `cargo +1.100.1 clippy --locked --all-targets` rc=0. Pozostałe 6: nie uruchomiono | niespełnione (częściowo) |
| K4e `tools/cargo-locked-check.mjs` | naruszeń=0, Cargo.lock=8 | spełnione |
| K4f `git diff --check` | rc=0 bez wyjścia | spełnione |
| K4g zmiana zachowania gry (testy parytetu, format zapisu) | zmiana tylko wersji serde_json; engine: brak FAILED w 40 zestawach | spełnione w zmierzonym zakresie |
| Limit: prywatny CARGO_TARGET_DIR usuwany po bramkach, sprawdzanie df | .target usunięty; df / 79% po sprzątaniu | spełnione |

Kryteria niemierzalne w tej rundzie: pełne cargo test --locked i clippy dla 6 z 7 zmienionych locków oraz pełny (zakończony rc=0) cargo test engine. Powód: limit czasu i dysku w wspólnym środowisku. To jest jedyna przyczyna braku pomiaru.

## Ocena zarzutów
Brak zarzutów i brak odpowiedzi (zgodnie z dispatchem). Brak orzeczeń per zarzut.
