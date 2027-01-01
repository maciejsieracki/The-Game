# Evaluator, runda 3/10: R-CLAUDE-R3D-D2-PPM-MAPA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101
GOAL: Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.
ZMIANY/COMMIT: fa31bba57b3a4ee5289b5496f672684789c18d66 (gałąź claude-wip/d2-ppm). Zmiana rundy 3 względem rundy 2: wyłącznie runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md (dokumentacja, bez kodu). Zakres kodu oceniony względem bazy d0306b2472db865b0f192f9ed241eda5f103f8e8 (14 plików, cały diff przeczytany): src-tauri/frontend-v2/src/controller/hexInfoSlot.ts (nowy), controller/hexSelection.ts, main.ts, ui/hexInfoPanel.test.mjs, rendering/hexPick.test.mjs, i18n/perf-report-pl-en.test.mjs; src-tauri/src/gpu3d/map_click.rs, runtime.rs; runs/**. Wszystko w allowliście. Poza allowlistą: brak (brak dotknięcia gra/, rust-port/, .github/, package.json, lock, scene.rs, siege_tests.rs, lib.rs).
TESTY (worktree /tmp/claude-0/s/463370339795/scratchpad/eval-R3D-D2-PPM-MAPA-20270101-r3, detach fa31bba):
- node --test src/rendering/hexPick.test.mjs src/ui/hexInfoPanel.test.mjs src/i18n/perf-report-pl-en.test.mjs: 23/23 pass, rc 0.
- npx tsc --noEmit: rc 0. npm run check: rc 0. npm run harness:i18n: rc 0. npm run typecheck:harness: rc 0.
- node tools/bramki-przed-push.mjs: rc 0. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-testy-node, frontend-ci-sciezki-testy. Nieuruchomione (długie, tylko CI lub brak środowiska): gpu3d-lokalnie, bridge-contract-cjs, src-tauri-clippy, harnessy Playwright frontend-v2.yml.
- node tools/i18n/check-new-code-en.mjs --base d0306b2472db865b0f192f9ed241eda5f103f8e8 --head HEAD: 0 trafień, rc 0. git diff --check: czysto.
- cargo fmt --check (RUSTUP_TOOLCHAIN=1.100.1): rc 0.
- cargo test --features gpu3d --lib map_click (pod flock cargo.lock, timeout 900, CARGO_TARGET_DIR poza worktree): 43 passed, 0 failed.
- Mutacja Rust (kopia pliku, przywrócona, cmp OK): w map_click.rs `(!covered).then_some(MapMouse::Dismiss)` zastąpione przez `None` -> FAIL a_left_release_beside_a_held_button_is_one_click oraz a_right_release_drops_the_selection (41 ok, 2 failed). Test czerwieni po cofnięciu zmiany.
- Trasa zdarzenia 3D zweryfikowana w kodzie: public/map3d/input.js:138-140 mapuje pointerup (button 2) na mouseRelease; mouseup button 2 trafia do buttonUp tylko przy innych trzymanych przyciskach (input.js:142-145), więc brak podwójnego odznaczenia; contextmenu: preventDefault w input.js:235.
- Nie powtórzono: harnessy mapa-duza i tile-yield (operator podał wynik, bez weryfikacji), pełny cargo test --lib, clippy (operator podał 0 ostrzeżeń). Natywne okno Tauri i Windows: NIE_ZMIERZONO (zgodnie z dyspozycją).
BLOKADY: brak. Sprzątanie worktree i .target wykonane po raporcie (patrz sekcja poniżej).
RUNDY: 3/10
NASTĘPNY KROK: Final Control (runda 3) z tym samym ID. Decyzja o przyjęciu ustaleń 1-5 należy do FC; żadne z nich nie jest defektem w zakresie tematu.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja raportów rundy 3 (tabela.md, 18-operator-r3.md)

- Commit kodu: c622e49b54 jest przodkiem HEAD (merge-base --is-ancestor, rc 0); b006c22679 nie jest przodkiem HEAD (rc 1). Zgodne z tabela.md. Zarzut 5 usunięty poprawnie.
- Odwołania web potwierdzone w 07d2fbd72:gra/src/main.ts: contextmenu :32218, bramka :32220-32221, buildMode :32223, dismissPlayerUnitSelectionIfAny :32227, hideHexContextPanel :32229, mouseup button 2 :32354-32356, hideHexContextPanel definicja :13700. Zgodne z tabela.md.
- Odwołania portu potwierdzone: hexSelection.ts:86-92 (contextmenu), :94-96 (mouseup), :98-99 (listenery), :90 (onDismissSelection); hexInfoSlot.ts:49 (replaceChildren(hint)); main.ts:690 (onDismissSelection); controller/cameraFocus.ts:158 (onSelectArmy -> host.selectUnit). Zgodne z tabela.md.
- Escape w oknie main: main.ts:411-415 (dismissSelection z bramkami siegeEnd/fieldBattle i cityPick.close, potem is3dGame). Opis w tabela.md zgodny co do is3dGame, bez wzmianki o bramkach bitewnych (patrz ustalenie 2).

## Ustalenia (żadne nie jest wadą w zakresie tematu; defenseNeeded=false)

1. src-tauri/frontend-v2/src/main.ts:690 — onDismissSelection w oknie main jest bramkowane przez is3dGame(). Web (gra/src/main.ts:32227 i :32354-32356) nie ma tego warunku. Operator oznaczył to jako RÓŻNICA udokumentowaną w tabela.md. Skutek w porcie jest zerowy, bo w widoku 2D nie ma zaznaczenia jednostki. Dla FC: przyjąć świadomie jako odstępstwo bez skutku albo zapisać wiersz jako zgodny w skutku.
2. src-tauri/frontend-v2/src/main.ts:690 vs main.ts:411-415 — Escape w oknie main przechodzi przez bramki siegeEnd.active / fieldBattle.active i zamyka cityPick, a ścieżka PPM (onDismissSelection) tych bramek nie ma. Nie zweryfikowano, czy mapa svg odbiera zdarzenie contextmenu przy aktywnej bitwie polowej lub oblężniczej w oknie main. Status: NIEZWERYFIKOWANE. Zalecenie dla Operatora: wskazać plik:linia pokrycia albo dodać tę samą bramkę co Escape, z testem.
3. src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs (test "main.ts: the hex panel is the slot; the city target and the right click are wired to it") — wiązanie main.ts (isBlocked: () => isPostBattleSummaryOpen(), onDismissSelection z is3dGame) jest sprawdzane tylko regexem na tekście źródła. Zachowanie mechanizmu testuje hexPick.test.mjs przez zdarzenia DOM na attachHexSelection, a slot testuje hexInfoPanel.test.mjs. Brak testu zachowania samego wiązania w main.ts. Nie blokuje.
4. src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72 — asercja osłabiona z /Data: \d{2}\.\d{2}\.\d{4}/ na \d{1,2}. Test poza tematem; dyspozycja zgłasza go jako znany błąd już poprawiony w wip. Kryterium 3 mówi "nie osłabione": zmiana jest minimalna, a asercja includes(toLocaleDateString('pl-PL')) w tym samym teście pozostaje ścisła. Dla FC: odnotować jako wyjątek.
5. Scalenie wip (wymóg rundy 2): historia gałęzi zawiera merge commity wip (np. 72eb26c7e8, 2e88fa69f1), ale lokalnie nie ma refu wip, więc nie potwierdzono, że aktualny tip wip jest scalony. Status: NIE SPRAWDZONO.

## Sprzątanie

Usunięto po ocenie: symlink node_modules w worktree Evaluatora, worktree eval-R3D-D2-PPM-MAPA-20270101-r3 (git worktree remove --force) oraz katalog .target tej rundy. Worktree tematu d2-13 i jego .target nie były dotykane przez Evaluatora poza odczytem.

Żadne pliki poza tym raportem nie zostały zmienione. Nie commitowano, nie pushowano, nie tworzono PR, nie zmieniano gra/.
