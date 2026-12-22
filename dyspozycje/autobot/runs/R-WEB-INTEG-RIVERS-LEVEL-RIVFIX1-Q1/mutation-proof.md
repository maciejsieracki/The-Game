# Dowód mutacji r3 — river-orphan-flags-test (szybki test jednostkowy)

Test: gra/tools/river-orphan-flags-test.cjs (syntetyczna mapa 8x6, wywołanie wyeksportowanego `clearUnreachedRiverFlags`).

| Wariant | Wynik | Czas |
|---|---|---|
| Bez mutacji (kod z `export`) | WYNIK: 9 pass / 0 fail, exit 0 | 0,115 s |
| MUTACJA: `return;` jako pierwsza instrukcja ciała `clearUnreachedRiverFlags` (kopia pliku w gra/src/map/gen-helpers.ts, oryginał zachowany w scratchpad i przywrócony `cp`) | WYNIK: 6 pass / 3 fail, exit 1; FAIL: (a) pojedyncza sierota 6,4; (a) sierota 1,4; (a) sierota 2,4 | 0,119 s |
| Po przywróceniu | WYNIK: 9 pass / 0 fail, exit 0 | 0,115 s |

Po przywróceniu `git diff --stat -- gra/src` = `gra/src/map/gen-helpers.ts | 1 insertion(+), 1 deletion(-)` (wyłącznie słowo `export`).

Przypadki (b) heks na trasie i (c) wąs osiągalny z trasy zostają zielone także po mutacji — słusznie (funkcja ich nie rusza);
chronią przed nadgorliwym czyszczeniem (np. mutacja „czyść wszystko” zaczerwieni (b)/(c)).
Stary wolny sweep 18/10 konfiguracji: `node tools/river-orphan-flags-test.cjs --sweep` (domyślnie wyłączony, poza bramkami; wg r2 NIE czerwieni się po tej mutacji).
