STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DLUGIE-SKRYPT-20261231
GOAL: Poz. 150 — jeden skrypt w tools/ uruchamiający długie bramki (client, bridge, frontend) z czasami i opisem użycia; bez dublowania tools/bramki-przed-push.mjs.
ZMIANY/COMMIT: Stan zweryfikowany: gałąź claude-wip/d5-bramki-dlugie, tip 90a6d70059b5eec9d8387767ae3e7e9fdef4d01e (pełny SHA; patrz NOTA-1). Merge-base z origin/rust-port-wip/civ3-claude-20261220 = 29c525b6ce71a71a76d7ed7c66fe8b47da9f92b2. Zakres 29c525b..tip: 5 plików, +398/-0. Kod: tools/bramki-dlugie.mjs, tools/bramki-dlugie.test.mjs, tools/bramki-przed-push.map.json (+11: wpis szybkiej bramki bramki-dlugie-testy i reguła wzorców). Pliki runu: 00-dispatch.md, 12-obrona-r1.md. Allowlista (tools/**, katalog runu) spełniona. gra/ nie zmieniany. Worktree FC usunięty, git status czysty, brak pozostałości bramki cargo (/tmp/bramki-cargo-*).

TESTY:
- node --test tools/bramki-dlugie.test.mjs: 11 pass, 0 fail.
- node --test tools/bramki-przed-push.test.mjs: 66 pass, 0 fail.
- node --test tools/i18n/check-new-code-en.test.mjs: 122 pass, 0 fail.
- git diff --check 29c525b6ce..HEAD: exit 0, bez wyjścia.
- node tools/i18n/check-new-code-en.mjs --mode error --base 29c525b6ce: 0 trafień, 8 ostrzeżeń (nieblokujące), exit 0.
- Live (worktree FC, Node 22.24.0):
  - node tools/bramki-dlugie.mjs --bramka web-compare-lokalnie: [ZIELONA], czas real 86.9 s, user 109.0 s, sys 10.2 s; WYNIK zielony; exit 0. Nota gate: Chromium 159 lokalnie vs pin 149 (wynik orientacyjny, zgodnie z kontraktem bramki).
  - node tools/bramki-dlugie.mjs --bramka frontend-v2-testy-node: [NIE SPRAWDZONO], brak src-tauri/frontend-v2/node_modules, podpowiedź npm ci; WYNIK NIEPELNY; exit 2. Ścieżka kodu 2 zweryfikowana na żywo.

ODPOWIEDZI NA ZARZUTY: brak odpowiedzi w dispatchu; każdy zarzut liczony jako PRZYJMUJĘ (§3c pkt 2). Uwaga o źródłach: przy weryfikacji commitu obrony przypadkowo otworzyłem 12-obrona-r1.md, mimo że katalogu raportów nie czytam. Jego tezy użyłem tylko jako wskazówek, co sprawdzić; każdy werdykt poniżej opiera się na moim własnym pomiarze.

TABELA KRYTERIÓW (dispatch K1–K4; brak innych dopisków rund w zadaniu):
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: jedna komenda uruchamia długie bramki, drukuje czas każdej, kończy kodem != 0 przy błędzie | `node tools/bramki-dlugie.mjs --bramka web-compare-lokalnie` → [ZIELONA] czas real 86.9 s, exit 0; `--bramka frontend-v2-testy-node` → [NIE SPRAWDZONO] + WYNIK NIEPELNY, exit 2; ścieżka czerwona: test 'runner: ... mutated red fixture' przez realne runLongGates→runGate→summarizeRun, exit 1 (11/11 pass) | spełnione (patrz niemierzalne: pełny bieg 14 bramek i czerwona na prawdziwej bramce) |
| K2: tryb listowania i opis użycia | `node tools/bramki-dlugie.mjs --lista` → exit 0, "Dlugie bramki (14)" z nazwą, katalogiem, poleceniem, opisem; `--lista --tylko client,bridge,frontend` → "(4)", exit 0; `--pomoc` → USAGE, exit 0 | spełnione |
| K3: testy node wyboru bramek i kodu wyjścia (mutacja czerwieni) | `node --test tools/bramki-dlugie.test.mjs` → 11/11; testy wyboru (4), parsowania, listy, summarizeRun (0/1/2), runnera (zielona, czerwona, nie sprawdzono), main (kody 0/2); mutacja czerwieni na atrapie process.exit(1) | spełnione (wg dispatchu; patrz zarzut 2) |
| K4: git diff --check, check-new-code-en | `git diff --check 29c525b6ce..HEAD` exit 0; check-new-code-en exit 0, 0 trafień | spełnione |

NIEMIERZALNE / NIESPRAWDZONE:
- Pełny bieg wszystkich 14 długich bramek jedną komendą (dispatch K1 w pełnej formie): nie wykonany. Szacunek z zarzutu: ok. 35 min CPU na wspólnym hoście, który obsługuje inne tematy; FC nie uruchamiał pełnego biegu (nie-zbędny koszt, dispatch zakazuje zbędnych biegów na wspólnym hoście). Zmierzone tylko dwie bramki live (patrz wyżej).
- Czerwona ścieżka na prawdziwej bramce (live exit 1): nie zmierzona. Pokryta testem, który przechodzi przez realny kod runnera, z atrapą jako bramką.

ZARZUTY (rozstrzygnięcia):
1. NAPRAW — zarzut trafny; poprawka obecna w commicie 90a6d70059 i zweryfikowana live: `--lista --tylko ""` → stderr "--tylko wymaga co najmniej jednego prefiksu" + USAGE, exit 2 (tools/bramki-dlugie.mjs:70-74); `--tylko ","` → exit 2; testy: tools/bramki-dlugie.test.mjs:53-56 i :128-130. Nie znalazłem innej ścieżki, w której pusty wybór daje wszystkie bramki (brak --tylko daje wszystkie, zgodnie z opisem). Zamknięty; bez dalszej zmiany.
2. ODDAL — mutacja w teście używa atrapy, ale logika kodu wyjścia jest realna i pokryta: test 'exit code' wywołuje realne summarizeRun (zielona 0, czerwona 1, nie sprawdzono 2), a test runnera przechodzi przez realne runGate. Mutacja samej logiki (np. summarizeRun zwracający 0 przy czerwonej) zostałaby wykryta. Dispatch K3 nie wymaga mutacji kopii runnera. Nieblokujące: nazwa testu mówi o mutacji, a działa na atrapie.
3. DO DECYZJI CZŁOWIEKA — luka potwierdzona: pełny bieg 14 bramek nie został wykonany, a czerwona ścieżka nie była zmierzona na prawdziwej bramce. Częściowy pomiar FC (live zielona i live kod 2) zmniejsza lukę, ale nie zastępuje pełnego biegu. Czy wymagany jest pełny bieg na wspólnym hoście przed zamknięciem tematu, rozstrzyga właściciel. Nie blokuje commita.

NOTY (nieblokujące):
- NOTA-1: w dispatchu "Stan końcowy" podano 90a6d70059a1f5b1b0fa6d6d1be6e4d9e4bb4a51. Taki obiekt nie istnieje w repo; tip gałęzi to 90a6d70059b5eec9d8387767ae3e7e9fdef4d01e (ten sam 10-znakowy prefiks). FC ocenił tip gałęzi. Zalecenie: przy zamykaniu tematu zapisać pełny SHA.
- NOTA-2: runTimed (tools/bramki-przed-push.mjs:381-404, dziedziczone, nie zmienione w tym temacie) zwraca czasy 0 poza POSIX (`time -p` w bash). Na Windows skrypt wypisze "0.0 s" bez ostrzeżenia. Do rozważenia osobno.
- NOTA-3: 8 ostrzeżeń check-new-code-en to informacje; w tym jedno w tools/bramki-dlugie.test.mjs:107 ("SPRAWDZ" w literale). Nieblokujące.
- NOTA-4: runGate dla bramki frontend-v2 bez node_modules zwraca real 0.0 s (poprawne dla NIE SPRAWDZONO, bo polecenie nie ruszyło).

BLOKADY: brak blokad technicznych. Niezmierzone: pełny bieg 14 bramek; czerwona ścieżka na prawdziwej bramce.

RUNDY: 1/10 (Final Control r1).
NASTĘPNY KROK: integracja orkiestratora po decyzji właściciela w sprawie zarzutu 3 (pełny bieg na wspólnym hoście) i uzupełnieniu stanu końcowego (NOTA-1). FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO
