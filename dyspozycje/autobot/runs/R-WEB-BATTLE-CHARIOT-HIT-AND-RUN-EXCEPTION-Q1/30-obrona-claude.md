STATUS: INFRA
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), runda obrony 1
GOAL: rydwany w wyjatku "uderz i odskocz" jak konnica zwarciowa (B2b); zdolnosc strzelania bez zmian.
BAZA/KANDYDAT: ea1a53a55cc2f53753a29bcb28b41d99a7910a63 (detached, zgodnie z zarzutami).
ZMIANY/COMMIT: commit obrony z plikami: gra/tools/battle-engagement-lock-asserts.cjs (checkMounted: dla FxChariotArcher oczekiwanie "nie zwiazany po ataku wrecz" zamiast "zblokowany: nie strzela/nie rusza/bije wrecz bez pociskow"; jawna galaz nm === 'FxChariotArcher'), gra/tools/battle-engagement-lock-entry.ts (tylko komentarz S7), ten raport. Kod gry (battleScene.ts) NIE zmieniony.

ODPOWIEDZI NA ZARZUTY:
- Zarzut 1 (battle-engagement-lock-test czerwony, FAIL 5 dla FxChariotArcher): PRZYJMUJE. Asercje S7 w checkMounted zakladaly zblokowanie rydwanu; po B2c rydwan nie jest wiazany (link() w _engageMelee zwraca wczesnie dla isMeleeCavalryExempt), wiec engagedWith rydwanu jest puste. Asercje dla rydwanu przepisano na nowa regule. Konnica lucznicza (FxCavArcher) nadal sprawdzana w pelnym zakresie. NIE ZMIERZONO: uruchomienie testu na kandydacie po poprawce (patrz zarzut 2 / INFRA).
- Zarzut 2 (nie wykonano K5/K6/K7): PRZYJMUJE. Powod: brak node_modules w worktree (gra/node_modules nie istnieje, brak vite; w glownym checkout tez brak). Instalacja (npm ci --ignore-scripts) jest na liscie zakazow dispatchu, a wolne miejsce na / wynosi 2,2 GB (wymog >= 3 GB). Nie uruchomiono zadnej bramki w tej rundzie.
- Zarzut 3 (brak pomiaru AUTO na maksimum): PRZYJMUJE. NIE ZMIERZONO. Maksimum ustawien dla tego pomiaru nie zostalo ustawione (wymaga harnessu z zainstalowanym gra/).
- Zarzut 4 (interpretacja: rydwan z dystansem i strzelanie): CZESCIOWO ODRZUCAM z dowodem z kodu, reszta do potwierdzenia.
  Dowod: battleScene.ts:1615-1622 isMeleeCavalryExempt zwraca true dla kazdego rydwanu (takze Rydwan egipski z atakiem dystansowym) przed sprawdzeniem attackRange; battleScene.ts:9451 (link) i :9517 (postStrikeBlocked) traktuja go jak konnice zwarciowa. Zmiana NIE dotyka sciezki strzelania (brak zmian w kodzie ataku dystansowego). Czy po ciosie wrecz rydwan strzela w tej samej rundzie i czy odskok zuzywa pociski: NIE ZMIERZONO (wymaga uruchomienia testu).

TESTY: NIE ZMIERZONO. Wykonano tylko: node --check tools/battle-engagement-lock-asserts.cjs -> SYNTAX_OK.
BLOKADY: brak node_modules (vite, typescript w gra/); npm ci zakazany dispatchem; df / = 2,2 GB < 3 GB. Do wykonania przez orkiestratora/FC: node ./node_modules/typescript/bin/tsc --noEmit; node tools/battle-engagement-lock-test.cjs; mutacje engagement-lock; bramki K5/K6/K7 z dispatchu.
RUNDY: 1/5 (obrona)
NASTEPNY KROK: uruchomic bramki na zainstalowanych zaleznosciach (K5 + battle-engagement-lock-test) przed Final Control; ewentualnie zmienic S7 dla rydwanu, jesli test pokaze inny wynik niz "nie zwiazany".
UWAGI-DLA-ORKIESTRATORA: wczesniejszy raport 10-operator-claude.md zostaje; ten plik jest odpowiedzia na zarzuty. Rydwany nadal sa liczone w chariotStrikes/chariotHops (battle-engagement-lock-entry.ts) bez zmian.
DEPLOY/PUSH: NIE WYKONANO

## OBRONA RUNDA 2 (Haiku, odpowiedź na zarzuty Evaluatora b702b711292 / 97ec61e84)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), obrona runda 2
GOAL: rydwany w wyjątku „uderz i odskocz" (jak konnica zwarciowa z B2b): nie są wiązane po ciosie wręcz i mogą odskoczyć; zdolność strzelania bez zmian.
BAZA/KANDYDAT: kandydat 97ec61e84 (detached); baza porównawcza 9e61f2c9f (origin/main przed B2c).
ZMIANY/COMMIT: gra/tools/battle-engagement-lock-asserts.cjs (checkMounted: dla FxChariotArcher dodano pozytywną asercję „po ataku wręcz rydwan wykonuje ruch albo strzał w 2 turach" oraz „amunicja nie rośnie"; pozostałe asercje bez zmian). Kod gry (battleScene.ts) NIE zmieniony. Commit: patrz sekcja SHA w odpowiedzi orkiestratora.

ODPOWIEDZI NA ZARZUTY:
- Zarzut 1 (K6: tabela baza vs kandydat niekompletna): PRZYJMUJĘ i UZUPEŁNIAM. Serialny rerun na kandydacie i bazie (baza: git archive 9e61f2c9f gra, node_modules dowiązane z kandydata).
  Kandydat (rc) / baza (rc), ten sam komunikat FAIL na obu:
  * battle-manual-melee-live-test: 1 / 1 — „Browser errors during active doctrine battle: Unexpected token '<'" (środowisko, istniejące na bazie)
  * battle-manual-control-multicycle-live-test: 1 / 1 — „Active round pointer immediate move did not execute" (timeout 30 s, istniejące na bazie)
  * battle-large-return-live-test: 2 / 2 — „no browser page or console errors"
  * battle-manual-full-roster-pointer-live-test: 2 / 2 — „no browser page or console errors"
  * battle-defeat-survivor-retreat-browser-test: 1 / 1 — „FAIL case { siege: false, mode: 'skip', seed: 1 }", BROWSER FAIL 1
  * battle-manual-queued-order-lifecycle-live-test: 1 / 1 — jak multicycle (timeout 30 s)
  * battle-manual-orders-live-open-tile-deterministic-test: 2 / 2 — „no browser page or console errors"
  Zielone na kandydacie (rc=0 w rerunie szeregowym): battle-siege-machines-walls-mutation-test, battle-manual-melee-browser-test (flaky na obu drzewach), battle-collision-arbitration-test (347 s), battle-skip-siege-parity-live-test (575 s; wcześniej rc=124 przy limicie 500 s, to czas, nie wynik).
  Wniosek: żadnej różnicy wynikowej kandydat vs baza w red set; czerwone są przedistniejące (środowisko przeglądarki/timeouty), nie regresja B2c. Pełna tabela K6 po 88 plikach: nie wykonano ponownie w całości (75 zielonych z sweepu r2 bez zmian kodu od tamtego przebiegu, kandydat ten sam); NIE ZMIERZONO: pełny sweep po zmianie asercji (poniżej wykonano tylko battle-engagement-lock-*).
- Zarzut 2 (K7: maksimum nieznane, pytanie o strzelanie rydwanu egipskiego NIE ZMIERZONO): CZĘŚCIOWO PRZYJMUJĘ.
  Maksimum prędkości: harness battle-engagement-lock-entry.ts ustawia scene._setSpeedIdx(9, {clamp:true}) i speedMul=8 (to maksimum z harnessu). Trudność AI: fixture ustawia cywilizacje: [] — wpływ trudności na bitwę AUTO w tym harnessie NIE ZMIERZONO i nie został potwierdzony jako maksimum.
  Pytanie Rydwan egipski po ciosie wręcz: NIE ZMIERZONO w tej rundzie (sonda wymagałaby nowej fixtury z ciosem wręcz rydwanu egipskiego i zapisem pocisków per strzał). Nowa asercja pokrywa tylko FxChariotArcher (rydwan z łukiem) i dowodzi ruchu lub strzału po ciosie, nie samego strzału ani zużycia pocisków przy odskoku.
- Zarzut 3 (usunięte asercje dla rydwanu bez zamiennika): PRZYJMUJĘ i NAPRAWIAM. Dodano pozytywną asercję: po ataku wręcz rydwan w 2 turach wykonuje ruch albo strzał (ev.t ranged/move od aId) oraz amunicja nie rośnie. Dowód: battle-engagement-lock-test OK (12 scenariuszy, 3 bitwy AUTO), rc=0 po zmianie; battle-engagement-lock-mutation-test OK (13 mutacji wykrytych), rc=0.
  Uwaga: asercji „nie strzela/nie rusza" nie przywrócono, bo dla rydwanu po B2c są fałszywe (wyjątek „uderz i odskocz").
- Zarzut 4 (margines chariotHops >= 1, test zależny od ziarna): ODRZUCAM część „zależny od ziarna" z dowodem: battle-cavalry-melee-exception-test uruchomiony DWUKROTNIE na kandydacie daje identyczny wynik „OK (7 bitew AUTO; cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2)", rc=0 oba razy (ziarna 11–17, stałe). Test jest deterministyczny, nie niestabilny. Margines (2 odskoki przy progu 1) pozostaje cienki: NIE ZMIERZONO rozkładu chariotHops per bitwa (harness nie drukuje wartości per bitwa); nie zmieniano progu.
- Zarzut 5 (tytuł commita sprzeczny z BLOKADAMI, archiwalna sekcja r1 w raporcie): PRZYJMUJĘ jako nit. Raport operatora 10-operator-claude.md nie jest zmieniany w tej rundzie (poza allowlistą obrony); FC ma przy integracji uznać stan z sekcji r2 raportu operatora i 30-obrona. Tytuł commita 97ec61e84 pozostaje historyczny.

TESTY (na kandydacie + poprawka obrony, bez npm run build/dev):
- node ./node_modules/typescript/bin/tsc --noEmit: EXIT=0 (przed i po zmianie asercji nie dotyczy kodu gry; wykonano po npm ci --ignore-scripts).
- node tools/battle-engagement-lock-test.cjs: OK (12 scenariuszy, 3 bitwy AUTO), rc=0 (po poprawce).
- node tools/battle-engagement-lock-mutation-test.cjs: OK (13 mutacji wykrytych), rc=0 (po poprawce).
- node tools/battle-cavalry-melee-exception-test.cjs: OK x2 (identyczny wynik), rc=0 x2.
- K6 rerun 11 czerwonych/niepewnych testów: patrz ODPOWIEDŹ 1 (kandydat vs baza).
- Nie wykonano ponownie: pozostałe K5 (logic, tech-tree, research, unit-replace, combat, unit-power, hybrid-salvo + mutacje, skip-equals-auto, natural-chariot-*) — NIE ZMIERZONO w tej rundzie; kod gry bez zmian w obronie r2, a wynik r2 operatora (zielony) pozostaje aktualny dla kodu 97ec61e84.

BLOKADY:
1. K7 maksimum trudności AI w harnessie: NIE ZMIERZONO (zakładam wpływ 0 w fixturze z cywilizacje: []).
2. Pytanie o strzelanie Rydwanu egipskiego po ciosie wręcz i zużycie pocisków przy odskoku: NIE ZMIERZONO.
3. Rozkład chariotHops per bitwa: NIE ZMIERZONO.
4. Pełny sweep battle-* po zmianie asercji: NIE WYKONANO (zmiana dotyczy tylko pliku asercji engagement-lock; uruchomione testy wiążące z nią).
5. Środowiskowe FAIL (Unexpected token '<', timeouty, „no browser page or console errors") istnieją też na bazie 9e61f2c9f.

RUNDY: 2/5 (obrona)
NASTĘPNY KROK: FC: (a) pomiar Rydwanu egipskiego (strzał po ciosie, pociski przy odskoku) i maksimum trudności; (b) decyzja, czy przyjąć wąski margines chariotHops; (c) pełny sweep battle-* jeśli FC wymaga kompletnej tabeli.
UWAGI-DLA-ORKIESTRATORA: node_modules zainstalowane w gra/ tego worktree (npm ci --ignore-scripts, zgodnie z dispatchem r2). Kopia bazy w scratchpad (base/gra, dowiązany node_modules) do usunięcia po FC. Logi w scratchpad.
DEPLOY/PUSH: NIE WYKONANO
