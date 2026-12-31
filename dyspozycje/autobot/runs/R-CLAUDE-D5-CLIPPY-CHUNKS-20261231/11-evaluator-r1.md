# 11-evaluator-r1 — R-CLAUDE-D5-CLIPPY-CHUNKS-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-CLIPPY-CHUNKS-20261231
GOAL: `as_chunks` zamiast `chunks_exact` o stałym rozmiarze i usunięty wyjątek `[lints]`; obraz i zachowanie bez zmian.
RUNDY: 1/10

## ZMIANY/COMMIT

- Oceniany commit: `230107449a921ca2d79b7b123727bc51c4ba9a2b`, baza `da979c1a43641e9cb07902bf230dced276448bc8`. Kodu nie zmieniałem i nie commitowałem. Jedyny zapis w drzewie tematu to ten plik.
- Zakres: 61 plików = 59 plików kodu i `Cargo.toml` + 2 raporty runu. Wszystkie w allowliście. `Cargo.lock` i `gra/` bez zmian.
- Cały diff przeczytany. Zmiany są mechaniczne. Reszta po `.0` jest odrzucana tam, gdzie odrzucał ją `chunks_exact`. Jedyne użycie `remainder()` w bazie (`gpu/draw.rs`, `WordHash::bytes`) nadal hashuje resztę.
- Usunięte są tylko sekcje `[lints.clippy]` i `[lints.rust]` z obu `Cargo.toml`. Poza runami nic w repo (bez `gra/`) nie odwołuje się już do `chunks_exact_to_as_chunks` ani `unknown_lints`.
- Zostaje jedno `chunks_exact(width)` z rozmiarem zmiennym (`tests/jsmath_v8_parity.rs:26`).
- Scalenie z `origin/rust-port-wip/civ3-claude-20261220` (28 commitów po bazie): `git merge-tree` bez konfliktów. Wip nie zmienił od bazy `rust-port/renderer` ani `src-tauri`, więc nie doszły nowe miejsca dla lintu.

## TESTY (własny świeży worktree, lavapipe, prywatny target)

K1, clippy 1.100.1 na bazie z usuniętym `[lints]`:

| crate / cecha | `--lib` | `--all-targets` |
|---|---|---|
| renderer, domyślna | 23 | 49 |
| renderer, `gpu` | 29 | 95 |
| src-tauri, domyślna | 2 | 2 |
| src-tauri, `gpu3d` | 2 | 45 |

Zgodne z raportem operatora. Lista 140 miejsc (pliki i linie) zgadza się z moją.

K2: na commicie `clippy --locked ... -- -D warnings` w tych samych 8 konfiguracjach daje 0 ostrzeżeń.

K3, obraz: eksport `web_compare_scene_exports_rust_frame_and_map`, 87 scen x medium/high/low, przed i po. 261 renderów w każdym przebiegu, 0 błędów, 0 pominiętych. 924 pliki wynikowe (339 PNG) mają identyczne SHA-256 (`cmp`).

K3, testy renderera z `gpu` (`--test-threads=1 --nocapture`):
- przed: 1015 passed, 0 failed, 3 ignored; po: tak samo;
- nazwy testów identyczne, 0 `SKIPPED`, adapter llvmpipe;
- wypisane liczby pikseli (98 wierszy) identyczne.

K3, MSRV: `cargo +1.88.0 check --locked --all-targets` dla renderera (z `gpu` i bez) i src-tauri (z `gpu3d` i bez), wszystko rc=0.

K4 (na commicie):
- renderer, domyślna: 866 passed, 0 failed, 2 ignored;
- src-tauri, domyślna: 85 passed, 0 failed;
- src-tauri, `gpu3d`, `REQUIRE_GPU=1`, szeregowo: 399 passed, 0 failed, 14 ignored;
- `cargo +1.100.1 fmt --check` (renderer, src-tauri): zielone;
- `check-new-code-en.mjs --mode error --base da979c1a43...`: 0 trafień;
- `bramki-przed-push.mjs --base da979c1a43...` po `npm ci`: wszystkie 14 szybkich bramek zielonych (w tym strażniki i `git diff --check`).

Nie sprawdzałem: przebiegu bazowego testów src-tauri i renderera bez `gpu` (liczby porównałem z raportem operatora), strony webowej `run.sh` w Chromium (web bez zmian, klatki Rust identyczne), buildu na Windows (tylko CI).

## UWAGI (nie wymagają Obrony)

1. Clippy 1.97 (domyślny w kontenerze) daje w rendererze `needless_range_loop` w `tests/cities_revolt_web.rs:230`. Plik nie jest zmieniony w tym temacie, a CI używa 1.100.1, gdzie jest zielono. src-tauri na 1.97 jest zielone. Zgodne z uwagą operatora.
2. Raport operatora mówi, że w logach GPU nie ma ani jednego `SKIPPED`. W moim logu `gpu3d` z `--nocapture` jest jeden, z testu spoza GPU (`save_slots::tests::permission_denied_on_disk_...`, uruchomienie jako root). Obrazu to nie dotyczy.

Sprzątanie: mój worktree i `CARGO_TARGET_DIR` usunięte.

BLOKADY: brak
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
