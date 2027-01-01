STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11)
GOAL: Runda 3/10 (dopisek RUNDA 3/10 z 00-dispatch.md): scalić origin/rust-port-wip/civ3-claude-20261220 (6567348a7) przez merge --no-ff, rozwiązać konflikty tak, by zachować kursory i znaczki żetonu (D2-99) oraz wszystkie testy obu stron; bez nowych funkcji; potem pełne bramki.
ZMIANY/COMMIT: e144ab860462c0819104a33ad108f01a4a6f2442 (gałąź claude-wip/d2-kursor, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-11), commit scalający, 2 rodzice (HEAD poprzedni 6b5824998 + 6567348a7). Nie wypchnięto.
- Konflikty: 2 pliki, 3 bloki, wszystkie rozwiązane przez zachowanie obu stron:
  - src-tauri/src/gpu3d/runtime.rs (blok po siege.frame): zostaje invalidacja kursora `if siege.take_engine_touched() { world.cursor_at = None; }` oraz obsługa gestu z wip `if siege.take_gesture() { world.to_main.push(MainEvent::BattleAudio(BattleAudioEvent::Gesture)); }`, jeden po drugim.
  - src-tauri/src/gpu3d/siege_lead.rs: pola `engine_touched: bool` i `gesture: bool` obok siebie w strukturze; `engine_touched: false` i `gesture: false` obok siebie w SiegeLead::new.
- Pliki poza konfliktami scaliły się automatycznie (m.in. input.js, mod.rs). Zmian w gra/: 0. Zmian w src-tauri/src/lib.rs: tak, wchodzą z wip (scalenie), nie z tej rundy.
- Scalenie wnosi także zmiany z wip poza allowlistą tematu (rust-port/ 84 pliki, .github/, locales/, dyspozycje innych tematów). To skutek scalenia z wip, nie zmiana własna tej rundy; nie usuwano ich.
- Gałąź zdalna: ls-remote wskazuje 6567348a7; lokalne śledzenie było przestarzałe (1ffb780d1) i zostało odświeżone przez git fetch z nazwą gałęzi (bez pełnego fetchu).
TESTY:
- Przed scaleniem: NOT_MERGED (merge-base = e714cfb8359f224474cedc007059c09ccfcc094f, 10 commitów po stronie HEAD, 459 po stronie wip).
- cargo test --features gpu3d --lib (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900): 490 passed, 0 failed, 14 ignored, exit 0. (Poprzednia runda: 451 passed.)
- cargo clippy --features gpu3d --lib --tests -- -D warnings: exit 0.
- cargo clippy --lib --tests -- -D warnings (bez cechy): exit 0.
- cargo fmt --check: exit 0.
- cargo test --test bridge_contract (rust-port/engine; lib.rs zmienione przez wejście z wip): exit 0.
- check-new-code-en.mjs --base e714cfb8 --head HEAD: 0 trafień, 676 dodanych linii w 7 plikach, exit 0.
- frontend-v2: npx tsc --noEmit: exit 0; npm run check: exit 0; npm run harness:i18n: exit 0; npm run typecheck:harness: exit 0; npm run harness:i18n:mutate: exit 0.
- node --test na 109 plikach *.test.mjs (lista w log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/r3m-testlist.txt): tests 1067, pass 1060, fail 0, cancelled 0.
- node tools/bramki-przed-push.mjs: WYNIK CZERWONA (kod 1); 30 kroków ZIELONA; 1 CZERWONA; 1 NIE SPRAWDZONO.
  - CZERWONA: git-diff-check (`git diff --check e714cfb8`): dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/22-operator-r4.md:15: trailing whitespace. Ten plik i ta linia pochodzą z wip (git show 6567348a7:<plik> pokazuje tę samą linię); nie są zmianą tej rundy i leżą poza allowlistą tematu, więc nie zmieniono ich.
  - NIE SPRAWDZONO: actionlint (brak narzędzia w kontenerze).
- Nie wykonano: ręcznej weryfikacji kursorów w przeglądarce ani natywnego Tauri (zakaz dispatchu). Testy kursora i znaczków przeszły w cargo test.
- Log bramki: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/r3m-bramki.log
BLOKADY:
1. Bramka git-diff-check czerwona z przyczyny spoza tego tematu: trailing whitespace w dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/22-operator-r4.md:15 (wejście z wip). Naprawa wymaga zmiany pliku innego tematu (poza allowlistą) albo wyjątku w procesie. Decyzja: DO DECYZJI CZŁOWIEKA / orkiestratora (poprawić plik w jego temacie albo dopuścić wyjątek dla tej linii).
2. actionlint niesprawdzony (brak narzędzia).
3. Pozostałe ślady z dispatchu (rozdział 2. dopisku rundy 2: kursory bez nowych funkcji) nie były przedmiotem tej rundy; bez zmian kodu poza konfliktami.
RUNDY: 3/10 (ten temat ma już zarejestrowane rundy 4 w katalogu runs, dlatego ta zapisana jest jako 18-operator-r3.md zgodnie z poleceniem; poprzednia treść tego pliku pozostaje w historii gita).
NASTĘPNY KROK: decyzja w sprawie linii trailing whitespace w 22-operator-r4.md (temat D5-TEKSTY-K04CD); po jej rozstrzygnięciu ponowić git diff --check i bramki-przed-push. Potem Evaluator -> Obrona -> Final Control z tym samym ID. Przed push wymagany osobny krok orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
