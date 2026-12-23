> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT: oceniany commit 3d8e7cf01 (gałąź claude-wip/d5-i18n-test-pl-en), baza 37787fad2. Diff: 10 plików, +1087/−1. Wszystkie w allowliście: tools/dom-harness/** (5 plików), package.json (+2 nowe skrypty harness:i18n i harness:i18n:mutate), runs/ tematu (4 pliki raportów i dispatch). Zmian poza allowlistą: 0 (gra/, locales/, src/, .github/, WERSJE.md bez zmian). git diff --check zakresu: EXIT 0. Ocena w świeżym worktree --detach 3d8e7cf01 (npm ci: 53 pakiety); worktree usunięty. Kodu nie poprawiano, nic nie commitowano.

TESTY:
- npm run typecheck: EXIT 0. npm run check: EXIT 0. npm run test:i18n: 7/7 pass.
- node --test $(find src tools -name '*.test.mjs'): 209 pass, 0 fail. Przed: 209 (raport operatora r1; diff nie dodaje plików *.test.mjs, więc liczba bez zmian).
- npm run harness:i18n: WYNIK PASS, EXIT 0. 8 scen. Wiring main.ts 7/7 (sprawdzenie statyczne). Wyjątki użyte 27/27 (stale 27, untranslated 0). Klucze en=4707, pl=4603; tylko en=104 (wszystkie w data.ftl), tylko pl=0. Klucze literalne w src/: 4463, brak w en 0, brak w pl (bez data-*) 0. Detektor PL: niepuste 5262, bez słowa 341, z słowem 4921, wykryte 4839, niewykryte 82 (zgodne z raportem operatora). Czas: wall 509 ms, CPU 614 ms (budżet 60 s).
- npm run harness:i18n:mutate: EXIT 0 (oczekiwane). M1 CZERWONY (znacznik [language-label]). M2 CZERWONY (po EN żaden tekst się nie zmienił). M3 CZERWONY (polski tekst „Załóż miasto” po EN). M4 CZERWONY (brak wpięcia onLanguageChange w main.ts, statycznie). M5 CZERWONY (brak wpięcia refreshSessionView w main.ts, statycznie). M6 CZERWONY (polski tekst „Wróć na mapę” w EN po odczycie modułu).
- Eksperyment własny (w kopii w tmpdir, usunięty; commit nietknięty): usunięcie linii 111 src/ui/foundFirstCityPanel.ts (`registerRedraw?.(draw);`) → harness CZERWONY, 7 naruszeń w scenie found-first-city. Regresja modułu po zmianie języka jest więc wykrywana w runtime, nie tylko statycznie.
- Nowe pliki TS (i18n-panels-entry.ts, i18n-panels-catalog.ts): tsc z tymczasowym tsconfig → 0 błędów w tools/dom-harness.
- Weryfikacja odpowiedzi operatora: stwierdzenia z exceptions.json o braku subskrypcji HUD i cityPanel w main.ts są zgodne z kodem (onLanguageChange występuje tylko w src/main.ts:192; main.ts nie renderuje cityPanel poza renderFoundFirstCityPanel).

BLOKADY: brak blokad technicznych. K1 nie spełnione w zakresie wymaganym dispatchem (ustalenie 1).

USTALENIA (do defense):
1. [K1, ważne] Pokrycie „panel miasta” i „ekran startowy/nowa gra” nie spełnia progu z dispatchu.
   - src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:171-193: jedyne sceny cityPanel to renderCityExitFooter (k08b-rail.ts) i appendSectionTitleWithDetails (k08b-title.ts), czyli dwa drobne helpery. Nieobjęte są główne widoki panelu miasta: k06b-kolejki.ts renderBuildList, k07b-p1.ts renderProd, k08c-podzial.ts, k08e-magazyn.ts.
   - Ekran startowy: src/main.ts:151 (start-title), :152-153 (start-catalog-read), :159 (start-new-game) nie są renderowane przez żaden moduł sceny. ui/newGameFlow.ts nie jest objęty.
   - Oczekiwana poprawka: sceny dla co najmniej jednego głównego widoku panelu miasta (fixture'y lub zależności z setK06bDeps/cfg). Jeśli to niemożliwe bez zmian poza allowlistą (main.ts), wymagana decyzja właściciela (DECISION_REQUIRED) o zawężeniu K1. Raport ma wtedy pisać „K1 częściowo”, nie „SPEŁNIONE”.
2. [K3, uwaga, nie blokuje] Wyjątki stale dla scen z appWiring: [] nie wygasają po naprawie wiringu.
   - Plik: tools/dom-harness/i18n-panels-entry.ts:147, :162, :174, :193 (appWiring deklarowany ręcznie; harness nie porównuje go z src/main.ts). i18n-panels.exceptions.json, pole _opis, opisuje to ograniczenie.
   - Lista 27 wpisów może gnić po cichu, wbrew „lista nie może gnić po cichu” z K3.
   - Oczekiwana poprawka (kandydat do poz. 12/13 lub zmiana w allowliście): statyczne sprawdzenie, czy main.ts ma wpięcie dla modułu z wyjątkami stale; czerwień, gdy wpięcie istnieje, a wyjątek pozostaje.
3. [K6, uwaga, proces] npm run typecheck nie obejmuje nowych plików TS harnessu.
   - Plik: src-tauri/frontend-v2/tsconfig.json:20 (`"include": ["src"]`). i18n-panels-entry.ts i i18n-panels-catalog.ts nie są sprawdzane bramką. Ręczne sprawdzenie: 0 błędów, więc kod jest czysty, ale nic tego nie pilnuje.
   - Oczekiwana poprawka w allowliście: src-tauri/frontend-v2/tools/dom-harness/tsconfig.json oraz nowy skrypt (np. typecheck:harness) w package.json.

RUNDY: 2/5 (ta ocena: Evaluator r2). Werdykt: FAIL, z ustaleniem 1 jako podstawą.
NASTĘPNY KROK: Defense/Operator r3 (ten sam TEMAT, to samo ID): pokrycie K1 (ustalenie 1), albo DECISION_REQUIRED do właściciela o zawężenie K1. Potem ponowna ocena Evaluatora tym samym ID. Ustalenia 2 i 3 nie blokują.
DEPLOY/PUSH: NIE WYKONANO
