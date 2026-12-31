# 12 OBRONA, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230
GOAL: w stanie "cały ląd odkryty" i przy odsłoniętych rzekach klatka portu zgadza się z webem (ocean, rzeki, mgła) i pilnuje tego stała scena.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. `ribbon_data` (`rust-port/renderer/tests/gpu_web_compare/reveal.rs:201-216`) emituje teraz całą tablicę rysowanych indeksów (pusta: wstęga nierysowana), a `checkRevealData` (`rust-port/renderer/tools/web_compare/entry.ts:823-843`) porównuje ją element po elemencie z `g.index` weba. Ukryty mesh webu daje pustą tablicę. Dowód: sonda tymczasowa w `reveal.rs` przesunęła indeksy jednej wstęgi w `reveal_rivers` o 2 przy tej samej ich liczbie. Wynik rc 1: `ribbon at 20.609582901000977,11.56314480304718: index 0 is web 20, Rust 22`, `wrong: 1`. Sonda cofnięta przez kopię pliku. Bez sondy obie sceny przechodzą w medium i high, `indices` 408 (land) i 120 (rivers), `wrong: 0`.
2. PRZYJMUJĘ. `rust-port/renderer/tools/web_compare/README.md`: liczba 68 w wierszach 181, 432 i 1350; `reveal_land`, `reveal_rivers` dopisane do listy (wiersz 189); na końcu nowa sekcja "Fog reveal scenes" (od wiersza 2176) z ROI, pomiarem, porównaniem danych, `WEB_COMPARE_REVEAL=off|no-ocean|no-plane`, `WEB_COMPARE_REVEAL_DATA=1` i informacją, że `no-plane` przechodzi ROI. To samo przestarzałe "66 scenes" było w komentarzu `.github/workflows/rust-renderer.yml:282`; też poprawione na 68. `grep` nie znajduje już "66 scenes" w README ani w tym workflow.
3. PRZYJMUJĘ. Komentarz przy `check_reference` (`reveal.rs:458-461`) mówi teraz: asercje nie czytają sceny webowej, uruchamiają się w kroku Rust w `run.sh` (`WEB_COMPARE_SCENE=reveal_*`) przed renderem webowym, a zwykły `cargo test` rysuje domyślną scenę i je pomija. Potwierdzenie w kodzie: `tests/gpu_web_compare.rs` bierze scenę z `WEB_COMPARE_SCENE` (domyślnie pusta) i woła `reveal::run` tylko dla `reveal::draws(&scene)`.

## ZMIANY/COMMIT

`d3bd32ae6f6087fa1553b272a2e574d42bd955b7` (gałąź claude-wip/d1-mgla-lad, na bazie `9b11965c8`). Pliki: `rust-port/renderer/tests/gpu_web_compare/reveal.rs`, `rust-port/renderer/tools/web_compare/entry.ts`, `rust-port/renderer/tools/web_compare/README.md`, `.github/workflows/rust-renderer.yml` (tylko liczba w komentarzu). `src` rendererze, progi i `gra/` bez zmian.

## TESTY

Przed (commit `9b11965c8`, raporty 10 i 11): sceny `reveal_*` przechodzą; porównanie danych wstęg liczyło tylko indeksy. Po:

- `run.sh` `reveal_land reveal_rivers`, medium i high: rc 0, 18/18 ROI, `webOnly: 0`, dane `wrong: 0`. MAE / SSIM: medium 0.12 / 0.9934 i 0.06 / 0.9981, high 0.30 / 0.9928 i 0.10 / 0.9980.
- Negatywy (medium): `off` rc 1 (ROI FAIL w obu scenach), z danymi 219 i 1 różnic; `NO_RIVERS` rc 1, z danymi 8 i 1; `no-ocean` rc 1, z danymi 3; `no-plane` ROI PASS (rc 0), z danymi rc 1 (`backdrop meshes: web 5, Rust 4`). Negatywów w high w tej rundzie nie powtarzałem.
- `run.sh all` (68 scen) nie powtarzałem: zmiana w `entry.ts` leży w `checkRevealData`, wołanym tylko dla `sc.revealData`, czyli dla dwóch scen `reveal_*`.
- `cargo test --locked --all-targets -- --test-threads=1`: 854 PASS, 0 FAIL, 2 ignored.
- To samo z `--features gpu --no-fail-fast`: 999 PASS, 0 FAIL, 3 ignored, 0 SKIPPED.
- `cargo fmt --check`, `cargo +1.100.1 clippy --all-targets -- -D warnings` (bez cech i z gpu), `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (68/68). `node --test` strażników web_compare i po-lint: 118 PASS, 0 FAIL.
- `actionlint` z shellcheck na zmienionym workflow: rc 0. `git diff --check`: rc 0.
- `node tools/bramki-przed-push.mjs`: 13 szybkich zielonych (w tym i18n-kod-en), czerwonych brak; WYNIK NIEPEŁNY: `actionlint` bez narzędzia na PATH (uruchomiony osobno, wyżej) i `frontend-v2-*` bez node_modules (temat nie dotyka frontendu).
- Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (wymagane po zmianie `src`, a `src` bez zmian).

Sprzątanie: `.target` worktree i mój katalog roboczy web_compare usunięte.

## Uwaga poza zarzutami

Evaluator wskazał pomyłkę w raporcie 10: `explored_set_for_render` jest w `rust-port/engine/src/domain/state.rs` od wiersza 1029, nie `:1001-1009`. Sprawdzone, ma rację co do początku funkcji. Raportu 10 nie zmieniałem.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Final Control. Osobny temat poza tą allowlistą (bez zmian wobec raportu 10): przełącznik "odkryj ląd" (M) w silniku i oknie.
DEPLOY/PUSH: NIE WYKONANO
