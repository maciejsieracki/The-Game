# Final Control r1: R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231
GOAL: Ctrl+S i Ctrl+L (Cmd na Macu) w oknie 3D robią dokładnie to co w web, jeden raz na naciśnięcie, w tych samych stanach.
ZMIANY/COMMIT: stan oceniany 42d9e18a2ed2beed3f602f5adcfedde95c0ea0f1 (gałąź claude-wip/d2-klawisze-zapisu). Merge-base z bazą 739b7ea5b354f7f2eb773ede13aeea72b870ba5b to sama baza. 23 pliki, wszystkie w allowliście (src-tauri/src/gpu3d bez scene.rs, src-tauri/frontend-v2, locales/{pl,en}, katalog runu). Brak zmian w gra/, lib.rs, capabilities, Cargo.toml, .github i rust-port. Żaden plik nie został usunięty. Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10
BLOKADY: brak
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia o zarzutach

1. **ODDAL** (zarzut był zasadny, na stanie końcowym jest naprawiony).
   - `ui/saveLoadPanel.ts:47-63`: `draw()` przelicza `disabled` i `title`, a zajętość trzyma `busy`.
   - `controller/saveKeys.ts` po `snapshot()` woła `lastSaveChanged()`, a `main.ts` przerysowuje panel.
   - Test `main.saveKeys.test.mjs:249-257` obejmuje: czysty `localStorage`, Ctrl+S, klik, `load 5`.
   - Po usunięciu `lastSaveChanged()` test 2 jest czerwony (21/22). Po usunięciu przeliczania `disabled` w `draw()` czerwone są 4 testy (18/22).
   - Zachowanie stanu zajętości sprawdza test 15.
   - Zdanie w `tabela-klawisze.md` jest poprawione i zgodne z kodem.

2. **ODDAL** (zarzut był zasadny, na stanie końcowym jest naprawiony).
   - Web na pinie: lista ma `z-index:520` (`ui/saveLoadDialog.ts`), bitwa 9999 (`battle/battleScene.ts:2820-2830`).
   - Teza, że `siegeEnd.active` nie wystarcza, jest prawdziwa: `active` to `current !== null`, ustawiane tylko zdarzeniem ekranu końca (`controller/siegeEnd.ts`).
   - Port używa `map3d://battle`: lista jest ukryta, main nie jest wynoszony, Esc ją zamyka, po bitwie lista wraca. Dla okna 3D main wychodzi wtedy na wierzch.
   - W Ruście odpowiedź `siegeEndClosed` daje fokus mapie od razu w komendzie. Sygnał końca bitwy przychodzi później z pętli renderu, więc main nie zostaje przykryty (z lektury kodu, natywnie NIE_ZMIERZONO).
   - Mutacje: bez `visibility:hidden` albo bez podpięcia sygnału czerwone są testy 17-19. Bez warunku `!battle` albo bez wyniesienia po bitwie czerwony jest test 17.
   - Wiersz 17 (ZROBIONE) i 17a (RÓŻNICA) zgadzają się z zachowaniem.

3. **ODDAL** (zarzut był zasadny, na stanie końcowym jest naprawiony).
   - Atrapa `hideNewGameFlow` liczy wywołania (`:26`), test spod kreatora wymaga jednego (`:248`).
   - Usunięcie obu wywołań z `showLoaded`: 2 czerwone (20/22). Samo `closeWizard()`: test 2. Samo `hideSaveLoadDialog()`: test 16.

## Kryteria końca (pomiar na 42d9e18a2e)

Dispatch nie ma dopisków z nowymi kryteriami (diff `00-dispatch.md` od 9f5a6db7c jest pusty).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. tabela-klawisze.md: stan i klawisz, web (plik:linia), port przed i po w obu oknach, werdykt | Lektura pliku: tabela PRZED (main i 3D, Ctrl+S i Ctrl+L) oraz wiersze 1-25 i 17a z kolumnami web / main / 3D / werdykt. Odnośniki web sprawdzone `git show 07d2fbd72:...` (main.ts:44012-44024, 37512, 26193, 46005, 46028, 46185, 9774, game/save.ts:166, camera.ts:222) | spełnione (uwagi U1, U2) |
| K2a. Zapis i wczytanie tą samą drogą co w main | Kod: `saveKeys.ts` idzie przez `createSaveLoadActions` (`snapshot`, `load`) i `showLoaded` wspólne z przyciskiem. `node --test src/main.saveKeys.test.mjs`: 22/22 (testy 5-8). `cargo test --features gpu3d --lib`: `a_quick_save_key_and_a_load_round_trip_through_the_real_slot_files` ok (prawdziwy silnik i pliki slotów) | spełnione |
| K2b. Brak podwójnego wykonania | Test 3: każdy krok fixture daje dokładnie jeden zapis albo jedną listę; test 11: jedna lista; test 12: jedno naciśnięcie to jeden zapis. `cameraKeys.ts` pomija zdarzenia odtworzone (`replayed`). Rust `save_keys_reach_main_in_every_state` ok | spełnione |
| K2c. S i L bez Ctrl/Cmd jak dotąd | Kroki fixture "sama litera" i Alt+S: tylko `codeDown`, bez efektu i bez `preventDefault` (test 3, test Rust). `main.cameraKeys.test.mjs` zielony w pełnym `node --test` | spełnione |
| K3. Żaden skrót webview (zapis strony, pasek adresu) w oknie 3D | Test 3 na prawdziwym `input.js`: `prevented` dla Ctrl/Cmd+S i L, z Shift, Dvorak, cyrylica, AltGr. Przywrócenie `input.js` z bazy: 12 czerwonych (10/22). Panele bitwy to okno bez fokusu (`panel_window.rs`) | spełnione w zakresie mierzalnym (patrz niżej) |
| K4a. Test przez prawdziwe input.js, pętlę okna i main.ts, czerwieni po cofnięciu | Kopia pliku z bazy, potem test: `input.js` 10/22, `main.ts` 2/22, `mapWindowKeys.ts` 2/22. Usunięcie `!self.is_save_key()` w `window_keys.rs`: `cargo test ... window_keys save_keys quick_save_key` daje 13 ok, 2 FAILED. Po przywróceniu 22/22, drzewo czyste | spełnione |
| K4b. Istniejące testy nie usunięte ani nie osłabione | `git diff --diff-filter=D`: 0. Dwie zmienione asercje (`main.cameraKeys.test.mjs`, `map3dInput.test.mjs`) sprawdzają nadal dokładną wartość. Brak nowych `ignore` i `skip` | spełnione |
| K4c. Bramki zielone | Sekcja TESTY | spełnione |

Kryterium, którego nie da się tu zmierzyć: faktyczne wyłączenie skrótów w natywnym WebView2 / WebKitGTK i zachowanie fokusu dwóch okien (K3, GOAL). Powód: zakaz natywnego uruchamiania aplikacji, brak Windows. Stan: NIE_ZMIERZONO, tak samo zapisane w tabeli.

## TESTY (RUSTUP_TOOLCHAIN=1.100.1, świeży worktree)

- `cargo test --features gpu3d --lib`: 402 passed, 0 failed, 14 ignored.
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check`: 0. `git diff --check`: 0.
- `node --test` (jawna lista `*.test.mjs` z src i tools): 884 testy, 878 pass, 0 fail, 6 skip (warunkowe, środowiskowe).
- `npm run typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `tools/testdata-gen.test.mjs`: 10/10.
- `check-new-code-en.mjs --base 739b7ea5b --head HEAD`: 0 trafień.
- `node tools/bramki-przed-push.mjs`: kod 0, szybkie bramki zielone; długie i tylko-CI nie uruchomione przez skrypt (zrobi CI).
- `bridge_contract`: nie dotyczy (lib.rs bez zmian).
- Próbne scalenia `git merge-tree`, wszystkie bez konfliktów: claude-wip/d2-lod-bryly (7e1bacd041), origin/rust-port-wip/claude-d2-blokada-okien-fc (01c2b0bdea), origin/rust-port-wip/claude-d2-podpowiedzi-fc (d050e5928c), origin/rust-port-wip/civ3-claude-20261220 (ede04721a5). Lokalne gałęzie claude-wip/d2-podpowiedzi i d2-blokada-okien nie istnieją, użyto gałęzi -fc. Testów na scalonym drzewie nie uruchamiano.

## Uwagi (nie wymagają poprawki przed integracją)

- U1. Web odkłada komunikaty w trakcie końca tury (`showHintMessage`, `gra/src/main.ts:17268` i dalej, `shouldDeferEotEvents`, `game/eot-event-defer.ts:18`), port pokazuje je od razu. Wiersz 19 tabeli mówi tylko o działaniu klawisza. Brak odkładania w `hintToast.ts` istniał przed tematem i jest tam opisany.
- U2. Web przy wczytaniu czyści stan przed odczytem slotu (`prepareSessionForLoad` w `loadGameFromSlot`, `main.ts:46006`), więc także nieudane wczytanie zamyka panele i wybór. Port przy błędzie nic nie zamyka. Wiersz 24 ("to samo") opisuje tylko komunikaty.

NASTĘPNY KROK: push na rust-port-wip/claude-d2-klawisze-zapisu-fc i integracja orkiestratora (Final Control tego nie robi).
