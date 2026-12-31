STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231
GOAL: Ctrl+S i Ctrl+L (Cmd na Macu) w oknie 3D robią dokładnie to co w web (pin 07d2fbd72), jeden raz na naciśnięcie, w tych samych stanach.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Poprawki obrony: `10ec7a763975e90a99caadd5e872f142310f3e81` (gałąź `claude-wip/d2-klawisze-zapisu`, na `4b056650c3`). Ten raport i raport Evaluatora (`11-evaluator-r1.md`, był niezatwierdzony) są w następnym commicie.

Pliki: `controller/saveKeys.ts`, `controller/cameraKeys.ts`, `ui/saveLoadPanel.ts`, `main.ts`, `main.saveKeys.test.mjs` (wszystkie w `src-tauri/frontend-v2/src`) oraz `tabela-klawisze.md`. `gra/`, Rust i locales w tej rundzie bez zmian.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — po pierwszym szybkim zapisie „Wczytaj grę” zostawało wyłączone. `ui/saveLoadPanel.ts:47-63`: `draw()` przelicza teraz `disabled` i `title`, a stan zajętości trzyma zmienna `busy`; `controller/saveKeys.ts` po udanym `snapshot()` woła `lastSaveChanged()`, a `main.ts` przerysowuje nim panel bieżącego widoku. Test `main.saveKeys.test.mjs:249-257`: w `localStorage` brak zapisu, przycisk wyłączony, Ctrl+S, od razu klik, log `load 5`. Drugi test („a quick save leaves the buttons of a running save disabled”) pilnuje zajętości. Bez `lastSaveChanged()` czerwony jest test 2; panel ignorujący `busy` daje 3 czerwone. Zdanie w `tabela-klawisze.md` („Czego ten temat nie zmienia”) poprawione.
2. PRZYJMUJĘ — web rysuje listę (`gra/src/ui/saveLoadDialog.ts:63`, `z-index:520`) pod warstwą bitwy (`gra/src/battle/battleScene.ts:2820-2830`, `9999`). Jedna korekta do proponowanej poprawki: `siegeEnd.active` to tylko ekran końca bitwy (`controller/siegeEnd.ts`, `active` = `current !== null`, ustawiane dopiero po zdarzeniu `map3d://siege-end`), więc w czasie walki jest `false`. Użyty jest sygnał `map3d://battle` (od pierwszej klatki bitwy do powrotu mapy, `controller/cameraKeys.ts`). Skutek w porcie: w bitwie lista jest ukryta (`visibility:hidden`), main nie wychodzi na wierzch, Esc ją zamyka; po bitwie lista jest widoczna, a jeśli proszono o nią z okna 3D, main wychodzi wtedy na wierzch. Testy: „under a battle the list is out of sight…” (okno 3D i main) oraz „a battle that begins hides an open list…”. Mutacje: wynoszenie main także w bitwie, lista nieukryta, brak wyniesienia po bitwie i brak przekazania sygnału dają czerwone. Wiersz 17 poprawiony, pozostała różnica zapisana jako wiersz 17a (RÓŻNICA): bitwa jest w osobnym oknie i nie przykrywa widoku main.
3. PRZYJMUJĘ — atrapa `hideNewGameFlow` liczy wywołania (`main.saveKeys.test.mjs:26`), a test „Ctrl+L under the wizard” wymaga jednego (`:248`). Dodany test „a load by the button closes an open list…” obejmuje `hideSaveLoadDialog()`. Mutacja Evaluatora (usunięte oba wywołania z `showLoaded`) daje teraz 2 czerwone (20/22); każde usunięte osobno daje 1 czerwony.

## TESTY

Przed (`4b056650c3`, wg raportów r1): `node --test` 879 testów, 873 pass, 0 fail, 6 skipped; `main.saveKeys.test.mjs` 17/17.

Po:
- `main.saveKeys.test.mjs`: 22/22.
- `node --test`, jawna lista 90 plików z `src` i `tools`: 884 testy, 878 pass, 0 fail, 6 skipped.
- `npm run typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `cargo fmt --check` (1.100.1): 0. `git diff --check`: 0.
- `check-new-code-en.mjs --base 739b7ea5b --head HEAD`: 0 trafień, 0 ostrzeżeń.
- `node tools/bramki-przed-push.mjs --base 739b7ea5b`: kod 0; szybkie bramki zielone (git-diff-check, i18n-kod-en, frontend-v2-szybkie, newgame-rust-path, ścieżki CI, testdata-gen). Długie i tylko CI: NIE URUCHOMIONO.
- `cargo test` i `clippy`: NIE URUCHOMIONO w tej rundzie, bo żaden plik Rust ani fixture nie zmienił się od `4b056650c3` (tam Evaluator: 402 passed, clippy 0).
- Mutacje były przywracane z kopii pliku.

Uwaga z przebiegu: pierwsza wersja poprawki dodawała drugiego słuchacza `map3d://battle` w `main.ts`, przez co 3 testy `main.cameraKeys.test.mjs` były czerwone (ich atrapa trzyma jednego słuchacza). Teraz sygnał przekazuje jedyny słuchacz w `attachCameraKeys`; istniejące testy bez zmian.

Próbne scalenie (`git merge-tree`, bez konfliktów): `claude-wip/d2-lod-bryly` (`7e1bacd041`), `origin/rust-port-wip/claude-d2-podpowiedzi-fc` (`d050e5928c`), `origin/rust-port-wip/claude-d2-blokada-okien-fc` (`01c2b0bdea`). Po scaleniu testów nie uruchamiano.

## BLOKADY

Brak.

## Uwagi

- NIE_ZMIERZONO: natywne okno, Windows, WebView2, faktyczna kolejność fokusu okien po końcu bitwy (mapa dostaje fokus po zamknięciu ekranu końca, potem main na sygnał końca bitwy).
- Zmieniony test z r1: klik „Wczytaj grę” i wartość oczekiwana `title` korzystają z pomocników; żadna asercja nie została usunięta ani osłabiona.

## NASTĘPNY KROK

Final Control.
