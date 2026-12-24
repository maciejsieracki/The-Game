# 00-dispatch — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 290eb9f81f8dd05726f400e9658993d28d95ec73
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-frontend-sciezki, gałąź claude-wip/d5-frontend-sciezki

## WYZWALACZ
Rejestr D5 poz. 69 (zgłoszenie D2). `paths` w .github/workflows/frontend-v2.yml wymienia 3 pliki z src-tauri/src/gpu3d/testdata/ i 2 z rust-port/engine/data, a testy, harnessy i `npm run check` frontendu czytają więcej plików spoza src-tauri/frontend-v2 (state-event, map-press, city-attack, siege-end, units.json i inne). Zmiana takiego pliku nie uruchamia testów, które go sprawdzają.

## NAJPIERW — pomiar
Lista wszystkich plików repo spoza src-tauri/frontend-v2/ czytanych w krokach workflow frontend-v2.yml: testy node, `npm run check`, typecheck, harnessy, skrypty w tools/. Zbierz ją dwiema metodami: (a) statycznie ze ścieżek i importów w źródłach, (b) w czasie działania (np. NODE_OPTIONS z przechwyceniem fs albo strace), i porównaj wyniki. Tabela: plik, kto czyta, czy dziś jest w `paths`. Odczyty przez `git show <pin>:` nie liczą się (pin jest niezmienny).

## GOAL
Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.

## KRYTERIA KOŃCA (binarne)
- F1: `paths` dla push i pull_request są identyczne i obejmują każdy plik z listy; katalog src-tauri/src/gpu3d/testdata/** w całości. Dla rust-port/engine/data wybierz katalog albo pojedyncze pliki; powód i skutek dla liczby uruchomień (ile z ostatnich 100 commitów wip dodatkowo uruchomiłoby workflow) podaj w raporcie.
- F2: test, który czerwieni się, gdy kod uruchamiany w tym workflow czyta plik spoza `paths`. Wykrywa ścieżki budowane typowymi sposobami używanymi w repo (join, resolve, new URL, stałe z ROOT/REPO). Ścieżka, której test nie potrafi rozstrzygnąć, ma czerwienić albo mieć jawny wpis z powodem; nie wolno jej po cichu pominąć.
- F3: mutacje: usunięcie testdata z `paths` czerwieni; dodanie w teście frontendu odczytu nowego pliku spoza `paths` czerwieni; różnica między push i pull_request czerwieni.
- F4: test działa w CI w kroku, który już uruchamia podobne strażniki, bez pobierania dodatkowych rzeczy; sam strażnik i jego plik wyjątków też są w `paths` workflow, który go uruchamia.
- F5: tools/bramki-przed-push.map.json i jego test zgodne ze zmienionym workflow: lokalne bramki dobierają się dla nowych ścieżek tak jak CI.
- F6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lista z F1 pochodzi z pomiaru, nie z pamięci. Test, który nic nie czyta albo znajduje zero ścieżek, musi czerwienić (podaj liczbę znalezionych odczytów w wyjściu, bez przypinania jej w asercji).

## ALLOWLISTA
.github/workflows/frontend-v2.yml (tylko `paths` i krok uruchamiający nowy test), nowy test i ewentualna lista wyjątków w tools/ albo src-tauri/frontend-v2/tools/, .github/workflows/actionlint.yml (tylko gdy tam działa strażnik), tools/bramki-przed-push.map.json i tools/bramki-przed-push.test.mjs, raporty w runs/<ID>/. Bez zmian w kodzie gry, istniejących testach frontendu, krokach instalacji Playwright (poz. 52), pinach weba (poz. 53) i gra/.

## BRAMKI
node --test nowego testu i tools/bramki-przed-push.test.mjs, actionlint, tools/cargo-locked-check.mjs, git diff --check, tools/i18n/check-new-code-en.mjs, `npm run typecheck` i `npm run check` we frontend-v2 (npm ci dozwolone). Kod i komentarze po angielsku. Trailery: Co-Authored-By: Claude <noreply@anthropic.com> i Claude-Session z argumentów. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 4 (24.12, po Final Control r3): uproszczenie strażnika

Wynik r3 spełnia zapis zlecenia, ale nie nadaje się do integracji. Po dołączeniu aktualnego wip (22 commity frontendu innych działów z jednego popołudnia) skaner statyczny zgłasza 36 błędów: 23 pliki src-tauri/src/gpu3d/*.rs przypisane do mutate-i18n-panels.mjs:282 i resztę „path not resolved” dla zwykłych testów (`join(root, 'src', f)`). Każdy nowy test frontendu wymagałby ręcznego wpisu w pliku wyjątków (już 2752 linie). To błąd zapisu F2 w zleceniu („ścieżka nierozstrzygnięta ma czerwienić”), nie wykonania.

F2 otrzymuje brzmienie: strażnik czerwieni się, gdy krok frontend-v2.yml w czasie działania przeczyta plik repo spoza src-tauri/frontend-v2, którego nie ma w `paths`. Bez analizy statycznej i bez listy wyjątków per wywołanie.

Do zrobienia:
1. Usuń skaner statyczny, plik wyjątków i ich testy. Zostaje pomiar w czasie działania (probe) i mały skrypt porównujący log z `paths`. Cel: rząd 250 linii razem z testami, bez pliku wyjątków. Jeśli potrzebny jest wyjątek (np. odczyt katalogu nadrzędnego, sonda istnienia), ma to być krótka reguła w skrypcie z powodem.
2. Probe obejmuje wszystkie kroki workflow, które uruchamiają node (testy, `npm run check`, typecheck:harness i harnessy, jeśli czytają repo przez node), jednym wspólnym logiem; porównanie w jednym kroku na końcu, `if: always()` z rozsądnym warunkiem. Odczyty nie z node (git, esbuild, tsc spoza fs) wymień jako znane ograniczenie i sprawdź je raz przez strace.
3. Komunikat błędu: plik, kto go przeczytał (skrypt główny procesu) i gotowa linia do dopisania w `paths`.
4. `paths` od nowa z tego pomiaru na drzewie z dołączonym wip: katalogi zamiast długich list, gdy to rozsądne (np. `.github/workflows/**`), osobno uzasadnij `gra/**`. Podaj, ile z ostatnich 100 commitów wip uruchomi workflow przed i po.
5. Kryterium F3 bez zmian (mutacje: usunięcie testdata, nowy odczyt spoza `paths`, różnica push/pull_request). Dodatkowa próba odporności: nowy test frontendu, który składa ścieżkę ze zmiennej i czyta plik wewnątrz frontend-v2 albo z `paths`, nie wymaga żadnego wpisu.
6. Mapa bramek: lokalna bramka uruchamia test skryptu (szybki, bez npm ci); reguły wzorców zgodne z nowym `paths`. Mapa i jej test są w allowliście; `env` w krokach workflow jest dozwolone.
7. Narzut czasu kroku testów z probe i bez: zmierz na przemian, po 3 razy; cel poniżej 10%. Jeśli więcej, ogranicz pracę probe (np. pomijaj node_modules i frontend-v2 przed jakimkolwiek zapisem).

## DOPISEK DZIAŁU D5 — po Final Control r5 (24.12)

1. Rozmiar 320 linii zamiast 250: przyjęty (z poprzednich ok. 4500; bez listy wyjątków).
2. Test main.newgame-error (OOM bez --max-old-space-size): występuje tylko w kontenerze z małą pamięcią, na CI przechodzi; poza tematem.
3. Po FC dołączony wip z poz. 61 i zmianami D2; konflikt w tools/bramki-przed-push.test.mjs (dopisane obok siebie testy) rozwiązany przez zostawienie obu. Na tym stanie: testy narzędzi 231/0, testy frontendu 742/0, strażnik na logu testów, check, typecheck:harness, harness:i18n i mutacji: 232 odczyty, 0 poza `paths`. Kroki Chromium sprawdzi CI.

## DOPISEK DZIAŁU D5 — poprawka po CI (24.12)

CI 39b063ed5 (job 159686352540): wszystkie kroki testów zielone, czerwony końcowy strażnik („Can't store NODE_OPTIONS output parameter using '$GITHUB_ENV' command”). GitHub odrzuca NODE_OPTIONS w GITHUB_ENV, więc probe się nie wczytał i log był pusty; strażnik prawidłowo nie uznał pustego wyniku. Błąd wprowadziło rozwiązanie z Obrony r4, niewidoczne lokalnie.
Poprawka działu, bez nowej rundy (5 z 5 zużyte), poza oceną Final Control: krok startowy zapisuje READ_PROBE, a dziewięć kroków node ustawia `env: NODE_OPTIONS: ${{ env.READ_PROBE }}`; test workflow sprawdza każdy krok node (mutacja: usunięcie z jednego kroku czerwieni). Zmiana zostanie niezależnie przeczytana w poz. 52, która opiera się na tym samym pliku. Zgłoszenie do integracji dopiero po zielonym CI.
