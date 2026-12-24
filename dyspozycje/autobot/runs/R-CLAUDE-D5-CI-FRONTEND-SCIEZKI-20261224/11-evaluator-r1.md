# 11-evaluator-r1 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: ocenianie commit cb70b9b8463a5b42bfc63cba43de8448a092f447 (gałąź claude-wip/d5-frontend-sciezki, baza 290eb9f81). Evaluator nie zmieniał kodu i nie commitował. Diff względem bazy: 7 plików, wszystkie w allowliście (frontend-v2.yml: tylko `paths` i komentarz; check-frontend-ci-paths.mjs / .test.mjs / .exceptions.json w src-tauri/frontend-v2/tools; tools/bramki-przed-push.map.json; raporty 00/10 w runs/). Kroki workflow nie zmienione. Worktree oceny (usunięty po pomiarze): wykorzystano --detach cb70b9b84.

## Co zmierzono (świeży worktree, npm ci w src-tauri/frontend-v2)

Bramki i testy (wszystkie wynik zgodny z raportem operatora):
- node --test (wszystkie 74 *.test.mjs, jak krok "Testy frontend-v2"): 669 testów, 668 zielonych, 0 czerwonych, 1 pominięty.
- node --test tools/check-frontend-ci-paths.test.mjs: 16/16. tools/check-dom-harness-ci.test.mjs: 15/15.
- node tools/check-frontend-ci-paths.mjs (CLI): exit 0, "reads outside frontend-v2: 77", "unresolved calls (with exceptions): 332".
- npm run check, npm run typecheck, npm run typecheck:harness, npm run harness:i18n, npm run harness:i18n:mutate, npm run harness:newgame-rust-path (pin z git archive edb8fb56): wszystkie exit 0.
- node --test tools/bramki-przed-push.test.mjs: 44/44.
- actionlint (.github/workflows/*.yml): OK. tools/cargo-locked-check.mjs: naruszeń=0. tools/i18n/check-new-code-en.mjs --base 290eb9f81: 0 trafień. git diff --check: OK.
- Nie uruchamiano harness:mapa-duza i harness:newgame (wymagają Chromium/Playwright; nie są w bramkach dispatchu). Ich odczyty przed startem przeglądarki nie zostały zmierzone.

Pomiar dynamiczny (strace -f, openat, sukcesy): osobno dla kroku node --test i dla sekwencji kroków frontend-v2.yml (check, harness:i18n, typecheck:harness, harness:i18n:mutate, typecheck, newgame-rust-path, test). Odczyty z dysku poza src-tauri/frontend-v2 (bez .git i katalogów-przodków):
- pokryte przez paths: dyspozycje (7 plików), rust-port/engine/data (7), rust-port/view-model/src (2), src-tauri/src/gpu3d/testdata (13), locales/** (50), .github/workflows/frontend-v2.yml.
- NIEPOKRYTE przez paths: 11 plików .github/workflows/*.yml: actionlint, bridge-contract, cargo-locked, code-language, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows. Krok node --test czyta 3 z nich (code-language, msrv, tauri-windows); pozostałe kroki sekwencji czytają wszystkie 11 przez readdir.
- gra/: brak odczytów z dysku (zgodne z założeniem pin/git show).

Statyczny skaner znajduje 77 odczytów i żadnego z 11 plików workflow poza frontend-v2.yml. Zatem zbiór dynamiczny nie jest podzbiorem tego, co skaner wykrywa jako "pokryte": skaner nie widzi 11 plików.

Mutacje (na kopii cityPick.test.mjs, przywrócone cmp OK):
- M-literal: dopisany odczyt new URL('../../../../rust-port/renderer/src/camera.rs') -> CLI czerwony, 1 naruszenie. Zgodne z oczekiwaniem.
- M-readdir-literal: dopisany readdirSync+readFileSync katalogu .github/workflows przez literał new URL(...) -> CLI czerwony, 11 naruszeń. Zgodne z oczekiwaniem.
- Mimo to realny odczyt z check-dom-harness-ci.mjs jest zielony, bo katalog pochodzi z parametru funkcji (patrz pkt 2 niżej).

Zakres względem F1 (liczba uruchomień): ostatnie 100 commitów wip (origin/rust-port-wip/civ3-claude-20261220). Ponowny pomiar daje: 5 commitów "starych" triggerów (diff per commit, bez merge) lub 25 (first-parent, z merge), zależnie od metody; w obu metodach nowe paths dodają 0 dodatkowych uruchomień. Raport operatora podaje 6; wniosek "0 dodatkowych" jest poprawny, liczba wymaga podania metody.

Spójność paths: push i pull_request identyczne (test real repo zielony). Zawartość testdata objęta przez `**`.

## Ustalenia (od najważniejszego)

1. [important] F1 i F2 nie są spełnione: 11 plików .github/workflows/*.yml jest czytanych przez kroki frontend-v2.yml, a nie ma ich w `paths` (ani obu wyzwalaczy). Odczyt: src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs:139-142 (readdirSync(workflowsDir) + readFileSync(join(workflowsDir, n))), wywoływany przez loadRepoInputs (linia 131) z check-dom-harness-ci.test.mjs:20,25 (krok "Testy frontend-v2"). Scenariusz: PR zmienia tylko .github/workflows/msrv.yml (np. usuwa wpięcie harnessu, który test ma sprawdzać); frontend-v2 nie startuje, strażnik nie działa, PR przechodzi zielono. Oczekiwana poprawka: dodać do `paths` obu wyzwalaczy dokładnie te 11 plików (albo `.github/workflows/**`, jeśli właściciel woli szerszy zakres; decyzja o kosztach CI po stronie właściciela), zaktualizować wpisy w tools/bramki-przed-push.map.json (wzorce frontend-v2-typecheck, K2 musi przejść), dodać test mutacji: zmiana np. msrv.yml w paths-prawdziwych -> strażnik czerwony.

2. [important] Strażnik nie widzi odczytu z pkt 1, bo wywołania join(repoRoot, '.github', 'workflows') i join(workflowsDir, n) w check-dom-harness-ci.mjs są nierozstrzygnięte: repoRoot (linia 133) zależy od parametru funkcji toolsDir z wartością domyślną (linia 131: fileURLToPath(new URL('.', import.meta.url))). Skaner nie wiąże wartości domyślnych parametrów (fileBindings w check-frontend-ci-paths.mjs), więc wywołania trafiają do wyjątków. Oczekiwana poprawka: (a) rozwiązywać domyślne wartości parametrów (`name = <wyrażenie stałe>`) w fileBindings, albo (b) wyjątek musi wskazywać rozwiązany cel i jest sprawdzany względem paths (odczyt katalogu poza paths = czerwień nawet przy wyjątku); dodać test fixture: funkcja z parametrem domyślnym czytająca katalog spoza paths -> czerwień.

3. [important] Wyjątki mają jeden wspólny powód: 332 wywołania w 74 plikach (src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json) przyjęto z identycznym tekstem "Scanner cannot evaluate these calls ... not as proof that no read escapes paths". Wpis wyjątku nie sprawdza, dokąd wywołanie czyta; to mechanizm, który ukrył pkt 1 i 2. Oczekiwana poprawka: przy każdym wywołaniu podać, z jakiego katalogu/pliku czyta, i sprawdzać, czy ten cel jest w paths (dla wywołań czytających katalogi repo poza paths: czerwień); powód per wywołanie zamiast jednego wspólnego.

4. [important, rzetelność raportu] 10-operator-r1.md, sekcja "Pomiar PO" i "Zakres dla paths", twierdzi, że replay odczytów spoza frontend-v2 to 7 dyspozycje, 7 rust-port/engine/data, 13 testdata, locales/**, a skaner "obejmuje wszystkie te pliki". Pomija 11 plików .github/workflows/*.yml czytanych w tym samym przebiegu. Oczekiwana poprawka: uzupełnić pomiar o te pliki, zaktualizować "Zakres dla paths" i BLOKADY (pkt 1-2 powyżej), oraz wpisać, który krok czyta które pliki.

5. [nit] Wyjątek dla gra/ jest kategoryczny: classify() w check-frontend-ci-paths.mjs:303-307 zalicza każdą referencję gra/ do pinRefs i nie sprawdza, czy idzie przez git show/git archive. Ślad dynamiczny nie pokazał odczytu gra/ z dysku, więc obecnie nie ma wady wykonawczej, ale przyszły odczyt z dysku przejdzie zielono. Oczekiwana poprawka: uznać referencję gra/ za pin tylko wtedy, gdy jest argumentem git show/git archive; w pozostałych przypadkach czerwień.

6. [nit] Liczba uruchomień w raporcie (6 starych) nie odtwarza się: 5 (diff per commit bez merge) albo 25 (first-parent). Podać metodę; wniosek "0 dodatkowych uruchomień" pozostaje poprawny w obu metodach.

7. [nit, decyzja nie wada] F5: lokalna bramka dla nowych ścieżek to frontend-v2-typecheck (npm run typecheck); testy i check czytające te pliki są w rozbieżnościach mapy (CI-only). Zgodne z istniejącym wpisem w mapie, ale "tak jak CI" dotyczy tylko typecheck. Wystarczy opisać w raporcie.

8. [nit] Trailery: dispatch żądał Co-Authored-By: Claude <noreply@anthropic.com>; commity mają Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> (sesyjna atrybucja, zgłoszona przez operatora). Bez działania, chyba że właściciel wymaga literalnego trailera.

## Zachowane poprawnie (do obrony)
- Allowlista: diff mieści się w allowliście; kroki workflow nietknięte (zmieniono paths i komentarz nagłówkowy).
- Testy i bramki z dispatchu zielone (lista wyżej).
- Mutacje M-literal i M-readdir-literal wykrywają odczyty literałowe (także katalogowe).
- push i pull_request identyczne; testdata w paths przez `**`.
- Odczyty locales/**, dyspozycje, rust-port/engine/data, rust-port/view-model, testdata: pokryte.

## BLOKADY / ograniczenia
- Harness mapa-duza i newgame (Playwright/Chromium) nie uruchomione; ich odczyty przed startem przeglądarki nie zmierzone.
- Pomiar dynamiczny dotyczy przebiegu na tym środowisku (Linux, npm ci z 53 pakietami); kroki zależne od Playwright pominięto.
- F6 (przebieg CI po pushu): NIE WYKONANO; nie jest powodem DECISION_REQUIRED.
- Usunięto worktree oceny i duże pliki śladów strace.

## RUNDY
1/5. Wynik oceny: FAIL (pkt 1-4 wymagają poprawki przez Operatora, to samo ID i gałąź; pkt 5-8 opcjonalne, zalecane).

## NASTĘPNY KROK
Operator r2 na tej samej gałęzi: pkt 1-4 (paths 11 plików workflow, rozwiązanie domyślnych parametrów lub wyjątki wskazujące cel, korekta raportu 10-operator). Potem Evaluator r2 i Obrona/Final Control. Bez merge, PR, push i deployu bez osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
