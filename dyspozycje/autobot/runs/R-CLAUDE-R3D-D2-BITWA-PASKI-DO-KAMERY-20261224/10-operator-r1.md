# Operator, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224
GOAL: Paski nad jednostkami w bitwie są zawsze zwrócone do kamery bitwy tak jak w web.

## Wynik

Przed zmianą okno nigdy nie obracało pasków. Stały pionowo, przodem do +Z, także przed pierwszym ruchem kamery. Teraz każda narysowana klatka bitwy ma paski obrócone do kamery tej klatki, z obrotem równym web do 1e-9.

## ZMIANY/COMMIT

Commit kodu: `94093fe6dd89c3895e557a315a7429431dfbbbef`. Raport jest w następnym commicie, tylko dokument.

| Plik | Zmiana |
|---|---|
| `src-tauri/src/gpu3d/battle.rs` | `BattleOverlay::drawn` obraca paski jednostek z pola (`billboard_all`), a `render_texture` woła je tuż przed rysowaniem |
| `battle_camera.rs`, `siege_tests.rs` | 3 nowe testy i 1 pomiar (`#[ignore]`) |
| `testdata/gen-battle-bars.cjs`, `battle-bars.json` | liczby z kodu pinu uruchomionego na three r169 |
| `runs/<ID>/tabela-paski.md` | tabela momentów z kryterium 1 |

`runtime.rs`, `siege_lead.rs` i `dynamics.rs` bez zmian: `World::render` już wołało `render_texture`, a `billboard_all` pasuje do pinu.

Obrót jest przy rysowaniu, a nie w kroku kamery. Web robi to samo: najpierw kamera, potem `lookAt`, potem `renderer.render` (`battleScene.ts:9280-9291`). Obejmuje to też klatkę, która otwiera bitwę po odświeżeniu mapy i nie przechodzi przez krok kamery.

## Kryteria końca

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-paski.md`. Jedna RÓŻNICA: przyspieszenie `_runFastForward`. Okno nie ma jego klatek, bo `SkipSiegeBattle` od razu daje koniec bitwy |
| 2 | PRAWDA | `bars_of_every_drawn_frame_face_the_camera_like_the_web`: 6 bitew, 139 klatek web; klawisze, przeciąganie, kółko, `+`/`-`, krok jednostki |
| 3 | PRAWDA | martwa jednostka traci pasek i zachowuje ostatni obrót (`:9289`, `:9910-9938`); kolejność potwierdza mutacja „przed kamerą” |
| 4 | PRAWDA | klatka bez zmian ma plan `Present` i nie liczy pasków. Koszt w największej bitwie z testów (12 jednostek): 7,7 µs na narysowaną klatkę, CPU, build testowy bez optymalizacji |
| 5 | PRAWDA | testy na prawdziwym `World` i `World::render`, czerwone po obu wymaganych mutacjach |
| 6 | PRAWDA | bramki niżej; istniejących testów nie zmieniono |

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 281 zielonych, 0 czerwonych, 8 pominiętych | 284 zielone, 0 czerwonych, 9 pominiętych |
| `cargo clippy --all-targets --features gpu3d -- -D warnings` | nie mierzono | kod 0 |
| `cargo clippy --all-targets -- -D warnings` | nie mierzono | kod 0 |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czyste |
| `node tools/bramki-przed-push.mjs --base c8e1fe5c57` | nie mierzono | kod 0; długie i tylko-CI nie uruchomione przez skrypt |

Testy szły z `REQUIRE_GPU=1` na lavapipe. Bramek renderera i frontendu nie uruchamiano, bo te katalogi się nie zmieniły.

Mutacje (cofnięte z kopii pliku, zgodność sprawdzona `cmp`). Uruchamiane były 3 nowe testy i istniejący `moved_camera_changes_the_battle_picture`:

| Mutacja | Czerwone nowe testy |
|---|---|
| `render_texture` bez obracania pasków | 3 z 3 |
| obrót przed ruchem kamery | 3 z 3 |
| obrót po narysowaniu | 1 z 3 (test obrazu) |
| obracanie także martwych | 2 z 3 |

## Ograniczenia pomiaru

- Pełne rysowanie bitwy trwa w buildzie testowym kilka sekund. Prawdziwy obraz powstaje więc dla dwóch pierwszych klatek każdej bitwy z danych web, dla startu, pominięcia i ekranu końca szturmu oraz w teście obrazu. Pozostałe klatki przechodzą przez `drawn`, czyli scenę, którą `render_texture` oddaje do GPU.
- W teście szturmu nie ma liczb z three. Sprawdza on definicję `lookAt`: przód paska patrzy w kamerę, bok jest poziomy.
- Dane web mają płaskie pole i 4 jednostki. Rzeźba terenu zmienia tylko wysokość paska.
- Idąca jednostka rusza w web o jedną klatkę później niż w oknie, bo krok w web wykonuje się po rysowaniu. Było tak przed tym tematem i nie zmieniałem tego. Test porównuje dla niej kolejne pozycje z obrotami, a nie numer klatki.
- Natywna aplikacja: NIE_ZMIERZONO.

## Próbne scalenie (`git merge-tree`)

| Gałąź | Wynik |
|---|---|
| D2-40 `claude-wip/d2-strzalki-panel` 2344f0e7db | bez konfliktu |
| D2-35+56 `claude-wip/d2-mapa-ui` e10335c261 | konflikt w `gpu3d/mod.rs`; ten sam konflikt daje sama baza c8e1fe5c57, ten temat nie zmienia `mod.rs` |

Scalonych wersji nie kompilowano.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
