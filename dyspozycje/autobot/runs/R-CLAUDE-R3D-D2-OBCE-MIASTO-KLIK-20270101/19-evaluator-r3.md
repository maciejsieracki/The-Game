STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web, a oba przyciski działają jak w web (runda 3: scalenie wip civ3 bez utraty zachowania D2-72).
ZMIANY/COMMIT: ocenione 1c7bfe1f5eb17ee1d9bfc0e0d4fe9d3eb9c28a0b (gałąź claude-wip/d2-obce-miasto; scalenie 22ff00ffbe z origin/rust-port-wip/civ3-claude-20261220 = 9d26067210; baza wip 9d26067210...HEAD).
Zakres względem wip (9d26067210...HEAD), 18 plików:
- poza allowlistą: BRAK. Dotknięte pliki kodu: src-tauri/frontend-v2/src/controller/foreignCityPick.ts (nowy), controller/hexInfoSlot.ts, main.ts, main.mapState.test.mjs; src-tauri/src/gpu3d/foreign_city_pick.rs (nowy), map_click.rs, mod.rs, runtime.rs, state_event.rs, testdata/map-press.json (istniejący plik, zmieniona oczekiwana lista zdarzeń).
- pliki raportów tematu w dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/ (dozwolone).
- poza zakresem (gra/, rust-port/, .github/, package.json, lock, scene.rs, siege_tests.rs, lib.rs): BRAK w diffie względem wip.
- Scalenie zweryfikowane osobno względem obu rodziców: merge vs wip (9d26067210) pokazuje wyłącznie dodatki D2 i zmiany wymagane przez nie (pick(hex), showForeignCityHex, createForeignCityPick); merge vs ea791b90ed pokazuje wyłącznie wkład wip (hexInfoSlot.ts z isBlocked/onDismissSelection/refill, isPostBattleSummaryOpen, refill w renderze). Nie znaleziono utraconej linii po stronie wip ani po stronie D2.
- Pole commit footer: 22ff00ffbe i 1c7bfe1f5e mają Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session (wg reguły atrybucji sesji), a nie linię z dispatchu; patrz BLOKADY.

TESTY (ewaluator, własny świeży worktree na 1c7bfe1f5e, usunięty po biegu):
- git diff --check 9d26067210...HEAD: kod 0.
- node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD: kod 0, 0 trafień blokujących, 3 ostrzeżenia niebloku jące (patrz ustalenie 1).
- cargo fmt --all --check (RUSTUP_TOOLCHAIN=1.100.1, src-tauri): kod 0.
- frontend-v2 npm run typecheck (tsc --noEmit): kod 0.
- frontend-v2 node --test src/ui/hexInfoPanel.test.mjs src/main.mapState.test.mjs: 37 pass, 0 fail, 1 skipped (measurement on demand, istniejący skip).
- frontend-v2 npm run check: kod 0 (verify-port-completeness: src=311, z_odpowiednikiem_w_webie=123, bez_wpisu=0).
- frontend-v2 npm run typecheck:harness: kod 0.
- frontend-v2 npm run harness:i18n: WYNIK PASS, kod 0.
- frontend-v2 npm run harness:i18n:mutate: kod 0; wszystkie mutacje M1..M32 CZERWONE (oczekiwane).
- cargo test --locked --features gpu3d --lib (pełny, pod flock, timeout 900): limit czasu zakończył bieg (RC=124) w trakcie zimnej kompilacji i biegu; przed przerwaniem 514 testów: 451 ok, 0 FAILED, 14 ignored, brak paniki.
- cargo test --locked --features gpu3d --lib -- foreign_city map_click map_block city_pick runtime (pod flock): 94 passed, 0 failed, 3 ignored, kod 0. W tym: click_on_a_visible_foreign_city_without_selection_offers_the_choice, click_on_a_foreign_city_marches_next_to_it, payload_names_the_kind_and_the_camel_case_fields.
- NIE ZMIERZONO przez ewaluatora: cargo clippy (z cechą i bez), bridge_contract (lib.rs nie zmienione), pełne node --test dla 112 plików, tools/bramki-przed-push.mjs (operator podał: szybkie zielone), testy czerwienieją po cofnięciu (brak mutacji Rust), natywna aplikacja i Windows (zakaz/NIE_ZMIERZONO).
- Kryteria końca z dispatchu (rundy 1-3) przeczytane w tabela.md i zgodne z kodem: wiersze 1-5, 8-12 ZROBIONE/bez zmian; wiersz 6 (Informacja) ZROBIONE z RÓŻNICAMI wg tabeli; wiersz 7 (Dyplomacja) BRAK D6-98 (zgodnie z dopiskiem rundy 2).
- Sprawdzenie zgodności z web: web gra/src/main.ts:32613-32623 i :13284-13305 @07d2fbd72 odczytane; warunek "bez zaznaczenia" i wybór "informacja/dyplomacja" odpowiadają portowi (map_click.rs click_order: ForeignCity gdy brak zaznaczenia i brak atakującego; z zaznaczoną jednostką marsz jak dotąd).
- Mgła: test "city in the fog" zachowany; okno dla miasta we mgle się nie otwiera (ClickOrder::Hint przed ForeignCity).
- Zakaz "bez nowych funkcji" (dopisek rundy 3): pick(hex) w hexInfoSlot.ts oceniam jako przywrócenie zachowania D2-72 na scalonej warstwie hexSlot, nie nową funkcję; to zgodne z dopiskiem "zachować obie strony".
- Teksty: brak nowych tekstów PL/EN (locales nietknięte); nowe komentarze i nazwy testów po angielsku, poza ID tematu (patrz ustalenie 1).

BLOKADY:
1. Pełny cargo test nie zakończył się w limicie 900 s (zimna kompilacja i kolejka flock); wynik częściowy 451 ok, 0 FAILED; celowany podzbiór 94 passed. Pełny przebieg lib powinien być powtórzony w CI lub osobnym biegiem.
2. Footer commitów (22ff00ffbe, 1c7bfe1f5e): Co-Authored-By: Claude Haiku 5.5 i Claude-Session zamiast linii z dispatchu. Sprzeczność między regułą atrybucji sesji a dispatchem nie jest rozstrzygana przez ewaluatora; decyzja należy do właściciela (jak wskazał Operator, BLOKADA 3).
3. Operator wskazał bramki długie tylko-CI niewykonane lokalnie (gpu3d-lokalnie, frontend-v2.yml Playwright, tauri-gpu3d, msrv, tauri-windows); ewaluator ich nie uruchamiał.
4. Natywna aplikacja Tauri i Windows: NIE_ZMIERZONO (zakaz z dispatchu).

RUNDY: 3/10 (ten sam ID; FAIL nie wystawiony, więc kolejna runda nie jest wymagana przez ewaluatora).

NASTĘPNY KROK: Obrona (defenseNeeded=true) usuwa ustalenia 1-2 poniżej; potem Final Control. Bez integracji i READY_FOR_DEPLOY poza zakresem ewaluatora.

DEPLOY/PUSH: NIE WYKONANO

USTALENIA (dla Obrony, plik:linia, oczekiwana poprawka):
1. src-tauri/frontend-v2/src/controller/foreignCityPick.ts:3 ; src-tauri/frontend-v2/src/main.mapState.test.mjs:703 ; src-tauri/src/gpu3d/foreign_city_pick.rs:2 — ostrzeżenia KOD-EN (niebloku jące): w nowych komentarzach występuje identyfikator tematu z polskim fragmentem "MIASTO" (wykryte jako "MIAST"). Poprawka: w nowych komentarzach zastąpić ID tematu zapisem angielskim lub skrótem bez polskiego rdzenia (np. "R3D D2-72 round 3"), bez zmiany zachowania; ponownie uruchomić node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD (oczekiwane: 0 warning).
2. src-tauri/frontend-v2/src/controller/hexInfoSlot.ts:45-52 (metoda pick, wywołuje pickAt -> options.onPicked) oraz src-tauri/frontend-v2/src/main.ts (onPicked: setFoundCityTarget przy cityPanel && foundAvailability.available) — PLAUSIBLE, niska waga: "Informacja" przy obcym mieście przechodzi przez tę samą ścieżkę co klik w heks, więc ustawia też cel zakładania miasta, czego web showForeignCityHexContext (gra/src/main.ts:13284-13286, tylko showHexContextPanel) nie robi. Scenariusz: gracz bez miasta, w którym foundAvailability.available jest prawdziwe, a widoczne jest obce miasto; po "Informacja" cel zakładania przeskakuje na heks obcego miasta. Oczekiwana poprawka: pick(hex) nie powinno wołać onPicked (albo onPicked wywołać tylko dla kliknięcia), z testem lub adnotacją w tabela.md; jeśli Obrona uzna scenariusz za nieosiągalny, zapisać to w tabela.md.
