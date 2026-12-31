# Raport Evaluatora, runda 1 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230 (D2-78)
GOAL: otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web (pin `07d2fbd72`), a po zamknięciu wszystko wraca.

## Werdykt

Nie znalazłem wady w zakresie tematu, która wymagałaby Obrony. Kryteria 1-4 są spełnione w tym, co da się sprawdzić bez natywnego okna. Uwagi są niżej.

## ZMIANY/COMMIT

Oceniany commit `af9504298668363902cb825a7005a9cb699125ec` (kod `75dcd207de`), baza `0023b7f57fc450e8d93bbe953a53885e4e417437`. Przeczytałem cały diff: 10 plików, wszystkie w allowliście (`src-tauri/src/gpu3d/**` bez `scene.rs` i katalog runu). Frontend, `lib.rs`, `capabilities`, renderer, silnik, `.github/` i `gra/` bez zmian. Nic nie commitowałem. Ten raport to jedyny plik dodany w worktree tematu.

## Sprawdzenie względem web (pin `07d2fbd72`, tylko `git show`)

- `isWorldMapUnitMode` (`main.ts:6733-6753`) i `cameraControllerOpts` (`:2201-2219`): `MapGate` odpowiada trzem stanom istniejącym w porcie (panel miasta, wybór „miasto czy jednostka”, bitwa przez wstrzymane `tick_camera`) oraz `blockPointerAt` przy stawianiu (`BuildMode::places()` = City / Improvement / Wonder, pierwsze miasto przez `founding`).
- `_edgePanDelta` (`camera.ts`): kontroler w `rust-port/renderer` sprawdza te same warunki w tej samej kolejności. Strefa 32 px, prędkość `0.3·dist/30`.
- Kółko: web blokuje je tylko nad panelem miasta, port go nie blokuje przez bramkę. Klawisze: bez zmian, pod wyborem działają także w web (`cityUnitPick.ts` robi tylko `preventDefault`).
- Stany „BRAK OKNA W PORCIE”: `main.ts` i `controller/*` nie montują pre-bitwy, podsumowania, łączenia, podziału ani panelu oblężenia. Potwierdzone grepem importów (z okien wyboru są tylko `cityPick` i `cityAttack`; to drugie w web nie blokuje mapy).
- Stan PRZED (edge-panu w oknie 3D nie było): potwierdzony, `tick` na bazie używał `NoGate`. Włączenie edge-panu to parytet z webem (`main.ts:2219`, C-EDGEPAN-Q1=B), więc nie jest to pytanie do właściciela.
- Droga stanu z frontu: `saveFocus`/`restoreFocus` wysyła `cityPanelMount.ts` w tej samej chwili, w której panel pojawia się i znika. Ładunki w testach to `testdata/city-panel.json` i `city-pick.json`.
- `input.js` wysyła `cursorLeft` przy `pointerleave` i `focus:false` przy `blur`, więc nowy edge-pan ma sygnał zatrzymania po wyjściu kursora z okna.

## TESTY (własny świeży worktree, toolchain 1.100.1, cargo pod `flock`)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --features gpu3d --lib` | 400 zielonych, 0 czerwonych, 13 pominiętych |
| `cargo clippy --locked --all-targets -- -D warnings`, bez cechy i z `gpu3d` | 0 / 0 |
| `cargo fmt --check`, `git diff --check 0023b7f57f HEAD` | 0 / 0 |
| `node --test` (pliki `*.test.mjs` z `src` i `tools`, jawna lista) | 831: 825 zielonych, 0 czerwonych, 6 pominiętych |
| `npm run typecheck`, `npm run check` | 0 / 0 |
| `check-new-code-en --base 0023b7f57` | 0 trafień |
| `bramki-przed-push --base 0023b7f57` | kod 0, 6 szybkich zielonych, 0 czerwonych; długie i tylko-CI nie uruchomione |
| `gen-map-drag.cjs` uruchomiony od nowa | identyczny z zatwierdzonym `map-drag.json` |

`bridge_contract` niewymagany (`lib.rs` bez zmian). Liczby zgadzają się z raportem Operatora.

### Mutacje (moje, kopia pliku i przywrócenie, filtr `map_block`)

| Mutacja | Czerwone testy z 7 |
|---|---|
| A: `camera.rs` i `runtime.rs` z bazy (cofnięcie całego kodu) | 7 |
| B: bez `set_camera_gate` w `tick_frame` | 2 |
| C: bez `set_camera_gate` w `handle_cmd` | 1 |
| D: wybór nie blokuje edge-panu | 2 |
| E: tryb budowy nie blokuje | 1 |
| F: plakietka pod panelem miasta | 1 |
| G: podgląd trasy pod panelem miasta | 1 |

Istniejące testy: nie usunięte. Przesunięcie kursora w dwóch testach `map_click.rs` i jednym w `camera.rs` poza strefę 32 px nie zmienia tego, co sprawdzają. Wzorzec przeciągania z `edgePanActive` jest mocniejszy.

## Uwagi (bez wymaganej poprawki)

1. Edge-pan w oknie 3D to nowe, widoczne dla gracza zachowanie, a wyzwalacz dispatchu zakładał, że już istnieje. Integrator powinien to nazwać w opisie paczki.
2. Uwaga 2 Operatora (blokada dopiero od `saveFocus`) nie jest różnicą w praktyce: `cityPanelMount.ts` maluje panel i od razu wysyła `saveFocus`, więc w czasie odczytu panelu na ekranie jeszcze nie ma.
3. NIE_ZMIERZONO: natywne okno i Windows. Zatrzymanie edge-panu po wyjściu kursora zależy od dostarczenia `pointerleave` przez WebView. To warto sprawdzić przy pierwszej próbie natywnej.
4. Próbne scalenia (`git merge-tree`): z `claude-d2-pixelratio-fc`, `claude-d2-esc-nakladki-fc` i `civ3-claude-20261220` czyste. Z `claude-wip/d2-podpowiedzi` konflikt w `gpu3d/mod.rs` i `battlePanels/page.ts` (ten drugi występuje też przy scaleniu samej bazy). Po scaleniu z D2-70 trzeba puścić cały `cargo test --features gpu3d --lib`, bo tamte testy mogą trzymać kursor w strefie 32 px.

Po pomiarach usunąłem własny worktree i `CARGO_TARGET_DIR`.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
