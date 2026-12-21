STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M13-B-20261221
GOAL: port 1:1 villages.ts (pin 07d2fbd72) -> mapgen/villages.rs z wektorami z weba
ZMIANY/COMMIT: 6cea098fc; diff vs 350670522 = 4 pliki, wszystkie w allowliscie (villages.rs, p6_m13_b.rs, vectors/gen + json); mod.rs/starts.rs/gra/ bez zmian.
TESTY: p6_m13_b 5/5, p6_m00_skeleton 5/5, p6_m13_a 3/3; fmt --check OK; clippy --all-targets -D warnings OK; git diff --check OK. Wektory odtworzone niezaleznie z pinu (git archive 07d2fbd72): maps=32 cases=432 fn=576, cmp = IDENTYCZNE z web-villages.json. Przeglad linia po linii: lcgNext (u32 wrapping = JS >>>0), Fisher-Yates (n-1 wywolan), semantyka NaN/Infinity (js_max, js_round, targetCount nieskonczony -> legacy), seed>>>0, wykluczenia terenu - zgodne. Mutacje wlasne (mnoznik LCG, < -> <= spacing, usuniecie Gory): wszystkie wywalaja test.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
