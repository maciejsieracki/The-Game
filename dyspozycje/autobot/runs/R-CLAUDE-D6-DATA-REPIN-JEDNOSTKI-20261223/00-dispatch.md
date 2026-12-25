# DISPATCH R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 (pozycja 39 D6, część danych)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Dział D3 (karta jednostki) wykrył inne wartości Falangi niż w webie. Pomiar D6: 75 jednostek po obu stronach, 35 różnych od pinu 07d2fbd72.

## GOAL
Dane jednostek silnika są takie jak w webie na pinie 07d2fbd72: rust-port/engine/data/units.json odpowiada gra/data/units.json z pinu, a dane pochodne i wektory liczone z jednostek pochodzą z uruchomienia generatorów na kodzie pinu.

## NAJPIERW
Źródłem jest wyłącznie git show 07d2fbd72:gra/data/units.json. Pliku gra/data/units.json z drzewa roboczego nie używaj: to inna, starsza wersja (58 jednostek różnych od pinu).
Pomiar wstępny do potwierdzenia: pola różne w silniku: Tech 27, fieldPower 9, Top3 3, Epoka 2, Historia 2; liczby walki tylko Falanga (meleeAttack 5→7, meleeDefence 10→12, piercing 2→4, Bonus vs Spearman % 0→30).
Lista użytkowników: git grep data/units.json w rust-port/engine (src, tests, data/derived); wzorzec wcześniejszego tematu: dyspozycje/autobot/runs/R-CLAUDE-DATA-REPIN-BUDYNKI-A-20261221/.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Raport zawiera tabelę wszystkich różnic stara → pin (jednostka, pole, było, jest).
K2. units.json silnika równy plikowi z pinu co do bajtu, a jeśli port stosuje normalizację, opisana i sprawdzona testem.
K3. Każdy plik data/derived zależny od jednostek sprawdzony; te, które się zmieniają, wygenerowane skryptem z pinu, z aktualnym opisem źródła.
K4. Wektory, które się zmieniają, pochodzą z generatora uruchomionego na pinie, nigdy z ręcznej edycji ani z wyjścia Rust. Lista zmienionych wektorów z powodem. Generatora, którego nie da się uruchomić, nie zastępuj: zgłoś.
K5. Test sprawdza statystyki Falangi oraz GetFieldPower dla jednostek ze zmienioną Mocą pola równe wartościom z pinu; czerwony na danych bazy.
K6. Komentarze w kodzie mówiące o starym pinie danych jednostek (np. ai_turn_purchase.rs ok. 28) zgodne z nowym stanem.

## ALLOWLISTA
rust-port/engine/data/units.json, rust-port/engine/data/derived/** (tylko pliki zależne od jednostek), rust-port/engine/src/** tylko tam, gdzie kod lub test przypina stare wartości jednostek albo opisuje stary pin, rust-port/engine/tests/** (wektory, generatory i oczekiwania zależne od jednostek, nowy test p6_repin_jednostki.rs), dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/**.
Zakaz: gra/, zmiana formuł i logiki, pozostałe pliki danych (osobne tematy), render i DTO, mapgen, gpu3d.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-repin, gałąź claude-wip/d6-repin-jednostki, baza 97671f26c7706f0eb3f77bb3266debd499d751a7.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Czerwony test po zmianie danych nie jest powodem, żeby wpisać w niego wynik Rust. Jeśli po regeneracji z pinu wektor nadal się nie zgadza, różni się formuła: zapisz to jako ustalenie i zgłoś, nie dopasowuj.

## CO JEST WADĄ
Blokuje: dane różne od pinu, wektor ręczny, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2; clippy --all-targets -D warnings, fmt --check, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).

## DOPISEK, RUNDA 2 (blokada usunięta)
1. Commity 4bbef081dc3ee4f29d24a42479cb280a5876354e i edb8fb56115e9dec0a58614dfb23ca6173d60c9a są już pobrane w klonie (/home/user/The-Game i worktree). esbuild: /tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js (sprawdzony; nie kopiuj go do repo).
2. Zregeneruj wektory q3, q5, q6 i empirefood ich własnymi generatorami. Kolejność: (a) kontrola: generator na pinie, na którym powstał plik, z danymi jednostek sprzed repinu odtwarza obecny plik (różnica tylko w polach wersji Node); (b) ten sam generator z units.json z pinu 07d2fbd72 podmienionym w katalogu roboczym poza repo. Jeśli generator da się uruchomić w całości na 07d2fbd72, zapisz w raporcie, czym wynik różni się od (b); różnice niepochodzące z jednostek to osobne ustalenie, nie zmiana w tym temacie. Oryginalnych generatorów nie zmieniaj; potrzebną podmianę zrób w kopii i opisz albo zapisz kopię w runs/ tego tematu.
3. Pokaż, że każda zmieniona wartość w tych wektorach pochodzi od jednostek z tabeli K1.
4. Uruchom osobno: nowy test p6_repin_jednostki na units.json z bazy (ma być czerwony) oraz clippy i nowy test na 1.100.1.
5. Etykieta pinu „edb8fb56” w p6_1d_vectors: w raporcie zapisz, że dane pochodzą z 07d2fbd72; samej etykiety generatora nie ruszaj.
6. CI wymaga zgodności z Rustem 1.88 (MSRV): kod silnika ma się kompilować na 1.88. Dołącz świeży wip: git merge aac0325240bf871ae0db34a512b57b7cbe1f5fc4 (fetch już wykonany). Po dołączeniu uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; wynik generatora (tests/suites/**, blok w engine/Cargo.toml) i runs/ tego tematu należą do allowlisty.
7. Czerwony bridge_contract::tauri_shell_wires_the_same_command_and_event_contract sprawdź na wip po dołączeniu; jeśli jest czerwony także bez zmian tego tematu, opisz jako błąd zastany i nie naprawiaj.
8. Zamiast commita z punktu 6 dołącz bieżący wip (co najmniej a1e5c34ac): git fetch --depth=400 origin rust-port-wip/civ3-claude-20261220, potem git merge FETCH_HEAD; SHA zapisz w raporcie.
9. Po dołączeniu wip uruchom z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone). W raporcie podaj kod i listę czerwonych, niesprawdzonych i nieuruchomionych. Nowy krok lub ścieżka CI wymaga wpisu w tools/bramki-przed-push.map.json. Skrypt nie zastępuje pełnego zestawu engine.

## REGUŁY STAŁE D6 (wklejane do każdego dispatchu)
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim jakakolwiek rola zapisze DECISION_REQUIRED, „do decyzji człowieka” albo pytanie, sprawdza kod webu na pinie (git show 07d2fbd72:..., git grep ... 07d2fbd72 -- gra/src). Jeśli web rozstrzyga, rób dokładnie jak web i zapisz to w raporcie z plikiem i linią. Pytanie wolno zadać tylko, gdy widać konflikt, nierozwiązany problem albo coś, czego web nie przedstawia, lub gdy dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko); wtedy raport podaje, czego szukano w webie i gdzie. Pytanie „czy zrobić jak w webie” jest zakazane.

- PROCESY: maszynę dzielą trzy tematy naraz. Zatrzymuj wyłącznie własne procesy, po PID zapisanym przy starcie. Zakaz `pkill`, `killall` i `kill` po nazwie programu lub wzorcu („cargo test”, „cargo clippy”, „bramki-przed-push”): 2026-12-24 takie polecenie przerwało testy innego tematu.

## DOPISEK, RUNDA 3 (to samo ID)
Blokada K4 z rundy 2 jest zdjęta, decyzja człowieka niepotrzebna. Pin `f873221ee` był commitem tworzonym lokalnie; jego drzewo (`1ec5ddd3b60807e9b8f43d2100d4265aaeb22759`, zapisane w P6-REPIN-EKONOMII.md §9.2) udało się odtworzyć co do bajtu: web 180c08305 + terrain-improvements.ts z 247f1ef2a + trade-routes.ts i buildings.json z 4bbef081d.
1. Skrypt `regen-ekonomia-r3.sh` (w tym katalogu) odtwarza pin, robi KONTROLĘ (jednostki sprzed repinu) i wynik PIN (units.json z 07d2fbd72). Zmierzone przez orkiestrację działu: KONTROLA = obecne q5, q6, empirefood z jedyną różnicą w polu `pin`. Uruchom go sam (`SCRATCH=<katalog poza repo> ESB=/tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js`) i potwierdź kontrolę.
2. Podmień `rust-port/engine/tests/p6_adv_q5_vectors/q5.json`, `p6_adv_q6_vectors/q6.json` i `p6_empirefood_vectors/empirefood.json` wynikiem PIN, bez ręcznej edycji (pole `pin` też zostaje z generatora). unit_table_*.json porównaj; podmień tylko, jeśli się różnią.
3. Wykaż, że każda różnica PIN względem KONTROLI wynika ze zmian jednostek z K1 (metoda wariantu mieszanego z rundy 2, pkt 3).
4. Cztery czerwone testy (p6_adv_q5_tick x2, p6_adv_q6_wire, p6_empirefood_e2e) mają być zielone bez zmiany asercji i wzorów. Jeśli któryś zostanie czerwony, to jest różnica między portem a webem: opisz ją z plikiem i linią obu stron.
5. Dołącz świeży wip (`git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220`, w tym worktree, potem `git merge FETCH_HEAD`), konflikty w tests/suites/* tylko generatorem. Potem jeden pełny `cargo test --locked --no-fail-fast` i bramki jak w rundzie 2.
6. Różnice pinów niepochodzące z jednostek (econ-params, rzeki) należą do innych pozycji (D6-67 i dalsze); nie ruszaj ich. Błąd E0716 na 1.88 przy `--tests` jest zastany i poza CI.

## DOPISEK, RUNDA 4 (rozstrzygnięcia działu, to samo ID)
1. Zarzut 3 z FC r3 (piny wektorów q5, q6, empirefood i q3) jest rozstrzygnięty, decyzja człowieka niepotrzebna. W tym temacie zmieniają się tylko jednostki (DEC-10). Wektory zostają na swoich pinach z units.json z 07d2fbd72; ich pole `pin` pochodzi z generatora i nie zmienia się ręcznie. Raport ma wymienić cztery pliki wektorów z ich pinami i zdaniem, że D6-67 (econ-params) ponownie je wygeneruje. Nie jest to powód do FAIL ani DECISION_REQUIRED.
2. Punkt 1 FC r3 (asercja przez EngineCommand::GetFieldPower: Falanga 58.5, Procarz 16.0) i punkt 2 („N2 = 122”) do wykonania. K5 nie jest zawężane.
3. storage-caps.json (punkt 4 FC r3) jest poza tematem; zgłasza to dział.

## DOPISEK: reguły od wip 25752064e (2026-12-24, wszystkie role od następnego etapu)
Przed końcem tej rundy dołącz wip: `git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220`, potem `git merge FETCH_HEAD` w tym worktree.
- KOD PO ANGIELSKU (od wip 25752064e, CI code-language.yml blokuje): w nowych i zmienionych liniach kodu (rust-port, src-tauri, tools, .github) komentarze, nazwy testów i identyfikatory po angielsku, bez polskich słów i liter. Polskie dane gry w kodzie: dopisek `i18n-allow: <powód>` w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (wolno go dopisać, należy do allowlisty). Raporty, dispatch i opisy commitów zostają po polsku. Dotyczy wszystkich linii dodanych w commitach tematu, także w poprzednich rundach: przetłumacz je bez zmiany działania. Sprawdzenie (po dołączeniu wip z tą regułą): `node tools/bramki-przed-push.mjs`, krok i18n-kod-en ma być zielony, na zatwierdzonym commicie.
- TOOLCHAIN: wywołuj wersję jawnie (`cargo +1.100.1 ...`, jak CI); nie zmieniaj `rustup default`, bo maszynę dzielą trzy tematy.

## STAN PRZED EVALUATOREM RUNDY 4 (dział, 2026-12-24)
1. Operator r4 naprawił punkty 1 i 2 z FC r3 (5226ed5a7). Jego status DECISION_REQUIRED jest bezprzedmiotowy: zarzut 3 rozstrzyga „DOPISEK, RUNDA 4” punkt 1 powyżej.
2. git-diff-check: czerwony był tylko przy zbyt starej bazie (cudze pliki z wip). Bazą jest dziś dołączony wip 582e412d8: `node tools/bramki-przed-push.mjs --base 582e412d8`.
3. Dział dołączył wip 582e412d8 (konflikty tylko w tests/suites, rozwiązane generatorem) i przetłumaczył na angielski komentarze i komunikaty w p6_repin_jednostki.rs oraz data_units_combat.rs, bez zmiany asercji. Sprawdź to tłumaczenie z diffem.
4. Pełny `cargo test --locked --no-fail-fast` silnika nie był jeszcze uruchomiony na stanie po dołączeniu wip: Evaluator uruchamia go raz (CARGO_BUILD_JOBS=2, prywatny target usuwany po bramkach); Final Control nie powtarza pełnego zestawu, jeśli kod się nie zmienił.
