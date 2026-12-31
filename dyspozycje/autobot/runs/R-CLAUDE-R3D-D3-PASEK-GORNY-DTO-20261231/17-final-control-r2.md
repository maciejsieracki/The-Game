STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231
GOAL: Most GetTopBar (pasek nad mapą: tura, złoto, ludność, osiedla, osiedlaMax, luki) liczony przez silnik jak web (pin 07d2fbd72, main.ts:22225 buildHudStateRaw). Final Control rozstrzyga zarzuty 1-3 r2 i mierzy kryteria końca na stanie 8b7c0554402a55d1e71b233f08a5ffeffd9df2ec.

ZMIANY/COMMIT: Stan badany: 8b7c0554402a55d1e71b233f08a5ffeffd9df2ec (gałąź claude-wip/d3-pasek-gorny), poprzednik 916e0f0566 (scalenie 9b951a538d), dispatch 5017cffb55. Zmiana obrony r2 (8b7c0554) = 5 plików: rust-port/engine/src/domain/top_bar_view.rs (+82, testy), rust-port/engine/src/domain/playable.rs (+6, state_mut_for_test cfg(test)), rust-port/view-model/src/top_bar.rs (komentarz GAP_ZLOTO_FOTEL_OBCY), oraz dwa pliki runs (10-operator-r1.md, 16-obrona-r2.md). Zakres względem 5f7e703620: 56 plików, 0 w gra/, 0 w WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Poza allowlistą dispatchu, ale wniesione przez scalenie 9b951a538d wymagane dispatchem: CLAUDE.md, ZADANIA-DZIALOW.md, runs D4/D5, p6_d4_golden_large*, village_rewards_web_vectors*, suites g06/g09, Cargo.lock x2, package-lock.json, main.ts, perfReport.ts, locale-format.test.mjs. Suites: `python3 tests/suites/generate.py --check` = OK. git diff --check 9b951a538d..8b7c0554: czysto.

ZARZUTY (rozstrzygnięcie; brak odpowiedzi autora, każdy liczony jak PRZYJMUJĘ):
1. NAPRAW (naprawione w 8b7c0554). Weryfikacja tezy: web ludnosc = suma population miast isMe (main.ts:22251-22252 pc/pop, 22436 ludnosc: pop), osiedla = pc.length (main.ts:22455); isMe = ownerId === ME() (main.ts:13748), czyli fotel aktywny. Testy top_bar_view.rs: ludnosc_and_osiedla_sum_only_the_viewer_cities (3+5+7=15, osiedla 3, miasto AI 100 wykluczone), ludnosc_and_osiedla_for_foreign_seat_count_its_own_cities, seat_without_cities_has_zero_population_and_settlements. Mutacja filtra (usunięcie c.owner_id == viewer) daje 2 czerwone testy. Nit (nieblokujący): komentarz testu foreign-seat mówi „web: the AI seat owns one city…”; web nie liczy miast fotela obcego (liczy miasta ME()), więc oczekiwanie jest zgodne z weba tylko przy viewer = aktywny fotel. Zalecana korekta sformułowania komentarza.
2. NAPRAW (naprawione w 8b7c0554). Teza „silnik trzyma skarbiec tylko dla fotela ludzkiego” była nieprecyzyjna. Zweryfikowane: playable.rs:1066 economy.ai_treasury_by_owner (skarbce AI, komentarz P6-WIRE-WAR-R7K7-C: web aiSkarbiecByOwner). Web zloto = Math.floor(ps.skarbiec) (main.ts:22408), gdzie ps = playerStateByHuman.get(ownerId) ?? player (main.ts:22232), a aiSkarbiecByOwner (deklaracja main.ts:10260) nie jest czytane przez buildHudStateRaw. Nowy komentarz w top_bar.rs:50-53 jest zgodny z tym. Nie sprawdzam treści 10-operator-r1.md (katalog raportów poza zakresem FC).
3. ODDAL. Zakres scalenia jest zgodny z dispatchem (krok 1 r2: merge 9b951a538d); nie jest wadą tematu. Ujęcie „diff = allowlista” w tym temacie: allowlista dotyczy zmian własnych rundy, a scalone pliki są wymienione powyżej i nie są zmianą tej rundy.

KRYTERIA KOŃCA (K1 tabela; pomiary na 8b7c0554):
| kryterium | pomiar (polecenie i wynik) | wynik |
| K1 tabela pomiarów w raporcie | ta tabela, każdy wiersz z poleceniem i wynikiem | spełnione |
| K2 zapytanie GetTopBar działa przez most (test kontraktu) | `cargo test --locked --lib` (engine): 284 passed, 0 failed, w tym bridge::handle_answers_the_top_bar_read_only; `cargo test --locked --test bridge_contract`: 69 passed, 0 failed (EXIT 0) | spełnione |
| K3 testy zielone | engine `cargo test --locked --lib top_bar`: 3 passed; `--tests top_bar`: EXIT 0; view-model `cargo test --locked`: wszystkie EXIT 0 | spełnione |
| K3 mutacja czerwona | tymczasowo zmieniono filtr ludnosc/osiedla na wszystkie miasta: `cargo test --lib top_bar` = 2 FAILED (ludnosc_and_osiedla_sum_only_the_viewer_cities, ludnosc_and_osiedla_for_foreign_seat_count_its_own_cities), 1 ok; zmiana cofnięta (`git checkout`), status czysty | spełnione |
| K4 engine testy tematu | `cargo test --locked -j2 --tests top_bar` EXIT 0 | spełnione |
| K4 engine --lib | 284 passed, 0 failed | spełnione |
| K4 bridge_contract | 69 passed, 0 failed | spełnione |
| K4 view-model testy | `cargo test --locked` w rust-port/view-model: wszystkie suite ok, 0 failed (EXIT 0) | spełnione |
| K4 src-tauri testy | `cargo test --locked --lib` w src-tauri: 440 passed, 14 ignored, 0 failed (EXIT 0) | spełnione |
| K4 cargo +1.100.1 fmt --check | EXIT 0 | spełnione |
| K4 cargo +1.100.1 clippy --locked --all-targets -- -D warnings | EXIT 0, 0 ostrzeżeń | spełnione |
| K4 cargo +1.88.0 check --locked | EXIT 0 (crate engine, cel domyślny; nie --all-targets, które robi CI msrv.yml) | spełnione (częściowo, zob. niżej) |
| K4 front tsc | `npx tsc --noEmit` w src-tauri/frontend-v2: EXIT 0 | spełnione |
| K4 front npm run check | EXIT 0 (wszystkie verify-*) | spełnione |
| K4 testy kontrolera node | `node --test src/controller/*.test.*`: 290 pass, 0 fail | spełnione |
| K4 node tools/bramki-przed-push.mjs --base 9b951a538d | 11 zielonych (git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy), 0 czerwonych, EXIT 0 | spełnione |
| K4 git diff --check | pusty wynik, EXIT 0 | spełnione |

NIE DA SIĘ ZMIERZYĆ LOKALNIE (wymienione osobno):
- Bramki przez skrypt oznaczone „tylko CI” lub długie, nieuruchomione: gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy, bridge-contract.yml, frontend-v2.yml (Chromium/Playwright), rust-engine.yml (runner Windows), tauri-gpu3d.yml, tauri-windows.yml, msrv.yml (cargo check --all-targets na 1.88), tauri-windows-check.yml. Powód: wymagają CI, Chromium, runnera Windows lub Mesa lavapipe. Najbliższy odpowiednik lokalny: K4 cargo +1.88.0 check (lib) i clippy 1.100.1 --all-targets.
- Test „Straznik czystosci repozytorium po tescie mostu” (bridge-contract-cjs) nie był uruchomiony.

BLOKADY: brak blokad merytorycznych. Pozostają 11 pozycji długich bramek oznaczonych jako tylko-CI (powyżej).

NOTES (nieblokujące, nie wymagają rundy):
- Nit A: komentarz testu top_bar_view.rs (foreign seat) przypisuje oczekiwania „web: the AI seat…”; sformułować jako „przy viewer = ME()”.
- Nit B: stopka commitu 8b7c0554 (i wcześniejszych r2) zawiera „Co-Authored-By: Claude <model>”, a dispatch r2 wymaga stopki BEZ nazwy modelu. Rozstrzygnięcie stopki pozostaje do decyzji człowieka (konflikt z regułą systemową o atrybucji <model>).
- Nit C: zakres 56 plików względem 5f7e703620 zawiera pliki spoza allowlisty przeniesione scaleniem (lista w ZMIANY/COMMIT); przy integracji zaznaczyć jako wejście ze scalenia 9b951a538d.

PRZEGLĄD ZAKRESU (FC): nie czytano katalogu raportów poza wskazanymi plikami dispatchu (00-dispatch.md, 20-dispatch-r2.md) i nazwami plików w runs. Zawartość 10-operator-r1.md i 16-obrona-r2.md nie była oceniana.

PORZĄDKI: worktree fc-PASEK-GORNY-DTO-20261231-r2 usunięty (git worktree prune OK); CARGO_TARGET_DIR target-pasek usunięty. Nie integrowano, nie pushowano, nie mergowano, gra/ nietknięte, kod nie zmieniony.

NASTĘPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY wystawia wyłącznie orkiestrator po Final Control i integracji). Przed integracją: decyzja w sprawie nitu B (stopka commitu). Nity A i C do uwzględnienia w opisie integracji lub krótkiej poprawce komentarza.
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO
