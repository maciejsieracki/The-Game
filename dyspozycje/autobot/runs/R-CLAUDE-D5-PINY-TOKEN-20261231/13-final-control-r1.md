STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: pobieranie pinów przez job fixtures-generatory z tokenem z env w CI; czytelny błąd przy odmowie bez tokenu; token nigdy w logach, argumentach procesu ani w .git/config.
ZMIANY/COMMIT: Badany stan ba1d5e3e287e790e8178520d6b271db47af9e003 (gałąź claude-wip/d5-piny). Zakres względem bazy ad37b028e5 (merge-base): .github/workflows/tools-testy.yml, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, katalog runu (00-dispatch.md, 12-obrona-r1.md). Zakres mieści się w allowliście (tools/**, tools-testy.yml, katalog runu). Nie zmieniano kodu, nie commitowano. Worktree tymczasowy usunięty.
TESTY: (K1) node --test tools/fixtures-repro.test.mjs: 25/25 pass. (K2/K4 ścieżka sukcesu) testy "public origin, no token", "private origin with a token", "private origin, no token", "wrong token": pass. (K4 persist) node tools/ci-persist-credentials.mjs: 0 violation(s), rc 0; tools/ci-persist-credentials.test.mjs: 11/11 pass. (K5) actionlint .github/workflows/tools-testy.yml: rc 0; git diff --check ad37b028e5 ba1d5e3e28: rc 0; tools/i18n/check-new-code-en.test.mjs: 122/122 pass; wszystkie 22 pliki tools/*.test.mjs i tools/*/*.test.mjs: fail 0. Dowód, że dziecko procesu dziedziczy token (ta sama forma wywołania co runGenerator, bez opcji env): proba node z FIXTURES_PIN_TOKEN=probe-value -> "child sees token: true".
BLOKADY: brak uruchomienia prawdziwego joba GitHub Actions (poza zakresem; mierzone lokalnie). Wada opisana niżej (zarzut 1) blokuje PASS.
RUNDY: 1/10
NASTĘPNY KROK: Operator (ta sama gałąź, to samo ID) usuwa przeciek tokenu do procesów generatorów CI i koryguje komentarz, potem Evaluator i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1-K5, dispatch; brak dopisków rund w tym dispatchu)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: bez tokenu w repo publicznym zachowanie bez zmian | node --test tools/fixtures-repro.test.mjs: test "public origin, no token: ... no authorization header is sent" pass (serwer atrapa, bez nagłówka). Zmierzone na atrapie origin, nie na prawdziwym repo publicznym. | spełnione |
| K2: z tokenem pobranie go używa (test z atrapą remote) | test "private origin with a token: the token is sent and the pin is fetched" pass; asercja seen.includes(basicFor(token)). | spełnione |
| K3: brak tokenu i odmowa -> czytelny komunikat, kod != 0 | test "private origin, no token" pass: assert.rejects z komunikatem "cannot fetch pin", "FIXTURES_PIN_TOKEN is not set", "may be private". Kod wyjścia procesu (kod != 0) NIE zmierzony bezpośrednio: fetchPins rzuca wyjątek; nie uruchamiano fixtures-generatory.mjs w scenariuszu odmowy. | spełnione w teście jednostkowym; kod wyjścia niezmierzony (zob. "niezmierzalne") |
| K4: test sprawdza, że token nie trafia do wyjścia; persist-credentials: false zostaje; strażnik persist zielony | test "private origin with a token" sprawdza stdout/stderr (captureOutput), zwrócone ścieżki, tarball i .git/config bez tokenu: pass. node tools/ci-persist-credentials.mjs: 0 violation(s); test 11/11 pass. | spełnione (wg litery K4). Uwaga: wada "token w env dzieci CI" (zarzut 1) nie jest objęta K4 literalnie, ale fałszuje tezę z komentarza workflow. |
| K5: tools/*.test.mjs, actionlint, git diff --check, check-new-code-en | 22/22 plików tools/*.test.mjs fail 0; actionlint rc 0; git diff --check rc 0; check-new-code-en.test.mjs 122/122 pass. | spełnione |

Niezmierzalne osobno: prawdziwy job CI i prawdziwe repo prywatne (brak dostępu z tej sesji, poza zakresem). Kod wyjścia procesu przy odmowie (K3) tylko pośrednio, przez test rzucający wyjątek.

## Ocena zarzutów

1. NAPRAW (wymagane przed PASS; zarzut prawdziwy, fałszywa teza). Stan po obronie: runStep w tools/fixtures-repro.mjs:445 używa generatorEnv (usuwa FIXTURES_PIN_TOKEN) i komentarz w tools-testy.yml:249 został przepisany, ale to nie obejmuje całej ścieżki generatorów. tools/fixtures-generatory.mjs:336 (runGenerator, wywoływany dla CI_GENERATORS w checkCiGenerators, linia 383) uruchamia execFileP(process.execPath, ...) bez opcji env, więc dziecko dziedziczy process.env, a w jobie fixtures-generatory (tools-testy.yml:253-255, `node tools/fixtures-generatory.mjs`) jest tam FIXTURES_PIN_TOKEN. Pomiar: dziecko widzi token (true). Komentarz tools-testy.yml:249 "the generator child processes do not receive it (generatorEnv)" jest więc nieprawdziwy dla generatorów uruchamianych przez fixtures-generatory.mjs, w tym tych, które uruchamiają Chromium. Test w fixtures-repro.test.mjs:358 sprawdza tylko generatorEnv, nie tę ścieżkę.
   Poprawka: w tools/fixtures-generatory.mjs:336 dodać env bez tokenu (np. wyeksportowany helper z fixtures-repro.mjs, który usuwa PIN_TOKEN_ENV z process.env, z zachowaniem NODE_PATH jeśli dotyczy) i dodać test, że dziecko uruchomione przez runGenerator nie dostaje tokenu (wzór: test "generator env" z fixtures-repro.test.mjs:358, ale na ścieżce fixtures-generatory). Komentarz tools-testy.yml:249 ma opisywać faktyczne miejsca usunięcia tokenu. Alternatywa "poprawić komentarz na prawdziwy stan" nie wystarcza: zostawia token w env generatorów, a dyspozycja wymaga, by generatory go nie dostawały.
2. NAPRAW (zrobione w ba1d5e3e28). Test "private origin with a token" sprawdza teraz wartość tokenu w text (stdout/stderr przechwycone), w zwróconych ścieżkach, w tarballu i w .git/config obu repozytoriów. Test "public origin, no token" nie ma wartości tokenu do sprawdzenia (token undefined), więc jego asercja byłaby pusta: ODDAL dla tej części.
3. ODDAL (informacyjnie, bez działania w tej rundzie). Zweryfikowano: 10-operator-r1.md i 11-evaluator-r1.md są nieśledzone w worktree wt-piny (?? w git status), nie w commicie. Workflow tools-testy.yml ma top-level `permissions: contents: read` (linia 43-44), więc wpis Operatora o braku permissions jest błędny. Nie wpływa na werdykt.

## Werdykt

FAIL. Powód: zarzut 1 jest realną wadą. Token z FIXTURES_PIN_TOKEN trafia do procesów-dzieci generatorów CI uruchamianych przez tools/fixtures-generatory.mjs (runGenerator, linia 336), a komentarz w tools-testy.yml:249 i test K4 tego nie obejmują. Pozostałe kryteria K1-K5 są spełnione w litere i testy są zielone.

Ustalenia do naprawy w rundzie 2 (to samo ID i gałąź):
1. tools/fixtures-generatory.mjs:336 (runGenerator): przekazać env bez FIXTURES_PIN_TOKEN; dodać test na tę ścieżkę; poprawić komentarz tools-testy.yml:248-249 tak, by opisywał faktyczne usunięcie tokenu. Po zmianie: node --test tools/fixtures-repro.test.mjs, node --test tools/fixtures-generatory.test.mjs, actionlint, git diff --check.
2. Sprawdzić jeszcze raz, że nie ma innych spawnów dziedziczących process.env w ścieżce fixtures (fixtures-generatory.mjs:307 npm pack i :314 tar, fixtures-repro.mjs:389 git archive przez bash, fixtures-repro.mjs:413 npm install). Te nie są generatorami, ale powinny zostać ocenione w komentarzu lub usunięte z tokenu.

DEPLOY/PUSH: NIE WYKONANO
