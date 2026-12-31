# 11-evaluator-r1 — R-CLAUDE-D5-OBOZY-PARYTET-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231
GOAL: Poz. 152: rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, game/barbarians.ts), różnice z plik:linia po obu stronach. Naprawa silnika poza zakresem.
ZMIANY/COMMIT: oceniany commit 38ace77b1bb4ba4ee007eda4877d5338be6faf9b (gałąź claude-wip/d5-obozy). Diff względem bazy b8c6bb409e mieści się w allowliście (`rust-port/engine/tests/**` + katalog runu): `tests/barbarian_camps_gen_web_vectors.mjs`, `tests/barbarian_camps_web_vectors.rs`, `tests/fixtures/barbarian_camps_web_vectors_07d2fbd72.json`, `tests/suites/g06.rs` (+2 linie), `runs/.../10-operator-r1.md`. `src/`, `gra/`, `WERSJE.md` nietknięte. Evaluator nie zmieniał kodu ani nie commitował; worktree oceny usunięty po pomiarach.

TESTY (wykonane przez Evaluatora we własnym świeżym worktree, detach na 38ace77b1b):
- Generator `node rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs` (TypeScript z `src-tauri/frontend-v2/node_modules` po `npm ci` w worktree oceny): dwa przebiegi identyczne (`cmp`), wyjście identyczne z commitowanym fixture (`cmp`). Pin `07d2fbd72` istnieje w repo. Web zweryfikowany przez `git show`.
- `python3 tests/suites/generate.py --check`: OK.
- `git diff --check b8c6bb409e 38ace77b1b`: OK.
- `node tools/i18n/check-new-code-en.mjs --base b8c6bb409e --head 38ace77b1b`: 0 trafień, 643 linie dodane w 3 plikach sprawdzone (exit 0). Ta bramka K3 nie była uruchomiona przez Operatora.
- `rustfmt +1.100.1 --edition 2021 --check` na nowym `.rs`: OK (domyślnie też OK).
- `cargo test --locked --test suite_g06 barbarian_camps_web_vectors` (domyślny toolchain stable 1.97.0, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0): 9 passed, 0 failed (real 5m18s, user 8m49s).
- `cargo test --locked --test suite_guard`: 36 passed.
- Nie uruchomiono `cargo +1.100.1 clippy` (patrz finding 2). Nie uruchomiono mutacji (Operator raportuje dwie, z czerwienią testów).
- Wyniki rozbieżności zweryfikowane czytaniem kodu web: `gra/src/game/barbarians.ts:781-783` (`isImpassableTerrain` = woda + Gory), `:1053` (`spawnCamps` iteruje `Object.keys(map.hexes)`), `:1479-1507` (`freeAdjacentHex`: ring 2 w kolejności HEX_NEIGHBORS, sort stabilny po dystansie, pierwszy wolny = (2,0) w case `tick-ring1-blocked-ring2-order`). Port: `rust-port/engine/src/domain/barbarians.rs:76-78` (`is_passable_land` wyklucza Tundra), `:441` (kandydaci spawnu), `:490`, `:508` (pierścienie), `:663`; ring 2 w BTreeSet (`free_adjacent_land`). Test `known_divergence_ring_two_spawn_choice` (rust `barbarian_camps_web_vectors.rs:288-304`) pinuje (-2,0) vs (2,0).
- Zgodność web: spawn bez tundry dla 5 seedów i z istniejącym obozem — testy parity zielone; mieszane mapy i bez tundry dają identyczne wyniki web (kandydaci ci sami zbiór heksów, tylko etykieta terenu się zmienia), co jest zgodne z kodem web.

BLOKADY: brak blokad wykonania. Defekty zgodności z kryteriami K1/K3 poniżej.

Ustalenia (kryteria z dispatchu):
1. K1 niespełnione literalnie: „porównanie spawn i tick na kilku seedach”. Tick jest porównany tylko na jednej płaskiej mapie (`tests/barbarian_camps_gen_web_vectors.mjs:219` `const flatTiles = rectTiles(0, -5, 5, -5, 5, true);`, używana w `:256` `tiles: flatTiles` dla wszystkich pięciu przypadków tick). Brak przypadków tick na mapach z mieszanym terenem i z wielu seedów, mimo że spawn ma pięć seedów. Oczekiwana poprawka: dodać przypadki tick na `rectTiles(seed, ...)` dla co najmniej kilku seedów (z kontrolą obozów i jednostek jak w przypadkach płaskich), wygenerować fixture ponownie tym samym generatorem, dopisać asercje parity w `barbarian_camps_web_vectors.rs` (lub jawnie pinować rozbieżność z plik:linia, jeśli web i port się różnią, np. przez D-1 na tickach z Polarny), zaktualizować raport o pokrycie tick.
2. K3 niespełnione dla clippy: wymóg „clippy/fmt 1.100.1”. Operator uruchomił `cargo clippy --locked --test suite_g06 -- -D warnings` na domyślnym toolchainie 1.97.0 (raport: „cargo clippy” bez wersji), a w raporcie sam pisze, że 1.100.1 nie był sprawdzony. Oczekiwana poprawka: uruchomić `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` (i `cargo +1.100.1 fmt --check` na plikach tematu) z prywatnym CARGO_TARGET_DIR, wynik wpisać do TESTY. Evaluator sprawdził samo `rustfmt +1.100.1`, które jest OK.
3. Raport Operatora, sekcja TESTY, wymienia `tools/i18n/check-new-code-en.mjs` jako „nie uruchamiano”. Evaluator uruchomił go poprawnie (0 trafień), więc to nie jest defekt kodu, lecz braka w raporcie. Oczekiwana poprawka: wpisać wynik tej bramki i jej komendę do raportu (po poprawce z pkt 1 i 2 ponownie).
4. Uwaga (nie wada, otwarte ryzyko zapisane przez Operatora w D-3): parytet spawnu zachodzi dla mapy wstawianej w kolejności (q, r) rosnąco; kolejność realnej mapy gry nie jest zweryfikowana. Oczekiwana poprawka w tym temacie: nie wymagana; wpisać jawnie w raporcie, że pin D-3 zależy od kolejności wstawiania realnej mapy, o ile nie da się jej sprawdzić w tym temacie.

RUNDY: 1/10 (wynik FAIL; runda 2 do Operatora z tym samym ID, zakres: pkt 1 i 2 oraz aktualizacja raportu z pkt 3)

NASTĘPNY KROK: Operator poprawia pkt 1 i 2 w allowliście (`rust-port/engine/tests/**`, katalog runu), commit na `claude-wip/d5-obozy`, potem Evaluator (runda 2) i Final Control. Bez zmian w `src/` silnika (D-1, D-2 pozostają pinami, nie naprawami; naprawa poza tematem).

DEPLOY/PUSH: NIE WYKONANO
