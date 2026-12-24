# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224
GOAL: Paski nad jednostkami w bitwie są zawsze zwrócone do kamery bitwy tak jak w web.

## Wynik

Cel osiągnięty. Każda klatka bitwy rysowana przez okno ma paski obrócone do kamery tej klatki, zgodnie z web. Nie znalazłem wady do naprawy. Obrona nie jest potrzebna; są dwie uwagi bez wpływu na kod.

## ZMIANY/COMMIT

Oceniony commit: `31f3f16aaa4a8e4619eb8421da564d7befb0dd4a` (kod w `94093fe6dd`), baza `c8e1fe5c57`. Przeczytałem cały diff kodu: 8 plików, wszystkie z allowlisty. `runtime.rs`, `siege_lead.rs`, `dynamics.rs` i `gra/` bez zmian. W plikach z testami są tylko dodane linie, żadnego istniejącego testu nie usunięto ani nie osłabiono. Evaluator nie zmieniał kodu i nie commitował.

## Kryteria końca

| Nr | Wynik | Co sprawdziłem sam |
|---|---|---|
| 1 | PRAWDA | Tabela ma wszystkie momenty z dispatchu. Kluczowe odnośniki do pinu się zgadzają: pętla `:9245-9293`, śmierć `:9910-9938`, `skip()` `:3680`, klawisz H `:10888`, krok `:8753-8772`. `fadingUnits` rzeczywiście nigdy nie dostaje elementu |
| 2 | PRAWDA | Pobrałem three 0.169.0 z npm i uruchomiłem generator na pliku z pinu: wynik identyczny co do bajtu z `battle-bars.json`. Generator uruchamia kod pinu i nie czyta Rusta. Test porównania zielony |
| 3 | PRAWDA | Dla jednostek na polu `dead` ustawia w pinie tylko `_removeUnitFromScene` (`:9913`), razem z `removed`; drugie miejsce (`:9356`) jest w niewykonywanej `_tickFades`, więc warunek `!u.removed` w porcie jest równoważny. Uciekająca jednostka nadal obraca pasek, w obu wersjach. Kolejność: kamera, paski, rysowanie |
| 4 | PRAWDA | Paski liczy tylko `render_texture`, a pętla woła ją tylko przy `Redraw` i `Reload`. Zmierzony koszt: 7,7 µs na klatkę przy 12 jednostkach, 5,2 µs przy 8 (CPU, build testowy) |
| 5 | PRAWDA | Własne mutacje niżej, na prawdziwym `World::render` |
| 6 | PRAWDA | Bramki niżej |

## TESTY

Własny świeży worktree, `REQUIRE_GPU=1`, lavapipe.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 284 zielone, 0 czerwonych, 9 pominiętych |
| `cargo clippy --all-targets --features gpu3d -- -D warnings` | kod 0 |
| `cargo clippy --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node tools/bramki-przed-push.mjs --base c8e1fe5c57` | kod 0; długie bramki i części tylko-CI skrypt pomija |

Stanu PRZED (281 zielonych) nie mierzyłem ponownie. Zgadza się z różnicą: 3 nowe testy i 1 pominięty pomiar.

| Mutacja Evaluatora | Czerwone nowe testy |
|---|---|
| `render_texture` bez obracania | 3 z 3 |
| obrót przed ruchem kamery | 3 z 3 |
| obracanie także martwych | 2 z 3 |

Mutacji „obrót po narysowaniu” z raportu Operatora nie powtarzałem.

Próbne scalenie: D2-40 (`2344f0e7db`) bez konfliktu. D2-35+56 (`e10335c261`) ma konflikt w `gpu3d/mod.rs`; ten sam konflikt daje sama baza, więc nie pochodzi z tego tematu.

## Uwagi (bez naprawy w tym temacie)

- Tabela nie wymienia przestawiania jednostki przy rozstawianiu (`_moveDeployUnit`, `battleScene.ts:17031-17044`). Okno nie ma jeszcze tej akcji, a obrót liczy się przy rysowaniu, więc po jej dodaniu zadziała bez zmian.
- W nowych testach prawdziwy obraz powstaje tylko dla części klatek; pozostałe test przepuszcza przez `drawn()`, które sam woła. Operator to opisał. Wywołanie w oknie chronią klatki idące przez `World::render`, co potwierdziły mutacje.

Natywna aplikacja: NIE_ZMIERZONO.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
