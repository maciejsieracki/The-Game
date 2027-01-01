STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: oceniony e2dde70226aca83ca972514a2c3a3f63299c40a9 (kod w 36bab0ede2), gałąź claude-wip/d2-weteran. Evaluator nie zmieniał kodu i nie commitował. Świeży worktree eval-2-WETERAN-HOVER-20261231-r6 usunięty, `.target` tematu usunięty.

Zakres: diff `7e0ef22df2...HEAD` (praca tematu względem scalonego wip) to locales pl i en/ui-cards2.ftl, `battlePanels/{page.ts, veteranTip.ts, page.veteran.test.mjs}`, `gpu3d/{hint,mod,plate_pick,runtime,state_event}.rs` i runs tematu. Wszystko mieści się w allowliście; scene.rs, siege_tests.rs, gra/, rust-port/ i .github/ bez zmian tematu.

Kryteria końca (zmierzone samodzielnie):
1. tabela.md: jest. Jeden wiersz jest nieprawdziwy (ustalenie 1).
2. Test przez pętlę okna: jest. Po odpięciu `hover_veteran` od `MouseMove` (kopia pliku, potem przywrócona) test `cursor_on_veteran_stars_shows_and_hides_the_tooltip` czerwieni się. Jednostka we mgle nic nie pokazuje. Gałęzie bitwy i panelu miasta nie są testowane (ustalenie 2).
3. Testy nieusunięte i nieosłabione (w diffie tylko dodane; zmienione linie produkcyjne to komentarze i dopięcia).

Porównanie z webem (07d2fbd72): kiedy i dla kogo (`main.ts` mousemove/mouseleave, `units.ts:5952-5980`), tekst (`veteran.ts` `veteranStarsTooltipText`), styl i przesunięcie +14/+14 (`main.ts:2141-2163`) zgodne. Gwiazdki stosu: port bierze gwiazdki reprezentanta, jak web (`units.find(id)`). Bramki `isWorldMapUnitMode` obejmują to, co port ma w oknie (bitwa, wybór, panel miasta). Różnica dotyczy LOD (ustalenie 1).

TESTY (Rust 1.100.1):
- `cargo test --features gpu3d --lib`: 490 passed, 0 failed, 14 ignored.
- clippy `--all-targets -D warnings` z gpu3d i bez: 0. `cargo fmt --check`: 0.
- `node --test` (jawna lista `*.test.mjs` z src i tools): 1057 pass, 0 fail, 7 skipped.
- `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `check-new-code-en --base 95b4b156 --head HEAD`: 0 trafień. `git diff --check 6c416c64a0 HEAD`: 0.
- `bramki-przed-push.mjs --base 95b4b156`: NIEPEŁNE. Pierwszy przebieg przerwał limit 560 s (kod 124) na testach node, drugi zakończył się sygnałem (kod 144) na `bridge-contract-engine`. W wykonanej części jedyna czerwona to `git-diff-check` (cudzy plik `runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md`, sprawdzone). `actionlint`: NIE SPRAWDZONO. `bridge-contract-engine` był zielony w pierwszym przebiegu.
- Mutacja: `covered` ograniczone do `city_pick` oraz usunięte `world.veteran_tip = None` w `tick_frame`: oba testy pętli okna nadal zielone.
- NIE_ZMIERZONO: natywne okno, Windows, X11, prawdziwy webview. Zachowanie Raycastera na ukrytych gwiazdkach ustalone ze źródła three 0.169.0, nie uruchomione w przeglądarce.

Ustalenia:
1. `tabela.md` (wiersz "Gwiazdki odcięte przez LOD nie są celem"), `src-tauri/src/gpu3d/runtime.rs:884` (`scene.sign_batches()` z odcięciem LOD): web tych gwiazdek NIE wyklucza. `applySmallPartLod` ustawia tylko `visible=false`, a Raycaster three 0.169.0 ignoruje `visible` (`core/Raycaster.js`, funkcja `intersect`); `gra/src/render/smallPartLod.ts` (nagłówek) mówi wprost "raycast (picking) ignoruje `visible`". W webie podpowiedź pokazuje się więc także nad gwiazdkami schowanymi przez LOD, w porcie nie. Wiersz tabeli przypisuje webowi przeciwne zachowanie i ma status ZROBIONE. Port spełnia za to dosłownie dopisek rundy 3 ("nic ... przy gwiazdkach odciętych przez LOD"), więc dopisek jest sprzeczny z webem. Poprawka wg stałej dyspozycji właściciela (jak w webie): cel trafienia bez odcięcia LOD (np. `scene.units()` i publiczne `unit_sign_batches(..., None)`, bez zmian w scene.rs; mgła nadal wyklucza), test `hidden_cut_and_covered_stars_give_no_tooltip` i tabela do aktualizacji. Jeśli orkiestrator utrzymuje dopisek: wiersz oznaczyć RÓŻNICA, z prawdziwym opisem weba i powodem. Skutek praktyczny mały (gwiazdka poniżej 3 px).
2. `src-tauri/src/gpu3d/runtime.rs:871` i `:1655-1656`: brak testu, że bitwa i panel miasta zdejmują i blokują podpowiedź oraz że po bitwie pojawia się ona znowu (mutacja obu miejsc zostaje zielona). Poprawka: dopisać te przypadki do testu pętli okna (`hidden_cut_and_covered_stars_give_no_tooltip`), z ruchem kursora w to samo miejsce po zamknięciu bitwy.

Uwaga dla integratora (nie wada tematu): próbne scalenie z bieżącym `origin/rust-port-wip/civ3-claude-20261220` (319f33ba49) daje konflikt w `gpu3d/runtime.rs`. Raport Operatora mierzył starszy tip (75919bf0a0).

BLOKADY: brak.
RUNDY: 6/10
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
