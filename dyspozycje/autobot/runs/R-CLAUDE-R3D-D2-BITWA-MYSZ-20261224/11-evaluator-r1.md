# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224
GOAL: W bitwie okna 3D kółko i przeciąganie myszą poruszają kamerą bitwy tak samo jak w web, a kamera mapy pod spodem się nie rusza.

## ZMIANY/COMMIT

Oceniony commit: `b01ede8152eac679a816e4a5397d3c52ec620573`, własny świeży worktree (usunięty). Bez zmian w kodzie i bez commitów.

Zakres względem bazy `5a742c05d0`: 13 plików, wszystkie z allowlisty (w tym dispatch). Renderer, `gra/`, `lib.rs`, `main.ts`, `scene.rs`, `siege_lead.rs` i `input.js` bez zmian. W `runtime.rs` zmienione są dwa miejsca w drodze wejścia do bitwy. Diff nie usuwa żadnej asercji ani testu.

## KRYTERIA

1. PRAWDA. Tabela obejmuje wszystkie wymagane gesty i stany. Sprawdzone wyrywkowo odwołania do linii web i portu trafiają we właściwe miejsca. Brakuje jednej różnicy (uwaga 1).
2. PRAWDA. Kółko: `exp(deltaY * 0,0012)`, granice 7,7 i 257,4, odniesienie do środka obrazu. Zgodne z web dla obu znaków delty przy DPI 1, 1,5 i 2.
3. PRAWDA. Przyciski 0, 1, 2, bez progu, `camDist * 1,2 / clientHeight`. Zgodne liczbowo z prawdziwą `BattleScene`.
4. PRAWDA. Pod bitwą kamera mapy nie dostaje ruchów. Przeciąganie zaczęte na mapie kończy się w pierwszej klatce bitwy. `ClickTracker` pomija kliknięcia, których początek lub koniec przypada pod bitwą, a plakietki i podpowiedź trasy nie reagują.
5. PRAWDA. Pauza, prędkość, koniec walki, zmiana rozmiaru i nowa sesja w trakcie przeciągania mają testy; różnice są opisane. W web `finished` i ekran końca pojawiają się w tym samym wywołaniu, więc blokada od końca walki jest wierna.
6. PRAWDA. Fixture „drag with a held key”: ruchy się sumują, tak jak w web.
7. PRAWDA. Ten sam fixture przechodzi przez prawdziwy `input.js` (node) oraz przez `parse_input` i `handle_cmd` / `tick_frame` (Rust). To dwa testy spięte wspólnym plikiem. Test obrazu wykonał się na adapterze: przy mutacji A padł na porównaniu klatek.

## TESTY

| Bramka | Mój wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 257 ok, 0 błędów, 6 pominiętych (jak w raporcie Operatora) |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | bez błędów |
| `cargo fmt --check`, `git diff --check` | bez błędów |
| `node --test` frontu | 590 ok, 0 błędów, 1 pominięty |
| `tsc --noEmit`, `npm run check` | bez błędów |
| Generator fixture | wynik bajt w bajt równy `battle-mouse.json` |

**Web w Chromium 159**, uruchomione przeze mnie na źródłach z pinu: 1215 kroków, 858 zdarzeń `isTrusted`, 0 różnic, największe odchylenie 7,1e-15.

**Własne mutacje** (testy `battle_camera`, `siege_tests`, `map_click`; bez mutacji 76 ok):

| Mutacja | Testy, które padły |
|---|---|
| Mysz nie dochodzi do kamery bitwy | 4: zgodność z web, koniec bitwy w trakcie, szturm, obraz |
| Bitwa nie kończy przeciągania mapy (`runtime.rs:1196`) | 1: `a_drag_of_the_map_ends_when_a_battle_opens` |
| Odwrócony kierunek kółka | 2: zgodność z web, szturm |

**Próbne scalenie** (`git merge-tree`) bez konfliktów z `claude-wip/d2-panel-miasta` @ `ec96c815e8` i z lokalną kopią `rust-port-wip/civ3-claude-20261220` @ `017eafde09`. Scalonego kodu nie kompilowano.

Nie powtórzyłem pomiaru PRZED (252 testy) ani mutacji B, C, D, E, G i mutacji `input.js` z raportu Operatora.

## UWAGI (nie wymagają Obrony)

1. **Powiększenie UI w web nie jest w tabeli.** `hud.ts:506-534` skaluje `body` od 85% do 150%. Według kodu `clientHeight` pola maleje wtedy `z` razy, a `clientX/Y` zostają w pikselach okna, więc przeciąganie jest `z` razy szybsze. Okno 3D tego powiększenia nie stosuje. Przy domyślnych 100% nie ma różnicy. Nie zmierzono w przeglądarce. Warto dopisać wiersz przy najbliższej zmianie tabeli.
2. **Tryb ręczny.** Stała `manual = false` w `battle_camera.rs` jest dziś zgodna z silnikiem (`manual_mode: false`, generał daje `ManualModeNotPorted`). Temat trybu ręcznego musi ją zmienić.
3. **Stopka commita** odbiega od dispatchu (zawiera nazwę modelu). Operator to zgłosił i uzasadnił ustawieniami sesji.
4. **NIE_ZMIERZONO:** prawdziwe okno Tauri (zakaz uruchamiania), w tym puszczenie przycisku poza oknem i `deltaY` w WebView2 i WebKitGTK.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
