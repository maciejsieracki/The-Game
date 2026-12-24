# OPERATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224
GOAL: Panel miasta otwarty pod bitwą zabiera strzałki lewo/prawo kamerze bitwy tak jak w web, niezależnie od tego, które okno ma fokus.

Przy otwartym panelu ← i → przełączają miasto raz i nie ruszają kamery bitwy, z okna `main` i z okna 3D. ↑ ↓, WASD i zoom działają na bitwę.
Została jedna nowo opisana różnica, tylko na układzie Dvorak (niżej). Natywnej aplikacji nie uruchamiano: NIE_ZMIERZONO.

## ZMIANY/COMMIT

Commit kodu, testów i tabeli: `6ba46e8696bdf9c078554f7c5618e2fb8e12e07a`. Ten raport jest w następnym commicie.

- `gpu3d/camera.rs`: lista klawiszy panelu w jednym miejscu (`KeyEvent::switches_city`) i publiczna reguła `CameraRig::city_panel_takes`, wspólna dla kamery mapy i bitwy.
- `gpu3d/runtime.rs`: bitwa nie dostaje klawisza, który zabrał panel. Pętla ogłasza też, czy panel jest otwarty (`LoopStats.city_panel_open`).
- `gpu3d/window_keys.rs`: strażnik bitwy przepuszcza do `main` klawisze otwartego panelu. Przedtem z okna 3D kamera bitwy jechała, a miasto się nie zmieniało. Przecinek i kropka z okna 3D też trafiają teraz do panelu.
- `testdata/battle-city-keys.json` z generatorem `gen-battle-city-keys.cjs`; testy w `battle_camera.rs`, `window_keys.rs` i `main.cityPanel.test.mjs`.
- `tabela-strzalki.md`.

`battle.rs`, `mod.rs`, `mapWindowKeys.ts` i `cameraKeys.ts` bez zmian.

## USTALENIA Z WEB (07d2fbd72)

- Panel może być otwarty pod bitwą: N go nie zamyka (`main.ts:44027-44037`), a atak wroga w turze otwiera bitwę bez zamknięcia panelu (`main.ts:34289-34304`).
- Pod bitwą zamyka go Escape (`cityUxFrame.ts:271`), a także wczytanie gry i reset (`main.ts:9704`).
- `keyup` strzałki dochodzi do bitwy: panel słucha tylko `keydown` (`cityUxFrame.ts:146`, `battleScene.ts:3504`). Dlatego puszczenie zawsze działa i nic nie zostaje wciśnięte.
- W polu tekstowym panel oddaje klawisz polu (`cityUxFrame.ts:133`), bitwa go wtedy nie używa (`battleScene.ts:10815`).
- W porcie bitwę rozpoczyna dziś tylko szturm, który zamyka panel (`main.ts:369`). Naprawiony stan pojawi się więc głównie z bitwami rozpoczynanymi przez wroga.

## KRYTERIA KOŃCA

1. PRAWDA: `tabela-strzalki.md`.
2. PRAWDA: `panel_and_battle_share_the_keys_like_the_web` i test w `main.cityPanel.test.mjs`. Trzy miasta w teście odróżniają jedno przełączenie od dwóch.
3. PRAWDA: 7 sytuacji z trzymaną strzałką × ← i → × oba okna; po każdej scenie mapa i nowa bitwa stoją.
4. PRAWDA: jedna lista i jedna reguła w `camera.rs`.
5. PRAWDA: komunikaty pochodzą z prawdziwych `main.ts` i `input.js`; oczekiwane ruchy z prawdziwych słuchaczy web wyciętych z pinu. Cofnięcie zmiany daje czerwone testy (M1, M2). Istniejących testów nie zmieniałem.
6. PRAWDA dla bramek uruchomionych lokalnie; bramki tylko-CI nie były uruchamiane.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 281 zaliczonych, 0 błędów, 8 pominiętych | 284 zaliczone, 0 błędów, 8 pominiętych |
| `node --test` (wszystkie pliki `src`, `tools`) | 729 zaliczonych, 0 błędów, 1 pominięty | 730 zaliczonych, 0 błędów, 1 pominięty |
| `cargo clippy --all-targets -D warnings`, z `gpu3d` i bez | nie mierzono | czyste |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czyste |
| `tsc --noEmit`, `npm run check` | nie mierzono | zielone |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | nie mierzono | zielone (mutacje czerwone zgodnie z oczekiwaniem) |
| `tools/bramki-przed-push.mjs --base c8e1fe5c57` | nie mierzono | kod 0: szybkie zielone, długie i tylko-CI nie uruchomione |

Pomiar PRZED był na commicie dispatchu `4cefd81483` (kod jak w bazie) w osobnym worktree, już usuniętym.
`lib.rs` i `rust-port/` bez zmian, więc `bridge_contract` i `generate.py` pominięte.

Mutacje (9 z 9 czerwonych). M1–M7 na 60 testach Rust z tego obszaru, F1–F2 na nowym teście frontu:

| Mutacja | Czerwone testy |
|---|---|
| M1 bitwa nie pyta o panel | 2 |
| M2 strażnik bitwy bez wyjątku dla panelu | 2 |
| M3 panel zabiera też `keyup` | 5 |
| M4 lista bez przecinka i kropki | 2 |
| M5 reguła bez sprawdzenia, czy panel jest otwarty | 9 |
| M6 stan panelu nieogłaszany | 1 |
| M7 lista bez `code` | 3 |
| F1 panel w `main` nie zatrzymuje zdarzenia | 1 |
| F2 okno 3D przełącza miasto dwa razy | 1 |

## UWAGI

- **Różnica, Dvorak, fokus w oknie 3D:** `,` na fizycznym W, `w` na przecinku i `v` na kropce nie ruszają już kamery ani tempa, ale miasto się nie zmienia (w web tak). `input.js` wysyła dla nich jeden komunikat, potrzebny też kamerze. Drugi wymaga zmiany `input.js`, spoza listy. Z okna `main` działa jak w web.
- Wywołanie `publish_guards` w `thread_main` nie ma testu, bo wymaga prawdziwego okna. Sama funkcja jest testowana.
- Próbne scalenie:
  - `claude-wip/d2-paski` (`9db9547288` i niezacommitowane zmiany w śledzonych plikach): bez konfliktu.
  - `claude-wip/d2-mapa-ui` (`e10335c261`): konflikt w `runtime.rs` tylko w komentarzu nad `map_input` (zostawić oba zdania). Konflikt w `mod.rs` jest też na samej bazie, nie wynika z tego tematu.

## KANDYDACI

1. Escape wciśnięty w oknie 3D podczas bitwy w web zamyka panel miasta; w porcie nic nie robi (strażnik w `window_keys.rs`, tak było przed zmianą).
2. Drugi komunikat z `input.js` dla klawiszy panelu na Dvoraku.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
