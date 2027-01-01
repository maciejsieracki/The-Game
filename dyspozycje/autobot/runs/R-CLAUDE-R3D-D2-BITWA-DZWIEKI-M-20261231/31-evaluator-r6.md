# EVALUATOR — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, runda 6/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (D2-81)
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.
ZMIANY/COMMIT: oceniany 9dff480385f6c2a172ead06a07d9116c067b514a, zakres względem bazy 514eb8103 (dopisek rundy 5). 31 plików, wszystkie w allowliście (testdata/battle-keys.json leży w src-tauri/src/gpu3d/**). gra/, Cargo.toml, rust-port/**, .github/ i src-tauri/src/lib.rs bez zmian. Kodu nie poprawiano i nie commitowano.

TESTY (własny świeży worktree, RUSTUP_TOOLCHAIN=1.100.1):
- cargo test --features gpu3d --lib: 426 passed, 0 failed, 14 ignored.
- clippy --all-targets -D warnings z cechą gpu3d i bez: exit 0. cargo fmt --check: exit 0.
- node --test (wszystkie *.test.mjs frontend-v2): 970, pass 963, fail 0, skipped 7.
- tsc, npm run check, harness:i18n, typecheck:harness: exit 0.
- node tools/bramki-przed-push.mjs: exit 0 (szybkie bramki; długie i tylko-CI nieuruchomione).
- check-new-code-en --base 514eb8103: 0 trafień. git diff --check: exit 0.
- Mutacja 1 (tick_frame bez take_audio): battle_end_reaches_main_as_a_sound czerwony. Przywrócone z kopii.
- Mutacja 2 (usunięte wywołanie attachBattleAudio w main.ts): main*.test.mjs + battleAudio.test.mjs 206/206 pass, czyli NIE czerwienieje (ustalenie 3).
- Sonda na prawdziwym controller/battleAudio.ts z atrapą (klik w main przed bitwą, BATTLE true, 7 zdarzeń dźwięku, bez gestu w trakcie bitwy): utworzonych kontekstów audio 0 (ustalenie 1).
- Próbne scalenie: claude-wip/d2-klawisze-zapisu czysto. origin/rust-port-wip/claude-d2-podpowiedzi-fc: konflikt w battlePanels/page.ts, który występuje także z samą bazą 514eb8103, więc nie pochodzi z tematu.
- Liczby operatora (426; 970/963/7) zgodne.
- Niezmierzone: harness:i18n:mutate (osobno), odsłuch, natywne okno, rust-testy-po-lint (znana czerwień bazy). bridge_contract zbędny (lib.rs bez zmian).

USTALENIA

1. (krytyczne) src-tauri/frontend-v2/src/controller/battleAudio.ts:117-143: w domyślnym układzie bitwa i tło są nieme.
   - BattleAudio powstaje dopiero przy map3d://battle = true, a AudioContext tylko w onGesture (gest w oknie main w trakcie bitwy) albo przy M. Zdarzenia dźwięku kontekstu nie tworzą (sfxOff przy ac === null).
   - Gracz gra bitwę w oknie map3d i w oknie paneli (Target::SeparateWindow, gpu3d/mod.rs), więc gest w main zwykle nie pada. Klik w main przed bitwą (np. przycisk szturmu) nic nie daje, bo audio === null.
   - Z okna 3D dźwięk można dziś włączyć tylko dwukrotnym M (pierwsze wycisza, drugie włącza).
   - Web startuje dźwięk przy pierwszym kliknięciu lub klawiszu W BITWIE (battleScene.ts:10991-10994, :3523-3524), więc web rozstrzyga sprawę i nie jest to decyzja właściciela.
   - Argument obrony rundy 5 (zdarzenie z Rusta nie nada aktywacji dokumentowi main) nie dotyczy tej przyczyny: brakuje samego utworzenia kontekstu, a main ma już aktywację z wcześniejszych kliknięć.
   - Poprawka: gest z okna 3D i z paneli w otwartej bitwie (pointerdown/keydown) przekazać z src-tauri/src/gpu3d jako BattleAudioEvent (np. Gesture) i w kontrolerze wywołać audio.onGesture(). Dać test przez pętlę okna i test frontu bez żadnego gestu w main; oba czerwone po cofnięciu. Czy WebView2 uzna wcześniejszą aktywację main: NIE_ZMIERZONO, wpisać.

2. (ważne) dyspozycje/.../tabela-dzwieki.md, wiersz 3: fałszywa teza. Zapis „Jeśli w main nie było gestu przed bitwą...” sugeruje, że wcześniejszy gest wystarcza, a sonda pokazuje, że nie wystarcza (potrzebny gest w main w trakcie bitwy). Poprawka: po naprawie ustalenia 1 opisać faktyczną ścieżkę gestu i poprawić status.

3. (ważne) src-tauri/frontend-v2/src/main.ts:387 (attachBattleAudio(tauriTransport)): jedyne produkcyjne podłączenie nie ma testu. Po usunięciu linii 206/206 testów przechodzi. Kryterium 5 i dopisek rundy 3 pkt 3 wymagają testu przez prawdziwy odbiór, który czerwienieje po cofnięciu. Poprawka: test startujący prawdziwe main.ts (jak main.cameraKeys.test.mjs) z atrapą AudioContext, emitujący map3d://battle i map3d://battle-audio, sprawdzający utworzone węzły.

4. (nit) tabela-dzwieki.md, wiersz 13 (kolumna web „niski drone, bęben”) i wiersz 11 („boom 80 Hz”): web gra akordy pad i melodię przez delay, jawnie bez drone i bębna (battleScene.ts, _startAmbient od :11176); boom katapulty to 90→40 Hz (:7608 i dalej). Poprawić opis; kod w tych miejscach jest zgodny z web.

Poza tym: nowe opóźnienie ciosu o BLOW_HIT_T jest zgodne z web (:9118-9124), a jego testy są sensowne. Parametry syntezy porównane z pinem (melee, shot, death, rout, taran, katapulta, tło, fanfara) są zgodne.

BLOKADY: brak technicznych.
RUNDY: 6/10
NASTĘPNY KROK: Obrona (ustalenia 1-4) na tym samym ID i gałęzi, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
