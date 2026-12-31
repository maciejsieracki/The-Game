STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231
GOAL: Poz. 152 (D5): rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, gra/src/game/barbarians.ts), różnice z plik:linia po obu stronach; naprawa silnika poza tematem.

ZMIANY/COMMIT: Final Control nie commituje i nie zmienia kodu. Audytowany stan: 03bb5145d7171126e4a2da0724c45fb9cfe9a34d (gałąź claude-wip/d5-obozy), merge-base z bazą b8c6bb409e. Zakres diff (b8c6bb409e..03bb5145d7), 7 plików, 29213 linii dodanych, wszystkie w allowliście (rust-port/engine/tests/** oraz katalog runu): barbarian_camps_gen_web_vectors.mjs, barbarian_camps_web_vectors.rs, fixtures/barbarian_camps_web_vectors_07d2fbd72.json, tests/suites/g06.rs (+2 linie), 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md. Poza allowlistą: brak. Zmiany w gra/ i w rust-port/engine/src: brak. Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-5-OBOZY-PARYTET-20261231-r1 (usuwany na końcu).

TESTY (wszystko na 03bb5145d7, polecenia z katalogu rust-port/engine, CARGO_TARGET_DIR prywatny w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0):
- Regeneracja wektorów: TYPESCRIPT_MODULE=<typescript@5 w scratchpad fc-ts> node tests/barbarian_camps_gen_web_vectors.mjs > fixture. EXIT=0, wynik bajt-w-bajt identyczny z committed fixture (cmp). 27 przypadków.
- cargo +1.100.1 test --locked --test suite_g06 barbarian_camps: 10 passed, 0 failed, EXIT=0.
- cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings: EXIT=0, 0 warningów.
- cargo +1.100.1 fmt --check: EXIT=0. rustfmt +1.100.1 --check (plik testu): EXIT=0.
- cargo +1.100.1 test --locked --test suite_guard: 36 passed, EXIT=0.
- python3 tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem", EXIT=0. python3 -m unittest discover -s tests/suites -p 'test_*.py': Ran 14 tests, OK.
- git diff --check b8c6bb409e 03bb5145d7: EXIT=0.
- node tools/i18n/check-new-code-en.mjs --base b8c6bb409e --head HEAD: 0 hit(s), 702 in-scope added lines in 3 files, EXIT=0 (Evaluator na 38ace77b1b: 643 linie, 0 trafień, zgodne).
- Mutacja czerwieni: w worktree (kopia pliku, przywrócona, git status czysty) rust-port/engine/src/domain/barbarians.rs:490 zmieniono `.is_some_and(|tile| tile.terrain.is_passable_land())` na `.is_some()` (ring 1 bez filtra terenu). Wynik: 9 passed, 1 FAILED (tick_on_mixed_seeds_matches_web), EXIT=101. Czerwień potwierdzona.

BLOKADY:
- Zarzut 1 (pełna analiza niżej): tick na Polarny nie jest objęty żadnym pinem ani realną asercją; test tick_on_mixed_seeds_matches_web przechodzi tylko dzięki kolejności kandydatów.
- Pomiar K2 w całości (różnice z plik:linia po obu stronach w raporcie) wymaga treści raportu Operatora/Obrony. Zgodnie z zakresem zadania katalogu raportów nie czytano, więc ten punkt nie jest mierzony (patrz tabela).

RUNDY: 1/10 (Final Control, runda 1). Limit nie przekroczony.

## Tabela kryteriów końca

Kryteria z dispatchu (00-dispatch.md, sekcja KRYTERIA): K1, K2, K3 (z podpunktami). Pomiar na 03bb5145d7.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: wektory z pinu wygenerowane skryptem zapisanym w repo testów | node tests/barbarian_camps_gen_web_vectors.mjs (TYPESCRIPT_MODULE=typescript@5); cmp z fixture: identyczny | spełnione |
| K1: porównanie spawn na kilku seedach | spawn_placement_matches_web_without_tundra_seeds (5 seedów) + spawn_with_existing_camp_matches_web_without_tundra: passed; spawn na mapach mieszanych: known_divergence_tundra_is_not_camp_terrain_in_port (pin rozbieżności) passed | spełnione (5 seedów, bez tundry jako parytet; z tundrą jako pin) |
| K1: porównanie tick na kilku seedach | tick_on_mixed_seeds_matches_web: passed (10 przypadków: 5 seedów × z/bez tundry) | spełnione literalnie; zastrzeżenie: pokrycie tundry i gałęzi nadmorskiej niewystarczające (zarzut 1) |
| K2: każda różnica z plik:linia po obu stronach (w pliku testu) | grep komentarzy pinów: known_divergence_ring_two_spawn_choice (test:312-314) podaje ścieżki bez numerów linii po obu stronach; known_divergence_web_result_depends_on_insertion_order (test:336-339) podaje linie tylko po stronie web (generator.ts:218-219, :267), strona port bez linii; known_divergence_tundra_is_not_camp_terrain_in_port (test:361-364) bez numerów linii po obu stronach | niespełnione w pliku testu (zarzut 1, pkt 3) |
| K2: naprawa silnika poza tematem | git diff --stat b8c6bb409e 03bb5145d7 -- rust-port/engine/src gra: pusty | spełnione |
| K3: mutacja czerwieni | patrz TESTY (barbarians.rs:490, EXIT=101, 1 FAILED) | spełnione |
| K3: clippy 1.100.1 | cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings: EXIT=0 | spełnione |
| K3: fmt 1.100.1 | cargo +1.100.1 fmt --check: EXIT=0; rustfmt +1.100.1 --check: EXIT=0 | spełnione |
| K3: suite_guard | cargo +1.100.1 test --locked --test suite_guard: 36 passed | spełnione |
| K3: generate --check | python3 tests/suites/generate.py --check: OK, EXIT=0 | spełnione |
| K3: git diff --check | git diff --check b8c6bb409e 03bb5145d7: EXIT=0 | spełnione |
| K3: check-new-code-en (nazwy i komentarze po angielsku) | check-new-code-en.mjs --base b8c6bb409e --head HEAD: 0 trafień, EXIT=0 | spełnione |
| K2: każda różnica z plik:linia w raporcie (12-obrona-r1.md, 10-operator-r1.md) | nie mierzono: katalog raportów poza zakresem FC | NIE DA SIĘ ZMIERZYĆ (powód: zakres zadania wyklucza czytanie katalogu raportów; sprawdzenie wymaga treści raportu) |

Kryteria niemierzalne osobno: K2 (plik:linia w raporcie) z powodu j.w.

## Werdykty per zarzut

1. NAPRAW (zarzut uzasadniony; odpowiedź PRZYJMUJĘ jest tylko częściowo prawdziwa).
Fakty:
- Test i generator deklarują pokrycie tick na Polarny: generator barbarian_camps_gen_web_vectors.mjs:265-267 zapowiada, że warianty z tundrą "are recorded so the Rust side can pin whatever the port does with Polarny on tick"; test barbarian_camps_web_vectors.rs:283-284 i :301-305 asertuje równość stanu i spawnów z web także dla wariantów z tundrą.
- Równość na tych przypadkach zachodzi przypadkowo. Z fixture: w tick-mixed-seed-7777 (z tundrą) sąsiedzi ring 1 (1,-1) i (-1,1) są Polarny, ale pierwszym kandydatem jest (1,0) (równina), więc port i web wybierają to samo. W tick-mixed-seed-1 (z tundrą) Polarny jest na (0,1), ale wybierany jest (-1,0), bo (1,0) to płytkie morze i (0,1) nie jest pierwszym wolnym.
- Realna rozbieżność (wnioskowana z kodu, nie uruchamiana): web tickCamps barbarians.ts:1365 wywołuje freeAdjacentHex (pin 07d2fbd72); w ring 1 freeAdjacentHex→isFreeLand (barbarians.ts:1547-1552)→isImpassableTerrain (barbarians.ts:781-782) odrzuca tylko wodę i Gory, więc Polarny jest wolnym lądem. Port tick: barbarians.rs:551 wywołuje free_adjacent_land (barbarians.rs:481-490), które filtruje Terrain::is_passable_land (barbarians.rs:76-78), wykluczające Tundra. Dla przypadku kanonicznego: origin (0,0) z (1,0)=Polarny i resztą ring 1 zablokowaną lub niedostępną web wybiera (1,0), port wybiera inny hex albo żaden. Ta rozbieżność nie ma żadnego pinu ani asercji.
- Komentarz barbarian_camps_web_vectors.rs:361-364 twierdzi, że port wyklucza tundrę tylko na spawnie. Kod pokazuje, że wykluczenie działa też na tick, więc zakres pinu jest zbyt wąski.
- Gałąź nadmorska web (barbarians.ts:1358-1361, freeAdjacentWaterHex, TEMAT #15; 12 odwołań "naval" w pliku) nie jest w fixture (żaden przypadek nie ma naval) i nie ma jej w porcie tick (barbarians.rs:218 pole naval jest tylko w strukturze). Brak zarówno testu, jak i pinu rozbieżności.
Wymagana poprawka (Operator r2, to samo ID): (a) dodać przypadek tick, w którym Polarny jest pierwszym wolnym kandydatem ring 1 (web wybiera Polarny, port inny hex), wygenerować fixture tym samym generatorem, zapisać rozbieżność jako pin z plik:linia po obu stronach (barbarian_camps_web_vectors.rs); (b) naval: dodać przypadki naval albo wpisać jawnie do raportu wyłączenie z zakresu z plik:linia po obu stronach; (c) poprawić komentarz w teście i w generatorze tak, żeby nie twierdziły parytetu tundry na tick.

2. NAPRAW (zarzut wymagał pomiaru 1.100.1; FC wykonał go i wynik jest zielony).
Pomiar FC: clippy 1.100.1 -D warnings EXIT=0; fmt --check EXIT=0; rustfmt +1.100.1 --check EXIT=0. Operator w r2 wpisuje do TESTY te polecenia i wyniki (wersja toolchaina, EXIT). Bez zmian kodu.

3. NAPRAW (zarzut uzasadniony w formie raportu; wynik jest zielony).
Pomiar FC: check-new-code-en na HEAD (03bb5145d7): 0 trafień, 702 linie, 3 pliki, EXIT=0. Operator wpisuje komendę i wynik do raportu po poprawkach r2 (wynik trzeba powtórzyć na nowym HEAD).

4. ODDAL (bez wymogu zmian kodu, ale z korektą opisu).
Teza zarzutu "kolejność realnej mapy nie jest zweryfikowana" jest częściowo nieprawdziwa: gra/src/map/generator.ts:218 to `for (let r...)`, :219 `for (let q...)`, zapis hexes[key] w :267 (pin 07d2fbd72). Realna kolejność to r-outer. Port na tej kolejności różni się od web, co jest już pinowane (barbarian_camps_web_vectors.rs:353-358, assert_ne). Nie ma więc "otwartego ryzyka" w sensie niewiadomej: jest znana rozbieżność, którą raport ma wymienić jako known divergence z plik:linia po obu stronach (w kodzie test:341-358 podaje linie tylko po stronie web). Operator powinien to przeformułować w raporcie, nie zmieniać kodu. Nadal nieweryfikowane: czy po generatorze mapa gry nie jest przebudowywana w innej kolejności kluczy (Object.keys); to wymaga osobnego pomiaru, nie blokuje r2.

DO DECYZJI CZŁOWIEKA: brak. Web rozstrzyga wszystkie punkty powyżej (kolejność, tundra, pętle ring 1/2); nie ma pytania spoza gry.

## Ustalenia do naprawy (dla Operatora, runda 2, to samo ID)

1. Tick + Polarny: brak pinu rozbieżności i fałszywy parytet na wariantach z tundrą. Plik: rust-port/engine/tests/barbarian_camps_web_vectors.rs:283-308 (tick_on_mixed_seeds_matches_web) oraz rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs:264-283 (grupa E, komentarz :265-267). Poprawka: przypadek z Polarny jako pierwszym wolnym kandydatem ring 1 (web barbarians.ts:1365 → isFreeLand :1547-1552 vs port barbarians.rs:551 → is_passable_land :76-78 i free_adjacent_land :481-490); pin rozbieżności z liniami po obu stronach; fixture z tego samego generatora; zaktualizować komentarze.
2. Gałąź nadmorska web (barbarians.ts:1358-1361, freeAdjacentWaterHex) nieobjęta testem ani pinem; port tick bez gałęzi naval (barbarians.rs:218 tylko pole). Poprawka: przypadki naval albo jawne wyłączenie z zakresu w raporcie z plik:linia po obu stronach.
3. K2 w pliku testu: pinowane rozbieżności bez numerów linii po obu stronach: barbarian_camps_web_vectors.rs:312-314 (ring two: web barbarians.ts ring 2 freeAdjacentHex 1481+, port barbarians.rs:481-510), :336-339 (port: BTreeMap, brak linii), :361-364 (tundra: barbarians.ts:781-782 i barbarians.rs:76-78). Poprawka: dopisać plik:linia po obu stronach.
4. Raport: wpisać wyniki FC z tabeli (1.100.1 clippy/fmt, suite_guard, generate --check, git diff --check, check-new-code-en na HEAD); wpisać mutację czerwieni z numerem linii; zmienić "otwarte ryzyko D-3" na znaną rozbieżność na r-outer (pin test:353-358).
5. Odpowiedź PRZYJMUJĘ na zarzut 1 do skorygowania: obecny test nie dowodzi parytetu tick na tundrze.

## Uwagi do raportu

- Allowlista i izolacja: zachowane (7 plików, wszystkie w allowliście). Brak commitów FC, brak pushów, brak merge, brak PR, brak zmian w gra/.
- Cargo: prywatny CARGO_TARGET_DIR w worktree FC, usunięty po bramkach. Mutację wykonano na kopii pliku i przywrócono.
- Kod w worktree FC w stanie 03bb5145d7 (bez zmian po mutacji).

NASTĘPNY KROK: runda 2 Operatora (poprawki 1-5 powyżej, to samo ID), następnie Evaluator i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO.
