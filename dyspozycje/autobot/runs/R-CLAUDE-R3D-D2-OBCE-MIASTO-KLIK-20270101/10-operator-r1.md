STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (D2-72)
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web i oba przyciski działają jak w web.

ZMIANY/COMMIT: commit 251afff86690e26cf48f27a27e98d2d54bcb1728 na gałęzi claude-wip/d2-obce-miasto (baza 92c0d6b7c6, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-72). Pliki (allowlista):
- src-tauri/src/gpu3d/map_click.rs: ClickOrder::ForeignCity, ClickEffect::ForeignCity; click_order: widoczne obce miasto, brak zaznaczenia i brak ataku -> ForeignCity (wcześniej `selected?` dawał None). Test nowy + dostosowane dwa testy (patrz niżej).
- src-tauri/src/gpu3d/foreign_city_pick.rs (nowy): zdarzenie map3d://foreign-city-pick, ForeignCityPick, ToMain Open/Close, test serializacji.
- src-tauri/src/gpu3d/runtime.rs: ClickEffect::ForeignCity otwiera wspólną bramkę CityPickGate i wysyła Open; cancel_city_pick wysyła Close tylko dla okna, które jest otwarte (pole city_pick_foreign); send_to_main traktuje Open jak CityPick.
- src-tauri/src/gpu3d/state_event.rs, src-tauri/src/gpu3d/mod.rs: wariant MainEvent::ForeignCityPick, moduł.
- src-tauri/src/gpu3d/testdata/map-press.json: wpis „a foreign city” -> events [press, openForeignCity] (poprzednio [press]).
- src-tauri/frontend-v2/src/controller/foreignCityPick.ts (nowy): podpina istniejący ui/cityForeignPick.ts; onCancel/Esc/klik obok -> close(true).
- src-tauri/frontend-v2/src/main.ts: createForeignCityPick, foreignCityPick w isCityPickOpen, dismissSelection i wszystkich miejscach zamykania wyboru miasta.
- src-tauri/frontend-v2/src/main.mapState.test.mjs: gałąź openForeignCity (zdarzenie, odczyty, .civ-cfp, zamknięcie).
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/tabela.md (kryterium 1).
Plik tego raportu (10-operator-r1.md) nie jest w commicie.
Nie tknięto gra/, rust-port/, .github/, lib.rs, siege_tests.rs, locales (teksty cfp-* już istnieją w PL i EN).

TESTY:
- PRZED: nie mierzono osobno pełnego zestawu. Zestaw po zmianie: 501 testów (487 passed, 0 failed, 14 ignored), czyli 499 przed zmianą + 2 nowe testy.
- Po zmianie, cargo test --features gpu3d --lib (CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, RUSTUP_TOOLCHAIN=1.100.1, pod flock): 487 passed, 0 failed, 14 ignored (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/cargo-test-r2-full.log). Nowe: click_on_a_visible_foreign_city_without_selection_offers_the_choice, payload_names_the_kind_and_the_camel_case_fields.
- Mutacja (kryterium 2): cofnięcie gałęzi ForeignCity na `return None;` -> click_on_a_visible_foreign_city_without_selection_offers_the_choice FAILED (1 failed). Plik przywrócony, sha identyczny z commitem (log: cargo-mutation-r1.log).
- Pierwsza pełna runda (przed poprawką): 3 czerwone (every_press_on_the_map..., only_an_empty_own_city..., siege_tests::a_storm_closes_the_choice_city_or_unit). Przyczyna: cancel wysyłał oba Close. Naprawione w runtime.rs (city_pick_foreign), nie w siege_tests.rs.
- cargo clippy --features gpu3d --all-targets -- -D warnings: EXIT 0.
- cargo clippy --all-targets -- -D warnings (bez cechy): EXIT 0.
- cargo fmt --check: EXIT 0. git diff --check (baza..HEAD): czysto.
- frontend-v2: npm run typecheck EXIT 0; npm run check EXIT 0; npm run harness:i18n: WYNIK PASS; npm run typecheck:harness EXIT 0; npm run harness:i18n:mutate EXIT 0 (czerwone mutacje oznaczone jako oczekiwane).
- node --test src/main.mapState.test.mjs: 23 pass, 0 fail (po dopisaniu gałęzi foreign city). W serii z cityPick.test.mjs przed poprawką jedyny czerwony był ten test (46), cityPick.test.mjs przeszedł.
- node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD: 0 blokad (2 ostrzeżenia niebloku: słowo „MIAST” w identyfikatorze R-CLAUDE-...-OBCE-MIASTO-KLIK w komentarzu nagłówkowym, jak w innych plikach gpu3d).
- node tools/bramki-przed-push.mjs (pod flock): WYNIK „szybkie bramki zielone”, exit 0: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-repin-render3, frontend-v2-testy-node, frontend-ci-sciezki-testy, testdata-gen-testy. NIE URUCHOMIONO (długie lub tylko CI): gpu3d-lokalnie, bridge-contract-cjs, src-tauri-clippy (clippy zrobione ręcznie jak wyżej), bridge-contract.yml, frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Pełnego zielonego zestawu NIE MA.
- bridge_contract: nie uruchomiono, bo lib.rs się nie zmienił (wymóg dispatchu dotyczy tylko zmiany lib.rs).
- Natywna aplikacja Tauri: nie uruchamiano (zakaz). Windows: NIE_ZMIERZONO.
- Próbne scalenia (kryterium z dispatchu): claude-wip/d2-weteran (D2-71) scala się z HEAD bez konfliktu (git merge-tree, exit 0). D2-96, D2-13, D2-11: brak lokalnej gałęzi w tym repo -> NIE_ZMIERZONO.
- Dodatkowo: node_modules worktree to symlink do scratchpad/fe/node_modules (ignorowany w git). .target po bramkach usunięty.

Zgodność z webem (tabela.md, wiersze 1-12):
- ZROBIONE: wywołanie okna przy kliku (web main.ts:32664 -> :13289), okno ui/cityForeignPick.ts podpięte, Esc/klik obok/Anuluj zamykają (onCancel), zamknięcie klikiem na mapę, miasto we mgle bez okna (web hint_city_not_visible), z zaznaczoną jednostką bez zmian, diplomacyAvailable=true (port nie ma barbarzyńców), nazwa cywilizacji.
- BRAK (kryterium 1 i „oba przyciski działają jak w web” NIE spełnione):
  (a) Informacja: web showForeignCityHexContext -> showHexContextPanel (main.ts:13284, :13688). Port nie ma otwieracza panelu heksu/miasta w main. Przycisk tylko zamyka okno (onInfo: close(true), komentarz MISSING).
  (b) Dyplomacja: web openDiplomacyAudience (main.ts:25326, wywołanie :13302). Port: showDiplomacyAudience (ui/diplomacyAudience.ts:2473) nie ma wywołującego; diplomacyPanel.ts:416 wymaga onOpenAudience, którego nikt nie dostarcza. Przycisk tylko zamyka okno.
- Rozbieżność do rozstrzygnięcia (nie zmieniano): kryterium 2 pisze „miasto we mgle nic nie zdradza”, ale web w hint_city_not_visible (main.ts:32631, „cel niewidoczny”) pokazuje nazwę miasta, a port robi to samo (Hint::city_hidden). Okno się nie otwiera, więc dla miasta we mgle okno nic nie zdradza; podpowiedź zostaje jak w webie.
- Native/Windows: NIE_ZMIERZONO.

BLOKADY:
1. Brak celu dla przycisków Informacja i Dyplomacja w porcie (BRAK, wiersze 6-7 tabela.md). Wymaga osobnej pozycji (panel heksu/miasta w main; otwieracz audiencji dyplomatycznej) albo decyzji właściciela, czy temat zamyka się częściowo.
2. Pełna bramka (gpu3d-lokalnie, bridge-contract, src-tauri-clippy w bramkach, CI-only) nie uruchomiona; clippy zrobione ręcznie.
3. Brak testu JS samego okna cityForeignPick (przyciski, Esc): pokryty tylko w main.mapState (otwarcie/zamknięcie, .civ-cfp), nie testem przycisków.
4. Rozbieżność „miasto we mgle” (patrz wyżej).
5. Dotknięte istniejące testy (adaptacja, nie osłabienie, asercje bez zmian):
   - map_click.rs click_on_a_foreign_city_marches_next_to_it: po refuses(OSTIA, "nothing selected") dodano close_foreign_pick() (okno wyboru teraz się otwiera);
   - map_click.rs only_an_empty_own_city_opens_the_panel: dodano close_foreign_pick() po click(OSTIA);
   - testdata/map-press.json „a foreign city”: events [press] -> [press, openForeignCity] (stara oczekiwana lista była częścią błędu);
   - main.mapState.test.mjs: dopisane gałęzie (addytywne).
   Nowy helper Window::close_foreign_pick i mapowanie nazwy openForeignCity w map_click.rs.

NASTĘPNY KROK: Operator -> Evaluator. Decyzja dla Evaluatora/właściciela: (1) czy D2-72 zamknąć częściowo (okno + zamknięcie, bez przycisków Informacja/Dyplomacja) i założyć pozycje na panel heksu i audiencję dyplomatyczną, czy (2) wstrzymać temat do czasu ich powstania. Przed Final Control: pełna bramka CI (gpu3d-lokalnie, bridge-contract) i ocena rozbieżności dot. mgły.

RUNDY: 1/10 (ID bez zmian, od rundy 6 Sonnet medium zgodnie z dispatchem).
DEPLOY/PUSH: NIE WYKONANO
