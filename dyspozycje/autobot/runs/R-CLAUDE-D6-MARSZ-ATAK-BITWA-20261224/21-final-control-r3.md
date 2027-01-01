STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 3/5
GOAL: Potwierdzić na stanie d3281a770b5abce12b852aa2b39bd28bddaf813e (gałąź claude-wip/d6-marsz-bitwa, po dołączeniu wip e5fad4d3f) kryteria końca K1-K8 z dispatchu i dopisków rund, rozstrzygnąć zarzuty 1-10 i wydać werdykt FC.

## Metoda
- Świeży worktree: /tmp/claude-0/s/681008379446/scratchpad/fc-ARSZ-ATAK-BITWA-20261224-r3 (detached d3281a770). Baza: merge-base(HEAD, e5fad4d3f) = e5fad4d3f; zakres = 36 plików, wszystkie w allowlistcie (runs/**, bridge.rs, domain/**, tests/**, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts). `gra/`: 0 zmian. `WERSJE`: 0. Logi (*.log) w commitach: 0. commands.ts: wyłącznie typy.
- Zarzuty bez odpowiedzi autora: zgodnie z §3c pkt 2 każdy liczy się jak PRZYJMUJĘ. Poniższe ODDAL oznacza, że zweryfikowany stan repo nie wymaga zmiany w kodzie; NAPRAW oznacza wymaganą zmianę.
- Nie czytałem katalogu raportów poprzednich rund. Czytałem dispatch (00-dispatch.md), artefakt K1 (k1-red-base/run.sh i linię 81 k1_red_base.rs) oraz kod.
- Web: wyłącznie git show 07d2fbd72 (kopia gra/src w /tmp/claude-0/s/681008379446/scratchpad/fc-r3-web-main-07d2.ts).
- Cargo: CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, jawne toolchainy (+1.100.1, +1.88.0). rustup default nie zmieniany. Katalogi docelowe usunięte po bramkach (fc-r3-target-1100, fc-r3-target-188 nie istnieją). Procesy innych tematów (cargo test suite_g04 p6_badania_gracza, pid 2035 i 26971) nie były zatrzymywane.

## Zarzuty (numer = numer zarzutu)

1. Liczby testów frontu: NAPRAW (w raporcie).
   Pomiar: cd src-tauri/frontend-v2 && node --test $(find src tools -name '*.test.mjs' | sort) (85 plików, exit 0, ok. 368 s). Wynik: tests 796, pass 795, fail 0, skipped 1 (main.mapState.test.mjs:674, "on demand"). Żadnego pliku *.test.ts ani *.test.tsx w src i tools. Raport musi podawać te liczby i tę komendę.

2. K8, field_battle.rs nagłówek, pkt 6, 7, 13: NAPRAW (odsyłacze).
   Treść listy jest zgodna z webem. Zweryfikowałem wszystkie wywołania w applyMapBattleOutcome (main.ts:34431-34730: 28, 37, 48-60, 70-84, 92, 133, 139, 178-185, 185 sweepFortCaptures, 192-214 łup, 236-292 zdobycie miasta) oraz applyPostBattleMap (post-battle-map.ts:431-467). Pozycje z listy pokrywają je wszystkie. Port wykonuje spend_attack_mp (odpowiednik spendAttackMpOnLive), więc nie jest brakiem.
   Potwierdzone linie webu: chargeCombatCredibilityPenalties 12251 i wołanie 34458; onBattlefield 33559; formatBattleLootNote 33755; BattleLoot 34617-34628; noteBattleOutcome 34563; battlePowerPointsFromDefeatedEnemy 34487-34490; checkBarbCampDestroyedAt 34612; sweepFortCaptures 34615 (funkcja 16114); applyMilitiaDestroyedCooldown 34569-34578; validateActiveSieges 34744 (funkcja 18019); ownerResourceCap/creditOwnerResourceStock 34640-34644; registerVeteranProgressAfterBattle (post-battle-map.ts:411, wołanie 441); defLossesThisTurn 316 i 453; runPlannedMarchesAtPlayerEndTurn 31684 (wołanie 43718); executePlannedMarchesEndTurn 31562; tryLaunchMarchAttack 31663; applyMarchSegmentInstant 31573; hidePreBattle w onCancel 33560; pickStackLeader gra/src/game/stack-leader.ts:28 (zakres 35-40 poprawny); combatAnchorFor stack-leader.ts:53 poprawny.
   Błędne odsyłacze (każdy zweryfikowany):
   - linia 31: "preBattlePlaceInfo" -> w pinie funkcja nazywa się fieldBattlePlaceInfo (main.ts:10812).
   - linia 48: game/fort-territory.ts:331-349 -> applyFortCaptureByOccupation w pinie zaczyna się w linii 360 i kończy w 381 (331-349 to interfejs FortCaptureUnit).
   - linia 77: playable.rs:746-756 -> to pola population/culture miasta. PlayableUnit zaczyna się w playable.rs:764; brak pola fortified potwierdzony.
   - linia 87: bridge.rs:1439 -> odmowa StartSiegeStorm przy oknie jest w gałęzi siege_battle_on_game, bridge.rs:1464 (ensure_no_field_battle).
   - linia 87: playable.rs:2213 -> clear_selection to playable.rs:2316, strażnik okna w 2318.
   Pkt 13 zweryfikowany: advance_turn nie przetwarza planned_marches (brak odwołań do marszu w ciele advance_turn; poza clear/init nie ma innego przetwarzania w domain/).

3. Dowód K1 czerwony na bazie: ODDAL.
   Reprodukcja: bash dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/k1-red-base/run.sh <worktree> <katalog roboczy poza repo> (git archive 59b222ed, tylko dopisek [[test]] do kopii Cargo.toml). Wynik u mnie: CARGO_EXIT=101, test k1_red_arrival_at_distance_1_clears_march_plan FAILED, panicked at tests/k1_red_base.rs:81 "K1: plan with force cleared on attack arrival". Czerwień dotyczy asercji, nie kompilacji. Połowa K1 (otwarcie bitwy) niemierzalna na bazie: brak API pola bitwy, z powodem zapisanym w run.sh.

4. Bramki bez dowodu: ODDAL (dowód dostarczony w tej rundzie). Wyniki podane w sekcji TESTY.

5. Kolejność komend w EngineCommand i RUST_COMMAND_KINDS: ODDAL.
   Lista wariantów EngineCommand w bazie e5fad4d3f jest prefiksem listy w HEAD. Dołączone na końcu: ResolveFieldBattle, CancelFieldBattle. RUST_COMMAND_KINDS (bridgeTypes.typetest.ts:91-118): resolve_field_battle i cancel_field_battle dopisane na końcu, _TwentyEightKinds = 28. typecheck zielony.

6. Test blokady select_unit w oknie bitwy: ODDAL.
   p6_marsz_bitwa.rs:307-337 (k5_during_battle_move_and_end_turn_are_rejected) sprawdza select_unit -> FieldBattleInProgress i brak zmiany stanu. Test przechodzi.

7. Test K1 przez EngineCommand::MoveUnit (bridge_contract.rs): NAPRAW (drobne).
   Test pozytywny istnieje: field_battle_bridge_answers_with_state_and_outcome (bridge_contract.rs:2278-2374). Komenda MoveUnit z atakiem otwiera okno (fieldBattle, canRetreat=true), ResolveFieldBattle zamyka je i zwiększa fieldBattlesResolved. Negatywny przypadek przez most: move_unit_segment_ending_two_hexes_from_target_opens_no_window_through_the_bridge. Brakuje jednak asercji, że plan marszu został skasowany (force) w ścieżce mostu. Ta asercja istnieje tylko w testach silnika (k1_target_in_reach_after_march_opens_battle_and_clears_plan). Wymagana jedna asercja planned_marches.is_empty() w teście mostu.

8. FieldBattleStateFieldsDto addytywny, niepodpięty do typu stanu frontu: ODDAL (z notą).
   Zarzut zgodny z faktami: bridgeTypes.ts:477 definiuje FieldBattleStateFieldsDto, typetest.ts go używa, żaden typ stanu frontu go nie zawiera. K2 wymaga danych bitwy w odpowiedzi mostu, addytywnie. Podpięcie do stanu to praca UI (część B). Nota: nie ma to wpływu na bramki.

9. tests/suites/generate.py: ODDAL (usunięte w a213ec337).
   generate.py ma ten sam blob co baza (7a5edf1e8). test_generate.py: 7 testów OK. generate.py --check: OK. Sprawdzenie K3 przeniesione do rust-port/engine/tests/p6_marsz_bitwa_vectors_check.py (OK). Nota: skrypt ręczny, nie jest w żadnej bramce; zalecany wpis do CI przy integracji.

10. Bramka i18n-kod-en: NAPRAW (nieblokujące).
   Bramka zielona: rc=0, new-code-en: 0 hit(s), 37 warning(s). Z 37 ostrzeżeń:
   - 31 dotyczy identyfikatora tematu R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 w komentarzach (ODDAL: identyfikator procesu, nie polskie słowo w kodzie).
   - 6 jest realnych: field_battle.rs:24 (komentarz, słowo RuchJednostka), field_battle.rs:109, 280, 290, 626 (istniejący identyfikator ruch_jednostka_of), p6_marsz_bitwa_gen.mjs:204 (literał 'Jednostka', klucz danych gry, bez // i18n-allow).
   Do naprawy: i18n-allow z powodem przy gen.mjs:204, komentarz w field_battle.rs:24 po angielsku, a dla identyfikatorów istniejącego API wpis w tools/i18n/kod-en-dopuszczenia.tsv z powodem.

## TESTY (stan d3281a770, wszystko na dołączonym wip e5fad4d3f)
- node tools/bramki-przed-push.mjs --base e5fad4d3f: rc=0 (log: /tmp/claude-0/s/681008379446/scratchpad/fc-r3-logs/bramki-quick.log). Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine (cargo test --locked --test bridge_contract, domyślny toolchain stable 1.97.0), frontend-v2-szybkie (typecheck = tsc --noEmit, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Skrypt sam zgłasza długie bramki jako NIE URUCHOMIONO.
- cargo +1.100.1 test --locked --no-fail-fast (rust-port/engine): rc=0, 53 binarki, 5801 passed, 0 failed, 8 ignored. p6_marsz_bitwa: 27/27 ok.
- cargo +1.100.1 fmt --all -- --check (engine): rc=0.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine): rc=0, 0 ostrzeżeń.
- cargo +1.100.1 test --locked --no-fail-fast (rust-port/client): rc=0, 10 binarek, 293 passed, 0 failed.
- cargo +1.100.1 fmt --all -- --check (client): rc=0.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (client): rc=0, 0 ostrzeżeń.
- cargo +1.88.0 check --locked --all-targets (engine): rc=0.
- cargo +1.88.0 check --locked --all-targets (client): rc=0.
- cargo +1.88.0 check --locked --lib (src-tauri): rc=0.
- node --test (frontend, 85 plików): 796 / 795 pass / 0 fail / 1 skipped (zarzut 1).
- i18n-kod-en (pełna komenda z gate): rc=0, 0 hit, 37 warning (zarzut 10).
- K3: node rust-port/engine/tests/p6_marsz_bitwa_gen.mjs <pin>/gra/src src-tauri/frontend-v2 > regen.json; cmp z tests/p6_marsz_bitwa_vectors/k3.json: identyczne (bajt w bajt). generate.py --check: OK. test_generate.py: 7/7 OK. p6_marsz_bitwa_vectors_check.py: OK.
- K1 czerwień na bazie: run.sh, CARGO_EXIT=101 na asercji k1_red_base.rs:81 (zarzut 3).

NIE URUCHOMIONO (CI, z powodem):
- frontend-v2-testy-node (długa, --pelne): pokryte node --test z sekcji wyżej (ta sama lista plików, bez check-frontend-ci-paths.test.mjs, który działa w frontend-ci-sciezki-testy).
- bridge-contract-cjs: tests/bridge_contract.cjs kompiluje probe powłoki Tauri, ok. 20 min, tylko CI.
- src-tauri-clippy: wymaga bibliotek GTK/WebKit i src-tauri/frontend-v2/dist, tylko CI.
- frontend-v2.yml: Playwright/Chromium, tylko CI.
- rust-engine.yml (Windows), tauri-windows.yml, tauri-windows-check.yml, tauri-gpu3d.yml: runnery Windows i GPU, tylko CI.
- view-model, i18n, renderer (clippy, testy, MSRV): nie wybrane przez plan bramek dla tego diffu; view-model zależy tylko od serde (Cargo.toml), więc zmiany silnika go nie dotykają.
- engine test --all-targets (benche, przykłady): kompilacja objęta clippy --all-targets; benchy nie uruchamiane.

## Tabela kryteriów końca (K1-K8 z dispatchu i dopisków)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 marsz z atakiem w zasięgu 1 otwiera okno i kasuje plan z force; cel nieistniejący/niewidoczny/dalej niż 1 nie otwiera; osobny test na przypadek | cargo +1.100.1 test (engine): p6_marsz_bitwa::k1_* 6/6 ok (hidden_target, visible_target, target_in_reach_clears_plan, farther_than_1, segment_two_hexes, nonexistent). Przez most: field_battle_bridge_answers_with_state_and_outcome ok, move_unit_segment_ending_two_hexes_... ok. p4_1h cel_wroga_w_zasiegu ok. | spełnione, z zastrzeżeniem zarzutu 7 (brak asercji planu w teście mostu) |
| K1 test czerwony na bazie | run.sh: CARGO_EXIT=101, FAILED na k1_red_base.rs:81 | spełnione (połowa "bitwa się otwiera" niemierzalna na bazie: brak API, z powodem w run.sh) |
| K2 składy, kotwica, odmowa zaokrętowanej (jeśli port ma pole), teren, premia struktury; dane bitwy w odpowiedzi mostu addytywnie | p6 k2_* 7/7 ok; bridge additive test (FieldBattleStateFieldsDto, JSON) ok; combat_anchor, terrain, field_structure_bonus_pct czytane w kodzie | spełnione. Odmowa zaokrętowanej: niemierzalna, bo PlayableUnit nie ma pola embarked (warunek "jeśli stan portu to pole ma" nie zachodzi; udokumentowane w nagłówku pkt 2) |
| K3 komenda mostu rozstrzyga bitwę automatycznie; ziarno w stanie i sejwie; wektory z generatora pinu | p6 k3_* 8/8 ok (w tym k3_save_load_round_trip_keeps_battle_counter_and_positions, k3_resolution_matches_pinned_web_vectors); regeneracja k3.json bajt w bajt identyczna | spełnione |
| K4 rezygnacja z okna: skutek jak w webie, przypięty testem | p6 k4_* 2/2 ok (k4_cancel_closes_window_without_state_change, k4_without_window_cancel_and_resolve_are_rejected); web onCancel = hidePreBattle (main.ts:33560), bez zmiany stanu; port cancel_field_battle (field_battle.rs:370) zdejmuje tylko okno | spełnione |
| K5 co wolno, gdy bitwa czeka (koniec tury, ruchy, zapis); zapis jak web | p6 k5_* 3/3 ok (move/end turn/select/advance odrzucone bez zmiany stanu; setters odrzucone; save z oknem nie zawiera bitwy); web: okno modalne (ui/preBattle.ts:268) | spełnione |
| K6 brak wojny: odmowa z kodem, bez zmiany stanu; declare_war nietknięte | p6 k6_no_war_refuses_without_state_change ok; bridge move_with_attack_without_war_has_war_consent_required_code ok; kod war_consent_required w Rust (bridge.rs:916) i TS (commands.ts); declare_war nie zmieniane w diffie | spełnione |
| K7 test p4_1h przypinający lukę zmieniony z uzasadnieniem webu; bridge_contract i typy zgodne; tsc --noEmit zielone | p4_1h_move_q6: wszystkie testy ok (w tym cel_wrog_ukryty_przy_rozkazie_jest_odrzucany, zgodny z web main.ts:31248-31251); bridge_contract ok; npm run typecheck (tsc --noEmit) zielone w frontend-v2-szybkie | spełnione |
| K8 jawna lista skutków webu bez odpowiednika w porcie, z linią webu, bez cichych wartości domyślnych | Treść: pełna względem wywołań applyMapBattleOutcome i applyPostBattleMap (sprawdzone wszystkie). Odsyłacze: 5 błędnych (zarzut 2) | niespełnione w odsyłaczach (NAPRAW); treść spełniona |
| Kryterium dopisku: kod po angielsku (i18n-kod-en) | rc=0, 0 hit; 6 realnych ostrzeżeń (zarzut 10) | spełnione (blok), NAPRAW (ostrzeżenia) |
| Kryterium dopisku: LAS jako nakładka (bez Forest w nowym kodzie) | grep Forest w dodanych liniach kodu topicu: 0 | spełnione |
| Kryterium dopisku: toolchain jawny, bez rustup default | użyto +1.100.1, +1.88.0, +stable; rustup default nietknięte | spełnione |
| Kryterium dopisku: procesy tylko własne, bez pkill po nazwie | żadnego kill w runnerze FC | spełnione |
| Reguły stałe: gra/ nietknięte, bez logów w commitach, bez WERSJE | gra/: 0; *.log w diffie: 0; WERSJE: 0 | spełnione |

## BLOKADY
Brak blokad. Nic nie wymaga decyzji człowieka. Pozycje niemierzalne (z powodem): połowa K1 na bazie (brak API bitwy); odmowa zaokrętowanej w K2 (brak pola w PlayableUnit); długie bramki CI (bridge-contract-cjs, src-tauri-clippy, frontend-v2.yml, runnery Windows i GPU).

## Ustalenia do naprawy (defenseNeeded=true)
1. field_battle.rs:31: "preBattlePlaceInfo" -> fieldBattlePlaceInfo (main.ts:10812).
2. field_battle.rs:48: game/fort-territory.ts:331-349 -> applyFortCaptureByOccupation, game/fort-territory.ts:360-381.
3. field_battle.rs:77: playable.rs:746-756 -> PlayableUnit od playable.rs:764 (brak pola fortified).
4. field_battle.rs:87: bridge.rs:1439 -> bridge.rs:1464; playable.rs:2213 -> playable.rs:2316 (strażnik 2318).
5. rust-port/engine/tests/bridge_contract.rs, test field_battle_bridge_answers_with_state_and_outcome (2278-2374): dodać asercję, że planned_marches jest puste po MoveUnit przez most (K1 "kasuje plan z force").
6. rust-port/engine/tests/p6_marsz_bitwa_gen.mjs:204: literał 'Jednostka' dopisać `// i18n-allow: <powód>`.
7. rust-port/engine/src/domain/field_battle.rs:24: komentarz (RuchJednostka) przepisać po angielsku; linie 109, 280, 290, 626 (ruch_jednostka_of): dopuszczenie w tools/i18n/kod-en-dopuszczenia.tsv z powodem albo przez i18n-allow.
8. Raport obrony: liczby testów frontu 796 / 795 zielonych / 0 czerwonych / 1 pominięty (on demand), komenda node --test na 85 plikach.

## Werdykt zarzutów
1 NAPRAW (raport) | 2 NAPRAW (odsyłacze) | 3 ODDAL | 4 ODDAL | 5 ODDAL | 6 ODDAL | 7 NAPRAW (drobne) | 8 ODDAL (nota) | 9 ODDAL (nota: skrypt ręczny, zalecany wpis do CI) | 10 NAPRAW (nieblokujące; 31 trafień identyfikatora tematu ODDAL)

## Werdykt FC
PASS-WITH-NOTES. Brak realnej wady zachowania: wszystkie testy kryteriów przechodzą, bramki zielone, K3 wektory z generatora, K1 czerwony na bazie potwierdzony. Wymagana kolejna runda (obrona r4) tylko dla punktów 1-8 powyżej: wyłącznie komentarze, odsyłacze, jedna asercja testowa i i18n-allow/dopuszczenia, bez zmiany zachowania silnika. Po poprawce FC r4 na tym samym ID.

## Notatki do integracji (nieblokujące)
- Sprawdzenie wektorów K3 (p6_marsz_bitwa_vectors_check.py) jest ręczne; nie jest w żadnej bramce. Zalecane dodanie do CI.
- W raporcie rundy 3 nie wolno podawać liczby testów frontu innej niż 796 / 795 / 0 / 1.

NASTĘPNY KROK: obrona r4 (punkty 1-8 powyżej, ten sam ID i gałąź claude-wip/d6-marsz-bitwa), następnie Operator/Evaluator/FC r4. Integracja i deploy wyłącznie po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

RUNDY: 3/5 (FC r3). Ten raport nie zmienia kodu i nie commituje; worktree tematu nie został zmieniony poza tym plikiem raportu.
