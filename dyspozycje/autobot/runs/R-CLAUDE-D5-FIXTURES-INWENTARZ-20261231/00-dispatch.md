# 00-dispatch — R-CLAUDE-D5-FIXTURES-INWENTARZ-20261231

TEMAT: R-CLAUDE-D5-FIXTURES-INWENTARZ-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 7d388a5c40287ffe5e98f2596acce28d46d3c1e7
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-inwentarz, gałąź claude-wip/d5-inwentarz

## GOAL
Pilne (orkiestrator, blokuje push partii): po połączeniu wip z -fc fixtures, ignorowane-3d, node24, cache-node24 i macierz polecenie `node --test tools/*.test.mjs` jest zielone; inwentarz generatorów fixtures zna wszystkie skrypty obecne na wip.

## KONTEKST
claude-d5-fixtures-fc@641d0eda3 po scaleniu z wip daje 3 czerwone testy (fixtures-generatory, nr 148, 153, 154): brakuje 9 skryptów pod rust-port/renderer/tests/fixtures/: cities_revolt/gen_sprite.mjs, cities_revolt/gen_sprite.ts, city_walls/gen.ts, large_maps/gen.mjs, large_maps/gen_entry.ts, unit_catalog/build.mjs, unit_catalog/gen.ts, wonder_ruins/build.mjs, wonder_ruins/gen.ts.
Gałąź tematu ma już scalone pięć -fc (commit scalenia w worktree).

## KRYTERIA KOŃCA
- K1: PRZED: lista czerwonych testów po scaleniu.
- K2: 9 skryptów dopisanych do inwentarza według jego zasad (rodzaj, wejścia, polecenie, sprawdzenie odtworzenia tam, gdzie inne wpisy je mają); nic nie wyłączać ani nie poluzowywać testów. Gdy generator nie odtwarza swojego pliku, opisać to jak istniejące takie przypadki i zgłosić, bez zmiany fixtures.
- K3: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` zielone (0 fail), actionlint, check-new-code-en --base <commit scalenia>, git diff --check; mutacja: usunięcie jednego z 9 wpisów czerwieni test.
- Pliki fixtures i renderera bez zmian.

## ALLOWLISTA
Plik inwentarza i narzędzia fixtures-generatory w tools/ (oraz ich test), tools/bramki-przed-push.map.json, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK działu (po rundzie 1, 2026-12-31) — runda 2 (limit 10)
- Brakujące large_maps/gen.mjs i gen_entry.ts pochodzą z claude-d1-sceny-paczka2-fc (w partii orkiestratora, jeszcze nie na wip). Gałąź tematu ma ją teraz scaloną: dopisać te 2 skrypty do inwentarza (z przepisem odtworzenia, jeśli klasa LOCAL), liczby w teście poprawić.
- Komentarz o liczbie przepisów w .github/workflows/tools-testy.yml: allowlista rozszerzona o tę linię; poprawić na faktyczną liczbę (najlepiej bez liczby).
- Zakres ocenia się względem commitów własnych tematu; scalone gałęzie -fc są w zakresie z polecenia orkiestratora.
- Raporty etapów dołącza dział po Final Control; to nie jest zarzut. Stopka commitów: bez zmian, to nie jest zarzut.
- Te sprawy są rozstrzygnięte, nie są DECISION_REQUIRED.
