# 30 Operator, runda 6/10: scalenie z wip

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to co w web podczas ładowania; w tej rundzie wyłącznie scalenie wip 6d91bd95682bc301dc594f66332a123909894063.

## ZMIANY/COMMIT

Commit scalenia: 683d7d38d86208d99a668e4cb86b844683c3b4dc (`git merge --no-ff`, bez rebase). Raport jest w osobnym, następnym commicie.

1. Konflikt tylko w `src-tauri/frontend-v2/src/main.ts`, obie strony zachowane:
   - z wip: `redrawSaveButtons` w `registerRedraw`, wspólna funkcja `showLoaded` (przyciski okna oraz klawisze zapisu i listy zapisów);
   - z tematu: `beginMap3dBoard('load', outcome.state)` przeniesione z dawnego `onLoaded` do `showLoaded`, przed `presentSession`. Skutek: plansza pojawia się także przy wczytaniu z listy otwartej klawiszami.
2. `mod.rs` i `runtime.rs` scaliły się same.
3. Konieczne dopasowanie dwóch testów: atrapy w `controller/siegeEnd.test.mjs` i `main.nextArmy.test.mjs` pomijają `gpu3d_input` o `kind: 'boardUp'`. To raport planszy dla kolejności okien, nie wejście badane w tych testach. Asercje bez zmian; `boardUp` sprawdza `main.map3dBoard.test.mjs`.

**Uwaga o poprzednich rundach:** te dwa testy były czerwone już przed scaleniem, na 82f2772bfc (zmierzone w świeżym worktree: siegeEnd "another session takes the screen away without a result", nextArmy "the units of a loaded and of a new game are not new"). Na bazie 6d91bd9568 przechodzą. Final Control rundy 5 uruchomił z testów node tylko dwa pliki (map3dBoard i mapView), więc tego nie wykrył.

## TESTY (na drzewie scalenia)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 442 passed, 0 failed, 14 ignored |
| clippy `--features gpu3d --lib --tests`, `--no-default-features --lib`, `--lib` (-D warnings) | 0 / 0 / 0 |
| `cargo fmt --check`, `git diff --check` | 0 |
| rust-port/engine `cargo test --test bridge_contract` | 0 |
| `tsc` (`npm run typecheck`) | 0 |
| `node --test` (wszystkie śledzone `*.test.mjs` frontend-v2, jawna lista) | 963 testy: 955 pass, 1 fail (czerwień bazy, niżej), 7 skipped |
| check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n | 0 |
| `tools/testdata-gen.test.mjs` | 10 pass |
| check-new-code-en `--base 6d91bd956 --head 683d7d38d8` | 0 trafień |
| `bramki-przed-push.mjs --base 6d91bd956` | kod 0, szybkie bramki zielone |

Mutacja: usunięcie `beginMap3dBoard('load', ...)` z `showLoaded` czerwieni test "loading a save in 3D shows the load title until the first frame of the loaded session" (9 pass, 1 fail); plik przywrócony z kopii.

NIE URUCHOMIONO: `tests/bridge_contract.cjs` (bramka długa, ok. 20 min; robi CI), harness mapa-duza i harness:newgame (Chromium, CI), MSRV i Windows (CI).

NIE_ZMIERZONO: natywny z-order, fokus i widoczność planszy (Windows i Linux), także razem z listą zapisów otwieraną z okna 3D (`loadListShown` i `focus3d` z wip).

## BLOKADY

Brak. Jedna czerwień pochodzi z bazy i nie jest naprawiana (poza zakresem rundy): `tools/i18n/locale-format.test.mjs`, test "locale-only files carry the narrow mark, not the overlay mark..." na `src/ui/perfReport.ts`. Odtworzona na czystym 6d91bd9568. To inna czerwień niż `rust-testy-po-lint` z dopisku; wymaga zgłoszenia właścicielowi tego pliku lub testu.

## RUNDY

6/10.

## NASTĘPNY KROK

Evaluator, Final Control, potem integracja orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
