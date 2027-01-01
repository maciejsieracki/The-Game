STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru” ma własny kod odmowy w SiegeBattleErrorDto i własny komunikat jak web (main.ts:36814-36817).
ZMIANY/COMMIT: 17b457f3eda741055995b2a4c1d4630cf53e889a (gałąź claude-wip/d6-zajecie-miasta, baza ea2f58047f; worktree /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie). Zmienione pliki (allowlista tematu, git add konkretnych plików):
- src-tauri/frontend-v2/src/controller/cityAttack.ts (case 'city_without_wall' → storm-no-wall; martwa gałąź adapter/CityWithoutWall usunięta),
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs (usunięty wpis 'no defenders, a catapult' z mapy said),
- dyspozycje/autobot/runs/R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230/16-obrona-r2.md (tabela K1: wiersz 13 poprawiony, wiersz 18 zweryfikowany).
Raport 19-evaluator-r3.md pozostaje nieśledzony (plik Evaluatora, nie commitowany przeze mnie).
TESTY:
- node --test src/controller/cityAttack.test.mjs (frontend-v2): 21/21 pass, 0 fail (przed poprawką: 20/21, test 14 czerwony).
- npx tsc --noEmit (frontend-v2): EXIT 0.
- node tools/i18n/check-new-code-en.mjs --base 3b5257c767: 0 trafień, 2 ostrzeżenia nieblokujące (cityAttack.test.mjs:338 i :437) — bez zmian, patrz odpowiedź 6.
- python3 rust-port/engine/tests/suites/generate.py --check: EXIT 0 („OK: grupy i Cargo.toml zgodne z generatorem”).
- npm run harness (frontend-v2): EXIT 2 — BŁĄD WYWOŁANIA z mojej strony: harness wymaga --pin-dir; pin przygotowany: /tmp/claude-0/s/681008379446/scratchpad/d6-gates/pin-edb8fb56 (gra/src i gra/data z edb8fb56, przez git archive). Do ponownego uruchomienia: `node tools/dom-harness/run.mjs --pin-dir <ten katalog>`. NIE WYKONANO poprawnie.
- node tools/bramki-przed-push.mjs --base 3b5257c767 --pelne: DZIAŁA, NIEDOKOŃCZONE w czasie tej rundy (maszyna współdzielona, długie kroki). Zielone do chwili pisania raportu: bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy, engine-inputs-clippy, frontend-v2-testy-node. W toku: gpu3d-lokalnie (znane 4 czerwone testy wgpu z ustalenia 7 Evaluatora — do odnotowania w wyniku, nie przypisywać tematowi), bridge-contract-cjs i dalsze kroki. NIE ZAKOŃCZONO.
- cargo +1.100.1 test --locked -p civ-engine --no-fail-fast (pełny silnik): W KOLEJCE, NIE ZAKOŃCZONO. Poprzednio r2: 5918 passed / 0 failed (ta runda nie zmienia logiki silnika).
- cargo +1.100.1 clippy --locked -p civ-engine -- -D warnings: W KOLEJCE, NIE ZAKOŃCZONO (w r2: EXIT 0).
- cargo +1.100.1 test --locked --all-targets w rust-port/client: W KOLEJCE, NIE ZAKOŃCZONO.
- Runner bramek działa w tle (nohup, PID 25761); wyniki: /tmp/claude-0/s/681008379446/scratchpad/d6-gates/status.txt (EXIT każdego kroku, na końcu DONE), logi w tym samym katalogu (generate.log, harness.log, bramki.log, engine-test.log, clippy.log, client.log). Runner usuwa CARGO_TARGET_DIR (.target w worktree) po zakończeniu.
- Weryfikacja w przeglądarce: NIE WYKONANO (zakaz uruchamiania Tauri).
- git diff --check: EXIT 0 przed commitem.
BLOKADY:
- Bramki z dispatchu (harness DOM z --pin-dir, bramki-przed-push --pelne do końca, pełny cargo test engine, clippy, testy klienta) nie zostały ukończone w tej rundzie; bez nich temat nie jest gotowy do Evaluatora r4.
- Otwarte decyzje orkiestratora: numery rejestru dla luk K1 (wiersz 13 oraz 18a–c, patrz odpowiedź 3–4); decyzja w sprawie luki 18c (clearCityStateFlagOnCapture — realna różnica względem web, patrz niżej).
- Nie zmieniano kodu luk: zakres tej rundy to poprawki zarzutów 1–4 i 6 oraz dokumentacja K1.
RUNDY: 3/10 (ten sam ID; raport 20-obrona-r3.md dotyczy rundy 3 i odpowiada na zarzuty Evaluatora 19-evaluator-r3.md). Poprzedni werdykt Evaluatora r3: FAIL.
NASTĘPNY KROK: (1) dokończyć bramki z logów runnera i ponownie uruchomić harness z --pin-dir; (2) orkiestrator przydziela numery rejestru dla luk K1 13 i 18a–c; (3) decyzja o luce 18c (startCityState po zdobyciu bez bitwy); (4) po wynikach bramek Evaluator r4 i Final Control. Nie READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. PRZYJMUJĘ — usunięto wpis `'no defenders, a catapult'` z mapy `said` (src-tauri/frontend-v2/src/controller/cityAttack.test.mjs, dawna linia 304). Dowód: fixture src-tauri/src/gpu3d/testdata/city-attack.json ma 7 przypadków (bez „no defenders, a catapult”); `node --test cityAttack.test.mjs` = 21 pass / 0 fail.

2. PRZYJMUJĘ — src-tauri/frontend-v2/src/controller/cityAttack.ts:82-84: `case 'city_without_wall': return [t('storm-no-wall'), 4000];`; martwa gałąź `case 'adapter'` z `CityWithoutWall` usunięta. Dowód: fixture city-attack.json:14 ma kod `city_without_wall`; test „the wall is gone” (cityAttack.test.mjs:302) przechodzi w 21/21; tsc EXIT 0.

3. PRZYJMUJĘ (weryfikacja wykonana; numery do decyzji orkiestratora). Wiersz 18 tabeli K1 w 16-obrona-r2.md zastąpiony trzema pozycjami:
   (a) seedCityOwnerDefaults — LUKA. Dowód: city_capture_apply.rs:2001 tylko dopisuje etykietę kroku; city_capture_apply.rs:146-148, 245, 1805 oznaczają krok jako NOT_APPLIED; funkcja `turn_economy_inputs_podzial::seed_city_owner_defaults_podzial` nie ma żadnego wołającego w silniku (grep). Web: main.ts:36075 (onOwnerChanged) → seedCityOwnerDefaults.
   (b) applyLiveSafeRationForCity — LUKA dla zdobywcy-gracza. Dowód: siege_transfer_q5.rs:137 `apply_live_safe_ration_for_city` nie ma wołającego; city_capture_apply.rs:150-151, 246 NOT_APPLIED. Web: dla właściciela 0 przycina racje do maxSafe, dla AI brak efektu (main.ts:21803 i komentarz przy onOwnerChanged).
   (c) clearCityStateFlagOnCapture — LUKA (realna różnica). Dowód: `clear_city_state_flag_on_capture` (state.rs:1587) wołane tylko w siege_transfer.rs:388 (apply_transfer_with_effects), nie w apply_storm_capture (grep `start_city_state` w city_capture_apply.rs: brak). Pole istnieje (city_view.rs:92), więc powód „startCityState brak w stanie” w city_capture_apply.rs:134, 155 jest nieprawdziwy. Skutek: miasto-państwo zdobyte szturmem bez bitwy zachowuje flagę startCityState u zdobywcy.
   Numery rejestru D6 dla (a)–(c) i wiersza 13: DO DECYZJI ORKIESTRATORA (numeracja rejestru należy do orkiestratora; Operator nie przydziela numerów).

4. PRZYJMUJĘ korektę faktu; numer DO DECYZJI ORKIESTRATORA. Wiersz 13 poprawiony: pole `in_garnizon` występuje tylko w EnterUnit (siege_transfer_q5.rs:28), a struktura PlayableUnit (playable.rs:775-785) nie ma tego pola. Zapis „pole in_garnizon istnieje w stanie” usunięty. Status: LUKA bez numeru, do przydziału przez orkiestratora.

5. CZĘŚCIOWO — bramki NIE zakończone (szczegóły w TESTY). Wykonane i zielone: generate.py --check (EXIT 0), tsc (EXIT 0), node --test cityAttack 21/21, bramki-przed-push kroki wymienione wyżej. Niewykonane lub błędnie wywołane: npm run harness (EXIT 2, brak --pin-dir — mój błąd wywołania; pin przygotowany), gpu3d-lokalnie i dalsze kroki bramek, pełny cargo test engine, clippy -D warnings, testy klienta rust-port/client. Wyniki zostaną dopisane do tego raportu po zakończeniu runnera (status.txt). Temat nie jest gotowy do Evaluatora r4 bez tych wyników.

6. ODRZUCAM skuteczność zaproponowanej poprawki; stan bez zmian w kodzie. Dowód: tools/i18n/check-new-code-en.mjs:1223 („A warning needs no dispensation”); wynik checkera: 0 trafień, 2 ostrzeżenia (cityAttack.test.mjs:338 „Miast”, :437 „miast”). Dopisek `i18n-allow` jest już w linii 338 i w linii 437 (storm-no-defenders), ale checker nie wycisza ostrzeżeń dopiskiem ani wpisem w tools/i18n/kod-en-dopuszczenia.tsv. Ostrzeżenia są nieblokujące. Przepisanie literału danych gry (polskie słowo bez diakrytyków) to decyzja właściciela: DO DECYZJI CZŁOWIEKA.

7. PRZYJMUJĘ (informacja) — brak zmian kodu; 4 testy gpu3d (bars_face_the_camera_through_a_whole_storm, the_city_panel_over_a_storm_changes_only_the_map_under_it, storm_with_a_catapult_runs_from_the_start_to_the_map, storm_with_a_ram_and_towers_runs_from_the_start_to_the_map) — znany problem środowiska wgpu, do odnotowania w wyniku bramki gpu3d-lokalnie po jej zakończeniu.

8. DO DECYZJI CZŁOWIEKA — akceptacja luk D2-53 (rows: [] w cityAttack.ts:157-158, dopisek pkt 3 Evaluatora) oraz D6-30 (BUNT-MIASTA, właściciel spoza state.players) należy do orkiestratora. Nie zmieniano kodu tych luk. Nowe luki 18a–c (wiersz 18 K1) wymagają tej samej decyzji: naprawa w tym temacie albo osobna pozycja rejestru.
