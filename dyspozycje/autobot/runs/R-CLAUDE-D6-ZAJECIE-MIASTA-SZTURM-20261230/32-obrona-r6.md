STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru” ma własny kod odmowy w SiegeBattleErrorDto. Ta runda: trzy zarzuty z 31-evaluator-r6.md.

ZMIANY/COMMIT: baza 27b507e55259547d067f5b133ff9e1effc05e30d. SHA commita tej rundy jest w polu commit wyniku.
- rust-port/engine/src/domain/city_capture_apply.rs: ścieżka bez bitwy nie wykonuje wejścia po bitwie (CaptureEntry);
- rust-port/engine/tests/p6_k5loop_wiring_b.rs: test capture_without_defenders_spends_movement_per_unit;
- dyspozycje/.../16-obrona-r2.md: tabela K1 (wiersze 6, 8, 10, 16, 17, nowe 26-28);
- dyspozycje/.../31-evaluator-r6.md (dodany bez zmian), 32-obrona-r6.md (ten raport).
gra/ bez zmian.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ. Web: syncStackRuchLeft jest tylko w moveAtkRosterOntoBattleHex (post-battle-map.ts:377), a applyCityCaptureAfterBattle robi ruchLeft - 1 każdej jednostce osobno. Poprawka: apply_storm_capture (ścieżka po bitwie, sygnatura i zachowanie bez zmian) i apply_capture_without_battle wołają wspólną apply_capture_to_map z CaptureEntry::AfterBattle albo CaptureEntry::WithoutBattle; bez bitwy enter_city_hex_after_atk_win nie jest wykonywane, pozycję i ruch robi istniejąca pętla garnizonu. Test przez most (ruch 3 i 1): na kodzie sprzed poprawki (chwilowo przywrócone AfterBattle) FAILED, „movement of unit 7001, left: MovementPoints(0.0), right: MovementPoints(2.0)”; po poprawce ok (ruch 2 i 0, obie jednostki na heksie miasta). Wiersz 6 tabeli K1 poprawiony.

2. PRZYJMUJĘ. Wiersze 10 i 16 zawężone. Nowe wiersze LUKA: 26 wonderGateOk (decyzja D-ZMB-4), 27 naukaPool i spichlerz (D-ZMA-4), 28 shouldShowPlayerTriumphCityStateUnification (D-ZMA-4; czwarta pozycja notApplied tego samego rodzaju, znaleziona przy przeglądzie, której zarzut nie wymienia). W rejestrze D6 na origin/rust-port-wip/civ3-claude-20261220 (4cdff8dbfb) nie znalazłem pozycji dla tych luk. Prośba do działu o wpis (dla wonderGateOk pokrewne D6-32 i D6-49). Numerów nie nadaję.

3. PRZYJMUJĘ. git show 07d2fbd72:gra/src/main.ts: settleWonderTransfer(wonderWatchCapture) w linii 36089, endMapSiege(city.id) w 36220, runCapitalCapturePlunder w 36221. Poprawione w 16-obrona-r2.md (wiersze 17, 8, 16).

TESTY (worktree tematu, toolchain 1.100.1, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, debug=0, CARGO_BUILD_JOBS=2; .target usunięty; logi w /tmp/claude-0/s/681008379446/scratchpad/d6-gates-obrona-r6/):
- cargo fmt -- --check (rust-port/engine): EXIT 0.
- cargo clippy --locked --all-targets -- -D warnings (rust-port/engine): EXIT 0.
- cargo test --locked --no-fail-fast (rust-port/engine, pełny): EXIT 0; 5919 passed, 0 failed, 8 ignored (przed: 5918/0/8 wg 30-operator-r6.md; różnica to nowy test).
- git diff --check (bez dyspozycje/): EXIT 0.
- Nie uruchamiane w tej rundzie: testy frontendu, harness DOM, gpu3d, rust-port/client, clippy src-tauri, bramki-przed-push, weryfikacja w przeglądarce. Frontend i src-tauri nie zmieniły się w tej rundzie.

BLOKADY:
- Bez nowych. Znane z 30-operator-r6.md (4 testy wgpu w gpu3d bez GPU, 6 różnic harnessu DOM) nie były mierzone ponownie.
- Uwaga Evaluatora poza zakresem: ai_turn_attack.rs:598 i ai_auto_siege.rs:382 nadal wołają apply_storm_capture (ścieżka po bitwie). Czy wejścia AI do pustego miasta mają przez to zbędne minimum ruchu, nie mierzyłem; do rejestru, jeśli dział potwierdzi.
- Stopka commita: Co-Authored-By wskazuje Claude Sonnet 5.6 (model, który wykonał rundę, zgodnie z instrukcją atrybucji sesji), a nie Claude Haiku 5.5 z treści zlecenia.

RUNDY: 6/10.
NASTĘPNY KROK: Evaluator, potem Final Control, ten sam ID; orkiestrator: wpisy do rejestru dla wierszy 26-28 i pola foundedByOwner (wiersz 21).
DEPLOY/PUSH: NIE WYKONANO
