STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M13-B-20261221
GOAL: port 1:1 gra/src/map/villages.ts (pin 07d2fbd72) do rust-port/engine/src/domain/mapgen/villages.rs z wektorami z uruchomionego weba
ZMIANY/COMMIT: 6cea098fca5fab9073b243640754c9044a0bfbe9 (gałąź claude-wip/m13-b). Pliki: src/domain/mapgen/villages.rs, tests/p6_m13_b.rs, tests/p6_m13_b_vectors/{gen_m13b_vectors.mjs,web-villages.json}. mod.rs, starts.rs, gra/ bez zmian.
POMIAR PRZED: villages.rs = szkielet (same komentarze), brak testu p6_m13_b.
POMIAR PO: p6_m13_b 5/5 OK (432 przypadki placeVillages z dokładną liczbą wywołań LCG, 576 przypadków funkcji liczbowych porównanych bitowo f64 w tym NaN/Inf/ułamki/ujemne, stałe, niezmienniki, skrajne). p6_m00_skeleton OK, p6_m13_a OK, cargo fmt --check czysto, clippy --all-targets -D warnings czysto, git diff --cached --check czysto.
UWAGI: villages.ts używa lokalnego LCG (nie mulberry32; brak rand()), licznik = wywołania lcgNext (n-1). Wektory generowane z DOSŁOWNEGO villages.ts (tylko usunięte importy + licznik w lcgNext). Mutacje ręczne: 25 (LCG mnożnik/przyrost, shuffle, wykluczenia terenu x4, owned, <=, spacing, obozy, mnożniki trudności, max(1), round, break, land count, floor targetu, maska seeda, domyślne, NaN w max, early return) - WSZYSTKIE wywalają test; źródło przywrócone (diff z oryginałem pusty). Wejście hexes jako lista VillageHex w kolejności wstawiania (owned = wlasciciel !== null); API f64 dla liczb webowych.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
