# R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1 — Evaluator (Sonnet), runda 2

STATUS: PASS-WITH-NOTES (kod bez zastrzeżeń blokujących; pomiar (c) niekompletny; 4 zarzuty)
DOMAIN: GAME
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: Q57=C — AI przejmuje puste miasto wroga w stanie wojny od razu, także w zbiórce kampanii generała.
ZMIANY-COMMIT: oceniony kandydat dc720c7ac (baza 12bf1e4e3). Allowlista: `git diff --name-only 12bf1e4e3..dc720c7ac` = tylko `runs/<ID>/10-operator-claude.md` i `runs/<ID>/data-r2/*` (11 plików). Zero zmian w gra/src, gra/data, gra/tools (potwierdzone `git diff --stat 12bf1e4e3 dc720c7ac -- gra` = pusty). Kod z r1 (ai.ts +45) = 12bf1e4e3, zero zmian w r2.

## TESTY (własne, surowe wyniki, checkout dc720c7ac, `npm ci --ignore-scripts`)
- tsc --noEmit: exit 0
- ai-gathering-empty-city-capture-test: 11 passed, 0 failed
- ai-test: 297/0; logic-test: 213/213; tech-tree: 20/0; research: 33/0; unit-replace: 21/21; combat: 6/6; unit-power: 6/0; diplo-war-declare-zero-trust: 45/0; diplomacy-zero-trust-unit: 44/0; ai-general-war-campaign-test: 52/0
- ai-general-war-campaign-live-test (kandydat): EXIT 1, `page.waitForFunction: Timeout 20000ms` na gotowości sondy, 0 PASS (odtworzone; zgodne z raportem operatora; "60/9" nie odtworzone — przedistniejące, brak różnicy przed/po).

## MUTACJE WŁASNE (podmiana `ai.ts`, test tematu; plik przywrócony, `git diff` czysty)
- M2 (hasDefenders=false): wykryta (1 FAIL, kontrola obrońcy).
- M4 (usunięcie `!claimedCityIds.has`): wykryta (2 FAIL).
- M5 (wyłączenie gałęzi przejęcia): wykryta (3 FAIL).
- M1 (usunięcie `aiCanEngageOwner` z helpera): PRZEŻYŁA (11/0).
- M3 (usunięcie filtra `visibleHexes` z helpera): PRZEŻYŁA (11/0).

## ZARZUTY
1. Luka testu: mutacja M1 przeżywa. Kontrola 5 (`canEngageOwner: () => false`) nie wykonuje bramki wojny z helpera (jednostka nadal idzie ku wodzowi, bo kampania/ścieżka odfiltrowuje cel wcześniej). Dowód własny: miasto trzeciego właściciela (3) bez wojny (`canEngageOwner: o => o === 2`), kampania celuje w właściciela 2: oryginał = marsz do wodza; M1 = `move ... targetCityId:'third-empty'` (AI przejęłoby miasto wroga, z którym nie ma prawa walczyć). Kod jest poprawny, ale żaden test nie chroni tej bramki (kontrola 5 jest pozorna). Zalecenie: kontrola z kampanią w właściciela A i pustym miastem właściciela B bez wojny.
2. Luka testu: M3 przeżywa; kontrola 8 (`visibleHexes: new Set()`) przechodzi także bez filtra helpera (w wariancie z widocznością tylko lidera i jednostki oryginał i M3 dają ten sam wynik — filtr nie jest wykonywany w żadnym scenariuszu testu). Brak dowodu, że filtr mgły działa lub że jest potrzebny (możliwy martwy warunek). Niski priorytet.
3. Dowód live scenariusza FAKTY nie pokazuje mechanizmu przypisywanego zmianie: (a) harnessowy log rozkazów ma `tg:null` dla rozkazu T5 kandydata (nie zapisuje `targetCityId`), więc "dostaje rozkaz przejęcia" jest wnioskiem z docelowych współrzędnych (60,38 = stolica) i z `capOwner=1` w T6, nie z zapisanego rozkazu; (b) snapshot początku T5 (`aiNear`, oba buildy) pokazuje jednostkę `civtest-1-58-38-47` NA heksie stolicy (60,38; dystans 0), a helper wymaga dystansu dokładnie 1 (`hexDistance===1` w `isWithinCityAttackRange` i `canAiEnterEmptyEnemyCity`) — raport opisuje to jako "obok pustej stolicy" i nie wyjaśnia rozbieżności (pozycja w snapshocie vs ścieżka kodu; poprzednia próba dla jednostki na heksie miasta była wycofana jako nieskuteczna). Różnica baza/kandydat (T5 move do (60,38) vs (59,38); T6 capOwner=1) jest realna i powtarzalna między buildami na tym samym ziarnie (T4/T5 identyczne snapshoty), ale mechanizm nie jest wykazany.
4. Kryterium (c) niespełnione i opisane łagodnie: wszystkie 4 przebiegi 60-turowych partii skończyły się w T12–T19 (oferta handlowa/NNS blokują `endTurn`: base 4242 T12, cand 4242 T12, base 1337 T19, cand 1337 T15), 0 wojen AI↔gracz, więc "0 utraconych miast" nic nie mówi o skutku zmiany; brak hashy map (SEED1ND), 1 przebieg na komórkę. Raport uczciwie oznacza NIE ZMIERZONO, ale nagłówek STATUS "pomiar wykonany" przesadza. Porównanie "czy gracz przegrywa wcześniej niż bez generała" opiera się na ziarnie 777 vs 4242 (różne mapy, NIEPORÓWNYWALNE) — wniosek "nie wcześniej (T6 vs T6)" jest tylko jakościowy.

Zgodność danych z raportem (zweryfikowane z `data-r2/*.json.gz`): scen4242 baza T5–T13 stolica gracza (me=1), kandydat T6 capOwner=1/me=0 + gameOver; scen777 identyczny w obu (T6); ctrl: 0 wojen, me=1, brak rozkazów `targetCityId` na miasta gracza. Poziom maksymalny harnessu (Trudny, koszty Wysoki, civTypes 14, rzeki Dużo) potwierdzony w kodzie harnessu. Brak osłabionych testów, brak zmian logiki poza zakresem.

## BLOKADY
Brak blokad infrastrukturalnych. Podpis commitu raportu wg konfiguracji repo.

## RUNDY
Ocena rundy 2/5 (kandydat dc720c7ac). Nie wydaję werdyktu końcowego.

## NASTĘPNY KROK
Final Control: rozstrzygnąć, czy zarzut 3 (mechanizm live) wymaga dopisku/diagnozy, oraz czy luki 1–2 (testy) naprawić obroną (Haiku); (c) pozostaje NIE ZMIERZONO (wymaga harnessu obsługującego oferty handlowe/NNS — osobny temat).

## UWAGI-DLA-ORKIESTRATORA
- Kod ai.ts z r1 przeszedł wszystkie bramki; luki dotyczą testów i dowodu live, nie logiki.

DEPLOY/PUSH: NIE WYKONANO
