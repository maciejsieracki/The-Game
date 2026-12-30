# 00-dispatch — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 525a321574d84f10c7cab20baa1c4208eae16d1f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testdata-gen, gałąź claude-wip/d5-testdata-gen

## WYZWALACZ
Rejestr D5 poz. 82. Siedem generatorów src-tauri/src/gpu3d/testdata/gen-*.cjs tworzy dane testów z żywego kodu (np. frontend-v2/public/map3d/input.js), ale nikt ich nie uruchamia. Gdy ktoś zmieni skrypt, zapisane JSON-y mogą być nieaktualne, a testy zielone.

## GOAL
Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.

## KRYTERIA
- D1: spis wszystkich generatorów w tym katalogu i wszystkich JSON-ów: który generator tworzy który plik, z czego czyta (żywy plik, stała w skrypcie, pin weba), polecenie, czy wynik jest deterministyczny (dwa uruchomienia). JSON-y bez generatora wypisane osobno.
- D2: wynik na bazie: które pliki odtwarzają się bajt w bajt. Każda różnica wyjaśniona (nieaktualne dane, format, wersja Node, kolejność). Nieaktualnych danych NIE poprawiaj: to praca D2; podaj dokładną różnicę i wpisz jawny wyjątek z powodem, żeby strażnik mógł działać.
- D3: test (Node, bez zależności) uruchamia każdy generator do pamięci lub katalogu tymczasowego, porównuje i nigdy nie nadpisuje plików w repo. Komunikat: plik, pierwsza różnica, polecenie odtworzenia. Nowy gen-*.cjs bez wpisu na liście czerwieni. Nowy JSON bez generatora wymaga wpisu „ręczny” z powodem.
- D4: działa w CI w istniejącym, właściwym jobie (frontend-v2.yml czyta te pliki i ma w paths cały gpu3d/** oraz public/) i lokalnie w bramkach przy zmianie generatora, JSON-a lub czytanego pliku. Generator potrzebujący pinu weba używa pinu z .github/scripts/web-pins.tsv. Czas podany.
- D5: strażnik odczytów poz. 69 (check-frontend-ci-paths) i pinów poz. 53 zielone, jeśli test wchodzi do ich zakresu.
- D6: mutacje: zmiana jednej wartości w JSON-ie; zmiana w input.js, która zmienia wynik; usunięcie generatora z listy: każda czerwieni.
- D7: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, testy frontendu dla zmienionych narzędzi, mapa bramek, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
Nowy test i lista w src-tauri/frontend-v2/tools/ albo w tools/ (uzasadnij wybór), .github/workflows/frontend-v2.yml (tylko gdy test nie wchodzi do CI sam), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w src-tauri/src/gpu3d/ i public/ (D2 pracuje na nich równolegle). Komentarze po angielsku.

## PLAN TESTÓW
D2, D6, D7. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Generator, który sam wczytuje zapisany JSON, może potwierdzić każdą bzdurę. Sprawdź w kodzie, skąd bierze dane, i opisz takie przypadki.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU, RUNDA 2 (2026-12-30)
Orkiestrator nie scalił rundy 1: na scaleniu z wip testy frontendu dały 802/2, bo na wip doszedł z D2-52B generator gen-battle-minimap.cjs i battle-minimap.json, których nie ma w testdata-gen.registry.json. Dołączony wip e5fad4d3f; zakres diffu licz względem niego.
- Q1: wpis(y) dla gen-battle-minimap.cjs i battle-minimap.json: z czego czyta, polecenie, tryb. Generator bierze plik z cargo (CIV_BATTLE_MINIMAP_WRITE), więc porównaj z traktowaniem gen-battle-panels.cjs (wyłączony z powodem) i sprawdź, czy da się bez cargo sprawdzić choć część wyniku. Jeśli nie, wyjątek z jawnym powodem.
- Q2: przejrzyj cały katalog testdata na e5fad4d3f: inne nowe lub zmienione generatory i JSON-y od bazy rundy 1, każdy z wpisem.
- Q3: `node --test` całego frontend-v2 (ta sama lista co w frontend-v2.yml) na tym scaleniu zielone, z liczbą testów. Gdy wip przesunie się w trakcie, powtórz na scaleniu z nowym wip i podaj SHA.
- Q4: komunikat testu przy generatorze bez wpisu mówi autorowi z innego działu, co dokładnie dopisać (plik, pola, przykład).
- Q5: D7 z dispatchu ponownie. Reszty wyniku rundy 1 nie zmieniaj.
