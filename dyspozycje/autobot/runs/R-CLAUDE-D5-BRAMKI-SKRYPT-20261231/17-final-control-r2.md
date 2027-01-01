STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175: jeden skrypt w tools/ uruchamiający wszystkie lokalne bramki integracji, z czytelnym podsumowaniem i kodem wyjścia (Final Control, runda 2).
ZMIANY/COMMIT: stan zbadany: d4f6fdd341ff14f7764fa11269c69999a70ac297 (gałąź claude-wip/d5-bskr), merge-base z e96b2cb3ee (baza dispatchu). Zakres = allowlista: tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, katalog runu (00, 10, 12, 14). Brak zmian w gra/. Final Control nie commitował i nie zmieniał kodu. Worktree tymczasowy /tmp/claude-0/s/978716030049/scratchpad/fc-5-BRAMKI-SKRYPT-20261231-r2 usunięty na końcu.

ZARZUTY: brak (w dispatchu i w odpowiedziach nie było numerowanych zarzutów). Brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA per zarzut.

TABELA KRYTERIÓW (K1-K3) na d4f6fdd341:

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: jedno polecenie uruchamia wszystkie bramki (szybkie i długie) | `node tools/bramki-przed-push.mjs --wszystkie --plan`: "tryb --wszystkie: 51 bramek z calej mapy", 14 długich ze statusem "uruchomi (--wszystkie)". Pełny bieg `--wszystkie` (bez pominięć): 42 z 51 bramek zakończone (40 ZIELONA, 2 CZERWONA), potem gate engine-testy wisiał >60 min i proces został przerwany przez Final Control (EXIT 143). Pozostało ok. 9 bramek bez wyniku. | niespełnione w pomiarze: plan spełniony, pełny bieg nie zakończony (patrz sekcja NIEZMIERZONE) |
| K1b: długie pominięte jawną flagą, widoczne jako POMINIETE | `node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --cel-cargo <dir>`: 14 wierszy "[POMINIETE] ... real -", linia "Pominiete jawnie (--bez-dlugich): ...(flaga --bez-dlugich)", wynik "WYNIK: NIEPELNY ... POMINIETE jawnie", EXIT 2 | spelnione |
| K2a: podsumowanie per bramka: status i czas | ten sam bieg: blok "Bramki (status, real):" z 51 wierszami, np. "[ZIELONA] engine-inputs-clippy real 45.9 s"; czasy CPU (user/sys) w linii "czas:" każdej bramki | spelnione |
| K2b: kod wyjścia != 0 przy czerwieni | bieg pełny: dwie realne CZERWONE (frontend-v2-testy-node, bridge-contract-cjs) w wierszach "[CZERWONA]" z poleceniem i ogonem. Kod wyjścia przy czerwieni zmierzony przez bezpośrednie wywołanie `summarize` z CZERWONA: exit 1. Pełny bieg nie dotarł do podsumowania, więc exit 1 z pełnego biegu nie zaobserwowany end-to-end. | spelnione (kod: probe summarize = 1; end-to-end niezmierzone) |
| K2c: brak narzędzia / nieuruchomienie nigdy fałszywa zieleń | bieg `--bez-dlugich` przed npm ci: 5 bramek "[NIE SPRAWDZONO] ... brak src-tauri/frontend-v2/node_modules; co uruchomic: npm ci", WYNIK NIEPELNY, EXIT 2. Probe: wszystkie NIE SPRAWDZONO → exit 2; `--wszystkie` z pustą listą → exit 2; tryb domyślny z pustą listą → exit 0 (zgodne z K2). | spelnione |
| K3a: testy skryptu z mutacjami (czerwona, brak narzędzia, pominięcie) | `node --test tools/bramki-przed-push.test.mjs`: 77/77 ok. Nowe testy K1/K2 (7 sztuk: --wszystkie, --bez-dlugich, pusty bieg exit 2, POMINIETE nie zielone, czas real, CLI --plan, runSets). Czerwona i brak narzędzia pokryte testami runnera sprzed zmiany (linie 340 "missing tool", 377 "exit status decides red and green"). Final Control nie wykonał własnych mutacji plików; probe sprawdzał funkcje na wejściach mutowanych. | spelnione, z uwagą: brak testu mutacyjnego red → exit 1 właśnie w trybie --wszystkie |
| K3b: tools/**/*.test.mjs zielone | `node --test tools/*.test.mjs`: tests 754, pass 754, fail 0 | spelnione |

NIEZMIERZONE (osobno, z powodem):
- Pełny bieg `--wszystkie` bez pominięć do końca: nie zmierzony. Powód: gate engine-testy (cargo) działał >60 min bez wyniku, a pozostałe ok. 9 bramek (w tym clippy i testy renderera) nie ruszyły. Przerwany przez Final Control, bez podsumowania końcowego. Przyczyna wiszenia tej bramki nie została zbadana.
- Poz. "Partia 10 przeszła bramki orkiestratora z czerwonym testem narzędzi, wskaż czemu": nie zweryfikowane. Final Control nie czytał katalogu raportów (zgodnie z dispatchem). Wskazanie przyczyny należy zweryfikować w raporcie Operatora.

BADANIE CZERWONYCH BRAMEK W PEŁNYM BIEGU (nie są skutkiem zmian w tej gałęzi):
1. frontend-v2-testy-node: realna porażka testu src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72 (`assert.match(text, /Data: \d{2}\.\d{2}\.\d{4}/)`) przy wyjściu "Data: 1.01.2027, 02:25:21". Dzień bez zera wiodącego: test zakłada dwucyfrowy dzień, a generator pisze "1.01". Błąd zależny od dnia miesiąca (ok. 1-9 dnia każdego miesiąca). Plik poza allowlistą tego tematu; diff d4f6fdd vs baza nie obejmuje frontendu. Pre-existing. Poza zakresem D5-175; do przekazania właścicielowi jako osobny temat.
2. bridge-contract-cjs: cargo link padł sygnałem "ld terminated with signal 7 [Bus error]" (kod 1 od node tests/bridge_contract.cjs). Wygląda na awarię infrastruktury/linkera, nie na defekt kodu. Nie powtórzone (ok. 16 min). Skrypt raportuje to jako CZERWONA, co jest bezpieczne (nie jest zieloną), ale nie rozróżnia przyczyny. Dysk / 87-91% zajęcia, 9 GB wolne w chwili biegu.

NIEDOSKONAŁOŚCI (ustalenia do naprawy):
1. [ważne, do naprawy przed integracją] tools/bramki-przed-push.mjs:340: w trybie `--wszystkie` (bez `--bez-dlugich`) gdy wszystkie bramki zielone i są wpisy "(tylko CI)" (status NIE URUCHOMIONO), podsumowanie mówi "szybkie bramki zielone; dlugie i tylko-CI bramki NIE URUCHOMIONO (zrobi CI)". Dla --wszystkie to zdanie jest fałszywe: długie bramki właśnie się uruchomiły. Zweryfikowane probe: summarize z ZIELONA + "(tylko CI)" NIE URUCHOMIONO daje tę linię i exit 0. Poprawka: w tym trybie wpisać tylko informację o wpisach tylko-CI, bez "dlugie ... NIE URUCHOMIONO" i "szybkie zielone".
2. [nit] tools/bramki-przed-push.test.mjs: brak testu mutacyjnego pokazującego exit 1 przy CZERWONA w trybie --wszystkie (red pokryty tylko w trybie domyślnym/testach runnera).

WERDYKT: PASS-WITH-NOTES, defenseNeeded=true (jedna drobna poprawka w summarize, punkt 1; test z punktu 2 opcjonalnie). Pozostałe ustalenia (frontend date-bug, bridge linker bus error) nie blokują tego tematu, ale wymagają osobnego przekazania. Bez poprawki punktu 1 nie nadaje się do READY_FOR_DEPLOY.

TESTY: node --test tools/bramki-przed-push.test.mjs: 77/77; node --test tools/*.test.mjs: 754/754; plan --wszystkie: 51 bramek; --bez-dlugich: 32 ZIELONA, 5 NIE SPRAWDZONO (po npm ci: tylko frontend), 14 POMINIETE; usage checks: --bez-dlugich bez --wszystkie exit 2, --wszystkie --bez-dlugich --pelne exit 2.

BLOKADY: gate engine-testy wisi >60 min (nie zakończony pełny bieg); bridge-contract-cjs linker bus error (infra?); frontend-v2-testy-node data-zależny błąd testu (pre-existing, poza tematem). Brak zmian w gra/.

RUNDY: 2/10 (Final Control, runda 2). Limit nie przekroczony.

NASTĘPNY KROK: Operator runda 3: poprawić summarize (tools/bramki-przed-push.mjs:340) dla trybu --wszystkie bez --bez-dlugich i dodać test; opcjonalnie test mutacyjny red w --wszystkie. Potem Evaluator i Final Control. Osobno: zgłosić właścicielowi frontend perf-report-pl-en.test.mjs:72 (dzień bez zera) i powtórzyć bridge-contract-cjs na świeżym dysku.

DEPLOY/PUSH: NIE WYKONANO
