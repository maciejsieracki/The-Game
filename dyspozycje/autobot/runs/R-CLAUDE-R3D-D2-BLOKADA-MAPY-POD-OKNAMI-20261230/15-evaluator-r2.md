# Raport Evaluatora, runda 2 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230 (D2-78)
GOAL: otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web (pin `07d2fbd72`), a po zamknięciu wszystko wraca.

## Werdykt

Nie znalazłem wady w zakresie tematu, która wymagałaby Obrony. Kryteria 1-4 są spełnione w tym, co da się sprawdzić bez natywnego okna. Uwaga Final Control z rundy 1 (wiersz "Pre-bitwa") jest poprawiona i zgadza się z web.

## ZMIANY/COMMIT

- Oceniany commit `400dd2a77b7a18fb2e238a1a3ac9cf9d6afabd18`, baza `0023b7f57fc450e8d93bbe953a53885e4e417437` (merge-base to sama baza).
- 11 plików, wszystkie w allowliście: `gpu3d/{camera,map_block_tests,map_click,mod,runtime}.rs`, `gpu3d/testdata/{gen-map-drag.cjs,map-drag.json}` i `runs/<ID>/{00-dispatch,10-operator-r1,14-operator-r2,tabela-blokady}.md`. `scene.rs`, `lib.rs`, frontend, `capabilities`, renderer, silnik, `.github/` i `gra/` bez zmian. Dopisków do dispatchu brak.
- Od stanu z rundy 1 (`af95042986`) zmieniła się jedna linia w `tabela-blokady.md` i doszedł raport Operatora.
- Nic nie commitowałem. W worktree tematu dodałem tylko ten raport.

## Poprawka z rundy 2 (tabela, "Pre-bitwa")

Sprawdzone przez `git show 07d2fbd72:...`:
- `ui/preBattle.ts`: `.pb-map-scrim` i `.pb-overlay` mają `pointer-events:none` (:433-439), `.pb-cmd`, `.pb-roster`, `.pb-deploy` mają `auto` (:445, :471, :506).
- `blockWheelAt` to tylko panel miasta (`main.ts:2214`).
- `mouseup` mapy nie woła `isPreBattleOpen` (w `main.ts` 32350-32730 brak wywołania).

Wpis "kółko nie / klik nie" jest prawdziwy. Kod portu się nie zmienił, a okna przed bitwą w porcie nie ma.

## Sprawdzenie względem web i kodu

- `MapGate` odpowiada `cameraControllerOpts` (`main.ts:2193-2219`): `placing` to pierwsze miasto lub tryb, który coś stawia; edge-pan stoi pod panelem miasta i wyborem; kółko nie jest blokowane. Pod bitwą kamera mapy nie jest aktualizowana (`main.ts:44285`).
- Ekran końca szturmu w `main`: okno 3D zamyka bitwę dopiero po `FinishSiegeBattle`, więc edge-pan stoi także pod tym ekranem.
- Panel miasta: numer sesji zmienia tylko nowa gra i wczytanie (`rust-port/engine/src/bridge.rs:1916`), więc komendy z otwartego panelu nie zdejmują blokady.
- `MouseMove`, `CursorLeft` i `Focus` przechodzą do kamery także pod bitwą i wyborem (`battle.rs:485-501`), więc pozycja kursora nie zostaje stara.

## Kryteria końca

| # | Kryterium | Wynik |
|---|---|---|
| 1 | Tabela blokady | PRAWDA |
| 2 | Okna istniejące w porcie blokują to samo co web, nie więcej | PRAWDA |
| 3 | Po zamknięciu ostatniego okna blokada znika; bitwa, wczytanie, nowa gra | PRAWDA (testy kolejności i nowej sesji) |
| 4 | Test przez pętlę okna i drogę stanu z frontu, czerwieni po cofnięciu; testy nie osłabione; bramki | PRAWDA (mutacje niżej) |

## TESTY (własny świeży worktree, toolchain 1.100.1, cargo pod `flock`)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --features gpu3d --lib` | 400 zielonych, 0 czerwonych, 13 pominiętych |
| `cargo clippy --locked --all-targets -- -D warnings`, z `gpu3d` i bez | 0 / 0 |
| `cargo fmt --check`, `git diff --check 0023b7f57f HEAD` | 0 / 0 |
| `node --test` (88 plików, jawna lista) | 831: 825 zielonych, 0 czerwonych, 6 pominiętych |
| `npm run typecheck`, `npm run check` | 0 / 0 |
| `node --test tools/testdata-gen.test.mjs` | 10 zielonych, 0 czerwonych, 5 pominiętych |
| `gen-map-drag.cjs` uruchomiony od nowa | identyczny z zatwierdzonym `map-drag.json` |
| `check-new-code-en --base 0023b7f57` | 0 trafień, kod 0 |
| `bramki-przed-push --base 0023b7f57` | kod 0; 6 szybkich zielonych (w tym `typecheck:harness`, `harness:i18n`, mutacje i18n), 0 czerwonych; długie i tylko-CI nie uruchomione |

`bridge_contract` niewymagany (`lib.rs` bez zmian).

### Mutacje (kopia pliku i przywrócenie, filtr `map_block`, 7 testów)

| Mutacja | Czerwone |
|---|---|
| pierwsze miasto nie jest `placing` | 1 |
| panel miasta nie zatrzymuje edge-panu | 2 |
| wybór "miasto czy jednostka" nie zatrzymuje edge-panu | 2 |
| stawianie blokuje także kółko | 1 |
| podgląd trasy pod panelem miasta | 1 |
| plakietka pod panelem miasta | 1 |
| `camera.rs` i `runtime.rs` z bazy (cofnięcie kodu) | 7 |

Po mutacjach `git status` czysty. Liczby zgadzają się z raportami.

Istniejące testy: nie usunięte. Przesunięcie kursora poza strefę 32 px w `map_click.rs` i `camera.rs` nie zmienia tego, co sprawdzają.

## Próbne scalenia (`git merge-tree`, bez zapisu)

| Z | Wynik |
|---|---|
| `origin/rust-port-wip/claude-d2-pixelratio-fc` `d41fbb2289` | czyste |
| `origin/rust-port-wip/claude-d2-esc-nakladki-fc` `2bc8bf483e` | czyste |
| `origin/rust-port-wip/civ3-claude-20261220` `ee417dff00` | czyste |
| `claude-wip/d2-podpowiedzi` `51c593cea3` | konflikt w `gpu3d/mod.rs` (zostawić oba moduły) |
| `claude-wip/d2-pixelratio`, `claude-wip/d2-esc-nakladki` | brak gałęzi lokalnych |

## Uwagi (bez wymaganej poprawki)

1. Edge-pan w oknie 3D to nowe, widoczne dla gracza zachowanie (na bazie go nie było). To parytet z web (`main.ts:2219`); warto nazwać je w opisie paczki.
2. Po scaleniu z D2-70 trzeba puścić cały `cargo test --features gpu3d --lib`: testy tamtego tematu mogą trzymać kursor w strefie 32 px. Scalonego drzewa nie testowałem.
3. `11-evaluator-r1.md`, `13-final-control-r1.md` i ten raport leżą w worktree tematu nieśledzone; do zatwierdzenia przez rolę, która domyka katalog runu.
4. NIE_ZMIERZONO: natywne okno i Windows (w tym dostarczenie `pointerleave` i `blur` przez WebView).

Po pomiarach usunąłem własny worktree i `CARGO_TARGET_DIR` (katalog `.target` po całej serii cargo, nie po każdej bramce osobno).

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
