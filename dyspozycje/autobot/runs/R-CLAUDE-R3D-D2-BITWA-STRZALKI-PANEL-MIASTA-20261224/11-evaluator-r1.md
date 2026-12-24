# EVALUATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224
GOAL: Panel miasta otwarty pod bitwą zabiera strzałki lewo/prawo kamerze bitwy tak jak w web, niezależnie od tego, które okno ma fokus.

Cel jest osiągnięty. Nie ma wady do naprawy w zakresie tematu, Obrona niepotrzebna. Natywnej aplikacji nie uruchamiano: NIE_ZMIERZONO.

## ZMIANY/COMMIT

Oceniany commit: `2344f0e7db587abf99058074419e55f9d8eb72fd`. Przeczytałem diff kodu i testów względem `4cefd81483` (dispatch, na bazie `c8e1fe5c57`); z dużego fixture JSON przeczytałem dwie pierwsze sceny, a całość odtworzyłem generatorem.
9 plików, wszystkie z allowlisty. W `runtime.rs` zmieniona tylko droga wejścia i ogłaszanie stanu klawiszy. `main.ts`, `input.js`, `scene.rs`, `lib.rs`, `rust-port/` i `gra/` bez zmian. Evaluator niczego nie poprawiał ani nie commitował.

## KRYTERIA KOŃCA

1. PRAWDA. `tabela-strzalki.md` obejmuje wszystkie klawisze, fokus, panel i bitwę. Odwołania do web sprawdziłem na pinie: `cityUxFrame.ts:119-152`, `cityPanel.ts:10745-10774`, `battleScene.ts:3502-3504` i `:10802-10838`, `camera.ts:222-231` i `:278-281`, `main.ts:9704`, `:34285-34306`, `:44027`. Zgadzają się. Pozostałych wywołań zamknięcia panelu z tabeli nie sprawdzałem po kolei.
2. PRAWDA. W Rust bitwa nie dostaje klawisza zabranego przez panel (`runtime.rs:780`), a strażnik przepuszcza go do `main` (`window_keys.rs:101`). Strzałkę z okna 3D obsługuje w `main` jeden słuchacz (`cityPanelHost.ts:104`), a `mapWindowKeys.ts` oddaje ją tylko oknu „miasto czy jednostka”. Miasto zmienia się więc raz. Test z trzema miastami to potwierdza.
3. PRAWDA. `keyup` nigdy nie jest zabierany (`KeyEvent::switches_city` wymaga `down`), jak w web. Fixture ma 7 sytuacji × 2 strzałki × 2 okna, a po każdej scenie mapa i nowa bitwa stoją.
4. PRAWDA. Lista klawiszy w Rust jest tylko w `KeyEvent::switches_city`, reguła w publicznym `CameraRig::city_panel_takes`. Mapa i bitwa używają tej samej.
5. PRAWDA. Test frontu gra na prawdziwym `main.ts` i `input.js`, test Rust na tym samym pliku. Generator uruchomiony przeze mnie z pinu dał plik identyczny co do bajtu. Cofnięcie zmiany daje czerwone testy (niżej). Diff nie usuwa ani nie zmienia istniejących testów.
6. PRAWDA dla bramek lokalnych; bramki tylko-CI nie były uruchamiane.

## TESTY

Własny świeży worktree na ocenianym commicie, już usunięty.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 284 zaliczone, 0 błędów, 8 pominiętych (zgodnie z raportem) |
| `cargo clippy --all-targets -D warnings`, z `gpu3d` i bez | czyste |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (wszystkie pliki `src`, `tools`) | 730 zaliczonych, 0 błędów, 1 pominięty (zgodnie z raportem) |
| `tsc --noEmit`, `npm run check` | zielone |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | zielone |
| `tools/bramki-przed-push.mjs --base c8e1fe5c57` | kod 0: szybkie zielone, długie i tylko-CI nie uruchomione |

Stanu PRZED (281 i 729 testów) nie mierzyłem ponownie.

Własne mutacje na 44 testach `battle_camera`, `window_keys`, `camera` (3 z 3 czerwone):

| Mutacja | Czerwone testy |
|---|---|
| bitwa nie pyta o panel | 2 |
| strażnik bitwy bez wyjątku dla panelu | 2 |
| panel zabiera też `keyup` | 4 |

Próbne scalenie (`git merge-tree`): `claude-wip/d2-paski` bez konfliktu; `claude-wip/d2-mapa-ui` konflikt w `mod.rs` i `runtime.rs`, jak w raporcie Operatora.

## UWAGI (bez Obrony)

- Dvorak, fokus w oknie 3D: `,` na fizycznym W, `w` na przecinku i `v` na kropce zatrzymują kamerę, ale nie zmieniają miasta. W web miasto się zmienia. Operator opisał to w tabeli i w polu `webCity`. Klawisz idzie albo do `main`, albo do wątku rysowania (`mod.rs`, `take`), więc naprawa wymaga `input.js` albo kodu `mod.rs`, a oba są poza listą. Strzałek z GOAL to nie dotyczy.
- Escape z okna 3D podczas bitwy nie zamyka panelu miasta, w web zamyka. Tak było przed zmianą; słuszny kandydat na osobny temat.
- Wywołanie `publish_guards` w `thread_main` (`runtime.rs:1385`) nie ma testu, bo wymaga okna. Sprawdzone tylko czytaniem.
- Nagłówek `mapWindowKeys.ts` nie wymienia przecinka i kropki, które teraz też tędy przechodzą. Kosmetyka, można dopisać przy najbliższej zmianie pliku.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
