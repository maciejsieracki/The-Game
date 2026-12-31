STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-WARIANTY-20261230
GOAL: dla macierzy epoka x cywilizacja gracza x trudność x ręcznie wybrani przeciwnicy start w porcie = web (hex gracza, stolice, sloty, cywilizacje przeciwników, liczba i kolejność losowań).

ZMIANY/COMMIT: oceniony 60697ba86536093289dacfddb580bee5fe2c8cae (baza c9325479eb79e3276bdb7c96db1512faca8367bf). Evaluator nie poprawiał kodu i nie commitował; jedyny zapis to ten raport.

ZAKRES DIFFU (przeczytany w całości): 15 plików. Nowy test, generator i wektory, `tests/suites/{README.md,g04..g12.rs}`, dwa pliki runu. Całość w allowliście. `src/**`, `gra/`, `Cargo.toml` bez zmian. Zmiany w `suites` to przydział modułów (`generate.py --check` OK).

USTALENIA
1. `rust-port/engine/tests/p6_d4_start_variants.rs:11-12` (nagłówek, uzasadnienie pokrycia): zdanie, że mapa to jedyne miejsce, w którym web czyta trudność przed pierwszym miastem, jest nieprawdziwe. `applyMenuParams` ustawia też `startRevealRadius = startRevealRadiusForDifficulty(diff)` (pin, `main.ts:44381`), a `isInStartReveal` (`main.ts:12886-12895`) używa go przed pierwszym miastem. Port ma to w `playable.rs:1836-1844`, pilnuje tego `p4_364_bridge_layers.rs` (`promien_startu_z_trudnosci_wg_pinu`), a krąg pierwszego miasta w silniku to poz. 40. Różnicy port/web tu nie ma. Oczekiwana poprawka (tylko komentarz): napisać, że z trudności zależy z porównywanych tu wyników mapa (liczba wiosek, `generator.ts:678`), nie plan klastra; promień odkrycia startu też od niej zależy i jest poza tym testem.
2. `rust-port/engine/tests/p6_d4_start_variants.rs:7-8` (ten sam nagłówek): zestaw `dirty` opisano jako zawierający cywilizację spoza puli epoki. W żelazie pula to cały roster (15 z 15), więc 0 z 45 przypadków `dirty` ją zawiera (kamień 24 z 24, brąz 42 z 42; `gen_start_variants.mjs:143-145`). Oczekiwana poprawka: dopisać „kamień i brąz”.

KRYTERIA KOŃCA (mierzone samodzielnie we własnym worktree)
1. PRAWDA z poprawkami 1 i 2. 470 przypadków: `m-*` 444 (3 epoki x 8/14/15 cywilizacji x 3 trudności x 4 zestawy), `x-*` 18, `c-*` 8. Zestawy `auto`, `picked`, `one`, `dirty` dają parami różne wyniki w każdej z 148 kombinacji. W 148 z 148 grup wynik klastrów nie zależy od trudności, a skróty mapy są trzy różne. Brak przypadków z pustymi slotami lub bez startu.
2. PRAWDA. Wektory wygenerowałem od nowa z `git archive` pinu 07d2fbd72 (esbuild we własnym katalogu): 470 przypadków, 21 map, 135 wyników, `cmp` z plikiem w repo identyczny. Test sprawdza `genOpts`, wymiary i skróty mapy przed planem. Fragmenty `main.ts` w harnessie są wycinane po kotwicach; porównałem je z `applyMenuParams` i `doStartGame` pinu.
3. PRAWDA. Port = web na wszystkich wektorach, więc brak zmian kodu gry jest uzasadniony.
4. PRAWDA. Nowy test sam: 5/5 w 14,5 s, bez `#[ignore]`. Mutacje (tymczasowy cel `[[test]]`, wszystko cofnięte):

| mutacja | plik | wynik |
|---|---|---|
| epoka -> `"kamien"` | `playable.rs` | 4 czerwone, 1 zielony (kamień) |
| cywilizacja gracza -> `"rzymianie"` | `playable.rs` | 5 czerwonych |
| przeciwnicy -> `&[]` | `playable.rs` | 5 czerwonych |
| `Hard -> Normal` w `genOpts` | `playable_map_gen.rs` | 4 czerwone (`genOpts`) |
| generator sesji zawsze `Normal` | `playable_map_gen.rs` | 4 czerwone (mapa) |

5. PRAWDA. `p6_d4_player_cluster`, `p6_d4_start_hex`, `p6_d4_genopts_session` są w `suite_g04`, która przeszła.

LICZBA I KOLEJNOŚĆ LOSOWAŃ (niezależny pomiar; test w repo tego nie asertuje, co Operator zgłosił)
- Web: generator z `--draws`. Port: własny tymczasowy licznik w `domain/rng.rs::Mulberry32` i tymczasowy test, po pomiarze cofnięte.
- 470/470 logów [seed strumienia, liczba wywołań] identycznych; 1247 do 22357 wywołań, do 140 segmentów, 69 seedów. Zgodne z raportem Operatora.

PORÓWNANIE Z RAPORTEM OPERATORA: liczby przypadków, map, wyników, losowań, wyniki mutacji i bramek potwierdzone. Zdanie raportu o trudności jest zawężone słowami „przy mapie” i nie wymaga zmiany. Uwaga 3 raportu (DTO bez `civTypesCount`) jest poza GOAL; nie weryfikowałem jej.

TESTY (RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR)
- `suite_g04`: 383 passed, 0 failed, 4 ignored (1092 s z kompilacją, maszyna obciążona równoległymi tematami);
- `suite_g06` (z `p6_m00_skeleton`): 372 passed, 0 failed;
- `suite_guard`: 7 passed;
- `generate.py --check`: OK; `test_generate.py`: 7 OK;
- `cargo fmt --check`: OK; `cargo clippy --locked --all-targets -- -D warnings`: OK; `git diff --check`: OK;
- `check-new-code-en.mjs` (komenda z dispatchu): 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`, istniejące pole).
- Nie uruchamiałem pozostałych grup (`g01`-`g03`, `g05`, `g07`-`g12`); skompilował je clippy `--all-targets`.

SPRZĄTANIE: własny worktree, katalogi robocze i `CARGO_TARGET_DIR` usunięte; brak procesów w tle i mutacji.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawki 1 i 2, tylko komentarz w teście), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
