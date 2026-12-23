> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FINAL CONTROL r5: R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (manifesty, weryfikatory, nakładka i18n; bez zmian gameplay)
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba; linie wyłączone są policzone, uzasadnione i nie rosną po cichu.
ZMIANY/COMMIT: ocena b3bf43bb8abc2eae368bbf3be850e5aed4880419 (claude-wip/d5-i18n-manifest-2) względem bazy 5e86f9b9484c86486a0246e4ef2dfdc02740c215 (merge-base = baza). Zakres = allowlista: 30 plików, wszystkie w tools/** (manifesty, weryfikatory, nakładka, testy, repin-r4-exclusions.json), package.json (zmieniony tylko skrypt check), src/ui/newGameFlow.ts (3 linie: rozdzielony import plus znacznik // i18n-overlay) oraz runs/ tematu. Brak zmian w gra/, w locales/, w tools/dom-harness/i18n-panels* i w pozostałym src/. git diff --check: rc 0. Commit b3bf43bb8 zmienia 7 plików (obrona r5), w tym 23-evaluator-r4.md, 25-final-control-r4.md i 28-obrona-r5.md. Ocena w świeżym worktree --detach b3bf43bb8; worktree usunięto po ocenie.
TESTY (wszystko na b3bf43bb8, zmierzone w tej ocenie):
- npm run typecheck: rc 0 (9 s)
- npm run check: rc 0 (27 s). verify-pin-copies niezgodnych=0; verify-repin-ui2 niezgodnych=0; verify-repin-ui3 kopii=12, niezgodnych=0, portDomUI3B 5/5 web i delta sprawdzone; overlayDomPorts 14 plików, wyłączeń 287; verify-repin-r4-exclusions plików=12, wyłączeń=946, niezgodnych=0
- npm run test:i18n: 7/7, rc 0
- npm run harness:i18n: rc 0 (3,7 s)
- npm run harness:newgame: rc 0 (2 min 42 s)
- node --test $(find src tools -name '*.test.mjs'): 256/256 pass, rc 0 (baza 5e86f9b w tym samym środowisku: 218/218)

BLOKADY: K7 w części klasyfikacyjnej (klasa a/b/c i lista do poz. 12) nie została zmierzona w tej ocenie, bo leży w raportach operatora i obrony, których nie czytam (katalog raportów poza zakresem). Szczegóły niżej. Poza tym brak blokad.
RUNDY: 5/5, ostatnia runda. Ustalenia bez FAIL przekazane do decyzji człowieka, bez rundy 6.
NASTĘPNY KROK: decyzja orkiestratora/właściciela o notach N1-N3 (poprawka tekstu lub opisu, opcjonalna), potem integracja wg procesu. Nie wymaga kolejnej rundy Operatora.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt per zarzut

1. [ważne] IMP-dto-zamiast-game: NAPRAW.
   Pomiar: w c8249d2a8 klasa IMP-dto-zamiast-game (odziedziczone, newGameFlow.ts) miała 110 wpisów: 70 „+”, 40 „−”. Po poprawce: 55 wpisów, 15 „+”, 40 „−”. PORT-kod-lokalny: 1 → 56. Przeniesiono 55 wpisów „+” (odpowiedź poprawnie mówi 55, nie 54). Żaden z 55 nie pasuje do regexu importu i żaden nie jest komentarzem. Pozostałe 15 „+” w IMP to składnia importu (import type {, specyfikatory, } from ...). Test przed poprawką: verify-repin-ui3-copies.mjs na manifeście c8249d2a8 daje rc 1 i 55 linii KLASA-TREŚĆ. Na b3bf43bb8 daje rc 0. Testy M17 i M18 zielone. Liczby onlyPortCount 467, odziedziczoneCount 163, wylaczeniaRazem 630 bez zmian.

2. [nit] signedSum / znak wpisu: NAPRAW.
   Pomiar: port-web-diff.mjs ma SIGNS = {'+', '−'}; signedSum pomija zły znak; badSigns zgłasza nazwę pliku. Verifier wywołuje badSigns dla onlyWeb, onlyPort i odziedziczone każdego z 5 plików portDomUI3B (linia 372). Skan wszystkich wpisów w repin-ui3-manifest.json i repin-r4-exclusions.json: 2065 wpisów, 0 złych znaków. Testy M19 i M20 zielone.

3. [nit, proces] Opis odziedziczonych linii portDomUI3B (86d510c6 vs 9b019a7d8): NAPRAW.
   Pomiar niezależny (skrypt w scratchpad, poza repo): dla każdego z 5 plików odziedziczone = signedLineDelta(portBase dde5e90, web86 86d510c6) − signedSum(onlyWeb). Rozbieżności: 0 w każdym pliku. Port − pin 9b019a7d8 = onlyPort + odziedziczone: rozbieżności 0 w każdym pliku. Liczby: armyStackHud 5 (onlyWeb 0); newGameFlow 163 (onlyWeb 0); empireDetailTypes 72 (onlyWeb 0); siegeMapPanel 67 (onlyWeb 9 wpisów: 8 „+”, 1 „−”, suma znakowana +7; baza−web86 = 60 linii abs, 60 + 7 = 67); unitRecruitCard 42 (onlyWeb to para +/− formatManpower; netto 0). Tekst notatki jest poprawny. Nieścisłość w odpowiedzi: „9 onlyWeb tłumaczy 8 różnic” dla siegeMapPanel nie odtwarza się (N4).

4. [nit, proces] Pliki r4 nie w commicie: NAPRAW.
   Pomiar: git show --stat b3bf43bb8 zawiera 23-evaluator-r4.md, 25-final-control-r4.md i 28-obrona-r5.md. W wt-i18n-manifest-2 git status pokazuje tylko ?? 27-evaluator-r5.md. Ten plik jest poza zarzutem 4, więc to decyzja orkiestratora.

## Kryteria końca K1-K7 (pomiar na b3bf43bb8)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 Rozpoznanie PRZED: tabela plików z t() w src/ | Skrypt (node, poza repo) skanuje src/**/*.ts(x) z importem i18n i wywołaniem t(/tryT(: 100 plików. Pokrycie: pin-manifest, repin-ui2 (manifest, overlay-ports, *-ported, kblocks), repin-ui3 (files, adapters, portDom*, overlayDomPorts, ui3d, kblocksE), repin-r4-exclusions. Wyniki: 87 pokrytych; 13 bez manifestu: src/main.ts, src/ui/formatPlI18n.ts, src/ui/i18nValues.ts, src/ui/cityPanel/k02-breakdown.ts, k04-stock.ts, k04b-queue.ts, k04b-stock.ts, k04c-porzadek.ts, k04c-wyzywienie.ts, k04c-zamoznosc.ts, k04d-gospodarka.ts, k04d-kultura.ts, k04d-zycie.ts. Wyłączenia: overlayDomPorts 14 plików = 287 (armyListHud 20, cityAttackChoice 2, diplomacyDealDisplay 57, improvementBuildConfirm 13, mapLoadingOverlay 6, orderPanel 25, postBattleSummary 11, saveLoadDialog 82, unitCardStatus 31, unitInfoCard 19, unitInfographic 7, unitPanelHud 4, victoryScreen 6, wikiHubHud 4). portDomUI3B 5 plików = 821 (newGameFlow 630, siegeMapPanel 72, empireDetailTypes 72, unitRecruitCard 42, armyStackHud 5). r4 12 plików = 946. Kopie bajtowe bez wyłączeń. | spełnione (tabela; 13 bez manifestu wymienione) |
| K2 Drugi manifest tylko tam, gdzie nakładka nie wystarcza | Brak nowego pinu dla kopii (DISJ przechodzi). repin-r4-exclusions.json to ledger liczb dla 12 plików już przypiętych (DECYZJA-4), nie drugi mechanizm zastępujący nakładkę. Nakładka działa na tych plikach (pinnedBytes w SHA, rc 0). Uzasadnienie jest w notatce ledgera. Uwaga: DECYZJA-4 pisała „ta sama bramka co overlayDomPorts”; wykonano osobny weryfikator z tą samą definicją (portMinusWeb), który traktuje pary wpisów inaczej niż portDomUI3B (N2). | spełnione z zastrzeżeniem |
| K3 newGameFlow: onlyPort zmniejszone przez nakładkę; liczby przed i po | Zmierzone względem pin 9b019a7d8. Baza 5e86f9b (surowy plik): 848 linii netto. Manifest bazowy podawał onlyPort 697, co nie zgadza się z pomiarem i nie było bramkowane. Head surowy: 849 netto. Head po odwróceniu nakładką: 620 netto = 630 wpisów = onlyPort 467 + odziedziczone 163. Efekt nakładki na tym samym pliku: 849 → 620 (−229 netto). | spełnione co do kierunku i liczb zmierzonych; liczba „przed” 697 w notatce pliku niezmierzona (N1) |
| K4 Bramka wzrostu: liczba jawna per plik; test i ≥3 mutacje | Liczby jawne w manifestach (onlyPortCount, odziedziczoneCount, wylaczeniaRazem; r4 onlyPortCount z sumą klas). npm run check rc 0. Testy: M1-M20 w verify-repin-ui3-copies.test.mjs i M1-M12 w verify-repin-r4-exclusions.test.mjs, wszystkie zielone w node --test. Dopisana linia bez uzasadnienia: M1, M13. Zmieniony polski tekst .ftl: M2 i r4 M12. Obcy kod za znacznikiem: M3 i r4 M3. Czerwień z nazwą pliku i liczbami: M4, M5, M13, M14. | spełnione (uwaga N2: wylaczeniaRazem liczy wpisy, nie linie netto) |
| K5 Bez zmian zachowania; src/ i locales/ bez zmian poza znacznikami; typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test zielone; liczby przed i po | Wszystkie bramki rc 0 (patrz TESTY). node --test: 256 po, 218 przed (baza, to samo środowisko). typecheck i harnessy nie zmierzone przed. git diff newGameFlow.ts: 1 linia usunięta (import { t, tryT }), 2 dodane (import { t } ... // i18n-overlay oraz import { tryT }). Zachowanie bez zmian. locales/ i reszta src/ nietknięte. | spełnione |
| K6 Web tylko przez git show; gra/ nietknięte | git diff --name-only 5e86f9b..HEAD | grep -c '^gra/' = 0. Weryfikatory czytają web wyłącznie przez git show <pin>:<src>. | spełnione |
| K7 Każdy z 29 literałów sklasyfikowany (a/b/c) z miejscem użycia | NIE ZMIERZONE w tej ocenie: klasyfikacja jest w raportach operatora i obrony, których nie czytam. Zmierzone częściowo: 29 wpisów allow.json dla newGameFlow.ts. Wszystkie 29 występuje w bazie: 23 jako tekst, 6 (✓, 🌫, 🌳, 🏛, 🗺, 🤖) jako escape \u{…} w bazie, linie 2334-2339 (w head 2335-2340). W head wszystkie 29 obecne. | nie zmierzone (osobno, z powodem) |

## Ustalenia własne FC (nie zarzuty; nieblokujące; do decyzji człowieka, bez rundy 6)

N1 (K3, notatka newGameFlow.ts w repin-ui3-manifest.json, pole note): zapis „onlyPort 697 → 467: 294 usunięto nakładką, 64 nowe” opiera się na wpisie bazowym 697, który nie zgadza się z pomiarem (848 netto) i nie był bramkowany. Zmierzony efekt nakładki to 849 → 620 netto (−229). Poprawka opcjonalna: podać zmierzone liczby albo oznaczyć 697 jako wartość manifestu bazowego bez gwarancji.

N2 (bramka portDomUI3B vs r4/overlayDomPorts): w newGameFlow.ts są 5 par wpisów o przeciwnych znakach na tej samej linii (onlyPort „−” plus odziedziczone „+”, wszystkie w klasie PORT-kod-lokalny lub ODCZYT-pole-dto), w siegeMapPanel.ts 1 para. Netto zerowe. signedSum je akceptuje, a r4 i overlayDomPorts zgłosiłyby je jako martwe. Stąd wylaczeniaRazem 630 (newGameFlow) i 72 (siegeMapPanel) to wpisy, a linie netto to 620 i 70. Bramka nie przepuszcza wzrostu po cichu, bo netto musi się zgadzać. Poprawka opcjonalna: dopisać w portDomUI3BNote, że liczba to wpisy, albo podać osobno liczbę netto.

N3 (klasa IMP, verify-repin-ui3-copies.mjs, TRESC_KLASY): regex IMP akceptuje dowolną linię postaci „  foo,” (np. element tablicy), a KOMENT akceptuje linie zaczynające się od „*”. Dziś nie ma przypadku, bo wszystkie wpisy IMP to składnia importu (sprawdzone), więc to słabość kontroli, nie błąd. Poprawka opcjonalna: dla bare identyfikatora wymagać kontekstu importu.

N4 (odpowiedź na zarzut 3): „9 onlyWeb tłumaczy 8 różnic” dla siegeMapPanel.ts nie odtwarza się. Dokładnie: onlyWeb = 9 wpisów (8 „+”, 1 „−”), suma znakowana +7, baza−web86 = 60 linii abs, odziedziczone = 67. Bramka jest zgodna (0 rozbieżności), więc tylko sformułowanie w odpowiedzi jest nieścisłe.

## Komendy i ślady
- git fetch origin rust-port-wip/civ3-claude-20261220; git show claude-wip/d5-i18n-manifest-2:dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/00-dispatch.md (dispatch odczytany, DOPISKI 1-6 i K7 uwzględnione).
- git worktree add --detach /tmp/claude-0/s/978716030049/scratchpad/fc-I18N-MANIFEST-2-20261223-r5 b3bf43bb8abc2eae368bbf3be850e5aed4880419; npm ci w src-tauri/frontend-v2 (rc 0). Worktree usunięto (git worktree remove --force; prune), gałąź claude-wip/d5-i18n-manifest-2 nietknięta.
- Skrypty pomiarowe w /tmp/claude-0/s/978716030049/scratchpad/fc-analysis/ (k1b.mjs, ui3-base.json, ui3-c824.json, before-zarzut1.log). Poza repo.
- Brak zapisu plików raportu .md: system zabrania zapisu raportów .md; pełna treść zwrócona w tym polu.
- Cargo nie był uruchamiany (ta ocena nie wymaga bramek Rust); nie powstał katalog .target.
- DEPLOY/PUSH: NIE WYKONANO; brak merge, PR, push, zmian w gra/.
