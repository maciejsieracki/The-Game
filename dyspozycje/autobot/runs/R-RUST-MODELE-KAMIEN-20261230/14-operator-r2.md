STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-RUST-MODELE-KAMIEN-20261230
GOAL: modele epoki kamienia w rust-port/renderer wyglądają 1:1 jak nowe modele web z a3e12ef35.

Runda 2 usuwa jedyną blokadę z rundy 1: czerwony test `src-tauri` po scaleniu meshy jednostek.
Port modeli (runda 1, `10-operator-r1.md`) bez zmian; Evaluator i Final Control oceniają cały temat.

## Ustalenie 1 (DOPISEK RUNDY 2) - wykonane

`src-tauri/src/gpu3d/runtime.rs`, test `large_map_draw_list_is_cached_and_frames_match`, jedna asercja
(reszta pliku bez zmian):

```rust
        // As in the web, the meshes of a unit model are merged into a few per
        // token instead of one per part, so the list is shorter: 211 batches
        // measured (the lower bound was 400).
        assert!(
            (150..=600).contains(&batches) && draws <= batches,
```

Przed zmianą (na `06648b39e`, sam ten test): czerwony, `168x120 draw list: 211 batches, 211 draw calls`.
Po zmianie: zielony, w pełnym przebiegu `src-tauri`.

## ZMIANY/COMMIT

- `48fe8835f326d824e06c6709a71059c4b92c3e56` - asercja (1 plik, +4 / -1);
- commit tego raportu (ten plik).

Zmiany tematu poza `rust-port/renderer/**` i katalogiem runu: `.github/scripts/web-pins.tsv` (jeden wiersz),
`.github/workflows/rust-renderer.yml` (komentarz o pinie), `src-tauri/src/gpu3d/runtime.rs` (ta asercja).
Wszystkie trzy są na allowliście z dopisków. `gra/` bez zmian.

## TESTY

Wszystkie na kodzie z `48fe8835f`.

| bramka | runda 1 | runda 2 |
|---|---|---|
| `src-tauri` `--features gpu3d` (opt-level 1, REQUIRE_GPU=1, serial) | 380 / 1 / 11 | **381 / 0 / 11** |
| `src-tauri` clippy `-D warnings` (domyślne i gpu3d), `fmt --check` | nie podane | czyste |
| renderer `cargo test` | 858 / 0 / 2 | 858 / 0 / 2 |
| renderer `--features gpu --test-threads=1` | 1003 / 0 / 3 | 1003 / 0 / 3 |
| renderer clippy 1.100.1 (bez i z gpu), `fmt --check` | czyste | czyste |
| `cargo +1.88 check --locked --all-targets` (renderer bez i z gpu, client) | OK | OK |
| `rust-port/client` testy, clippy, fmt | "36 / 0" | 293 / 0 / 0, czyste |
| `web_compare` `run.sh all` medium | 71/71 | 71/71, 0 FAIL |
| `web_compare` `run.sh all` high | 71/71 | 71/71, 0 FAIL |
| `check-web-compare-high.mjs` | OK | OK (71 / 71, 0 wyjątków) |
| `web-compare-pin.test.mjs` | 3/3 | 3/3 |
| `git diff --check 68d4d78ca..HEAD` | czyste | czyste |
| `bramki-przed-push.mjs` | 17 zielonych, actionlint niesprawdzony | 17 zielonych, 0 czerwonych, actionlint niesprawdzony |

Testy cargo na toolchainie 1.100.1 (jak CI). Format: passed / failed / ignored.
Client: temat nie zmienia plików clienta; 36 z rundy 1 to liczba jednej binarki testowej, 293 to suma.

`bramki-przed-push.mjs` kończy się kodem 2 ("NIEPEŁNY"): brak narzędzi `actionlint` i `shellcheck`.
Bramki długie, których skrypt nie uruchamia (renderer, client, src-tauri), uruchomiono osobno (tabela).

Negatyw "stary model zamiast nowego": test danych `the_old_model_instead_of_the_new_one_is_a_difference`
przeszedł w przebiegu renderera. Negatywu obrazowego (`STONE_PIN=`) w tej rundzie nie powtarzano;
kod renderera nie zmienił się od rundy 1.

## Uwagi dla Evaluatora i integracji

1. Do oceny nadal: zmiana metody porównania `unit_set_*` (pionowa orientacja GL) i zmiany w istniejących
   testach, opisane w `10-operator-r1.md`.
2. Medium `Taran#owner`: SSIM 0.9015 przy progu 0.9 (high: 1.0000). Mały margines, progi bez zmian.
3. Integracja: wip poszedł do przodu od bazy tematu. Próbny merge (`git merge-tree`, lokalny ref
   `origin/rust-port-wip/civ3-claude-20261220` = `7a13ba2c2`, bez fetch z mojej strony) daje konflikty w:
   `.github/workflows/rust-renderer.yml`, `rust-port/renderer/src/gpu/rivers.rs`,
   `rust-port/renderer/tests/gpu_web_compare.rs`, `tools/web_compare/README.md` i `run.sh`
   (oba w `rust-port/renderer`). Wip zmienia też `src-tauri/src/gpu3d/runtime.rs` (scala się sam),
   więc po scaleniu trzeba powtórzyć bramki, w tym ten test. Nie mergowałem.
4. Czerwony `map_flat` w CI na bazie to osobny temat; lokalnie `map_flat` przeszedł w medium i high.

Katalogi budowania (`.target`), roboczy `web_compare`, `node_modules` frontendu i pliki tymczasowe bramek
usunięte po bramkach. Logi: `scratchpad/tmp-kamien/log-r2/`.

BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator, potem Final Control dla całego tematu.
DEPLOY/PUSH: NIE WYKONANO
