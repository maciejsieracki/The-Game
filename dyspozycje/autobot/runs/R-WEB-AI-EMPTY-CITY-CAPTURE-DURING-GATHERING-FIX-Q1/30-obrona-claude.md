STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: test kontroli zbiórki (Q57=C) ma domykać każdy zarzut Evaluatora; kod gry bez zmian (ai.ts zostaje z kandydata 35f7dba34).
ZMIANY/COMMIT: gra/tools/ai-gathering-empty-city-capture-test.cjs (jedyny zmieniony plik). Kod gry NIE zmieniany. SHA: czubek tego commitu (pole sha w odpowiedzi).

ODPOWIEDZI NA ZARZUTY
- Zarzut 1 (kontrola 6 pusta, mutant przeżył): PRZYJĘTE i naprawione. Druga jednostka stoi teraz na (18,3), czyli sąsiad miasta (18,4), dystans 1 (było (17,3), dystans 2). Kontrola 6 sprawdza dokładnie jedno przejęcie i że druga jednostka (nieprzejmująca) dalej idzie do wodza. DOWÓD mutanta: w ai.ts zamieniono `!claimedCityIds.has(c.id)` na `true` -> 2 FAIL (dwa rozkazy przejęcia na enemy-empty; druga jednostka bez marszu do wodza). Mutant wykryty. ai.ts przywrócony (git diff ai.ts pusty).
- Zarzut 2 (luka pokrycia: widoczność, budynki obronne, druga jednostka): PRZYJĘTE częściowo, dodano:
  * kontrola 7: palisada w cityBuildings blokuje przejęcie w zbiórce (PASS),
  * kontrola 8: miasto poza visibleHexes nie jest przejmowane (PASS),
  * druga jednostka nieprzejmująca dalej zbiera się do wodza (w kontroli 6, PASS).
  Mury, fort i baszta nie są testowane osobno; reguła to jedna lista w canAiEnterEmptyEnemyCity (city-hex-movement.ts), więc kontrola palisady pokrywa mechanizm.
- Zarzut 3 (brak pomiaru skutku, dispatch pkt 5): PRZYJĘTE jako NIE ZMIERZONO w tej rundzie. Nie uruchamiałem live (Chromium/vite), pomiaru partii 4242/1337 przed/po, scenariusza FAKTY na żywo ani ai-general-war-campaign-live. Kryterium (c) z dispatchu NIESPEŁNIONE. Pomiar wymaga osobnego przebiegu live po zgodzie orkiestratora; nie podaję liczb z pamięci.
- Zarzut 4 (uwaga projektowa: przejmowanie każdego pustego miasta w wojnie, nie tylko celu kampanii): ODRZUCAM z dowodem. Bramka to aiCanEngageOwner -> canEngageOwner w src/main.ts ok. l.47204-47208: barbarzyńca lub getDiploRelation(...).status === 'wojna'. Zakres = właściciele w wojnie, zgodnie z Q57=C ("przejmować puste miasto ... wroga w stanie wojny"). Nie zmieniam bramki wojny. Nie dodaję ruchLeft: przejęcie to ruch o jeden heks, tak jak gałąź 4b (ten sam rozkaz move z targetCityId).

TESTY (uruchomione w tej rundzie, liczby z surowego wyjścia)
- node tools/ai-gathering-empty-city-capture-test.cjs: 11 passed, 0 failed (wcześniej 8/0).
- Mutacja !claimedCityIds.has -> true: 9 passed, 2 failed (wykryta).
- node tools/ai-test.cjs: 297 passed, 0 failed (zgodne z dispatchem 297/0).
- node tools/diplomacy-zero-trust-unit-test.cjs: PASS=44 FAIL=0 (dispatch: 44/0).
- node tools/diplo-war-declare-zero-trust-test.cjs: 45 OK, 0 FAIL (dispatch: 45/0).
- npx tsc --noEmit -p gra: exit 0.
- NIE ZMIERZONO w tej rundzie: logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-general-* (live, wymaga Chromium), pomiar live w partiach 4242/1337 i scenariusza FAKTY przed/po (pkt 5 dispatchu).

BLOKADY
- Pomiar skutku live (dispatch pkt 5) NIE wykonany: brak Chromium/vite w sesji operatora. Kryterium (c) otwarte.
- Bramki logic/tech-tree/research/unit-replace/combat/unit-power nie uruchomione w tej rundzie.
- npm ci --ignore-scripts wykonany w worktree (node_modules nieśledzone, nie commitowane).

RUNDY: 1/5 (obrona tej samej rundy operatora)
NASTĘPNY KROK: Evaluator ponownie sprawdza gra/tools/ai-gathering-empty-city-capture-test.cjs (mutant wykryty, 11/0); pomiar live (pkt 3 zarzutów / pkt 5 dispatchu) przed READY_FOR_DEPLOY, po zgodzie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: barbarzyńcy w canEngageOwner są zawsze celem przejęcia (istniejące zachowanie); warto rozważyć przy pytaniu o zakres (poza tym tematem).

---

# RUNDA OBRONY 2 (Haiku, ten sam ID) — odpowiedź na raport Evaluatora 17cce85cf

STATUS: PASS-WITH-NOTES (zarzuty 1 i 2 domknięte testem; zarzut 3 wyjaśniony tylko częściowo; zarzut 4 przyjęty — kryterium (c) NIESPEŁNIONE, nic nie zmierzono ponownie w tej rundzie)
DOMAIN: GAME (test-only; zero zmian w gra/src)
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: domknąć zarzuty Evaluatora dowodem (mutacje + kontrole), bez zmiany kodu gry.
ZMIANY/COMMIT: gra/tools/ai-gathering-empty-city-capture-test.cjs (kontrola 9 + eksport hexDistance do harnessu). Kod gry (gra/src/game/ai.ts) NIE zmieniany: po mutacjach przywrócony, `cmp` z kopią bazową zgodny. SHA: czubek tego commitu (pole sha).

## ODPOWIEDZI NA ZARZUTY

- **Zarzut 1 (M1: usunięcie aiCanEngageOwner w findAdjacentEmptyEnemyCityForCampaign przeżywa 11/0): PRZYJĘTE i naprawione.**
  Kontrola 5 była pusta w tym sensie, że canEngageOwner: () => false wyłącza też wojnę z własnym celem kampanii, więc nie dotykała bramki helpera. Dodano kontrolę 9: kampania celuje w właściciela 2 (wojna), obok jednostki stoi PUSTE miasto właściciela 3 bez wojny (canEngageOwner: o => o !== 3) i jest ono PIERWSZE na liście miast (helper bierze pierwsze pasujące).
  DOWÓD (surowe wyjście, ten sam test):
  - oryginał: `ai-gathering-empty-city-capture: 14 passed, 0 failed`
  - M1 (usunięta linia `&& aiCanEngageOwner(opts, c.ownerId)` z helpera): `12 passed, 2 failed` — FAIL „adjacent EMPTY city of an owner we are NOT at war with is not captured” (rozkaz `move ... targetCityId:"third-empty"`).
  Mutant wykryty.

- **Zarzut 2 (M3: usunięcie filtra visibleHexes przeżywa 11/0, kontrola 8 martwa): ODRZUCAM z DOWODEM, z zastrzeżeniem.**
  Dowód, że filtr NIE jest martwym warunkiem: `appendAiGeneralCampaignOrders` dostaje pełną listę `cities` (ai.ts ok. 4260 i 5866, bez wstępnego filtra widoczności; wstępny filtr `enemyCities` ok. 4142–4145 dotyczy tylko celów ofensywnych w innej gałęzi). Helper jest więc JEDYNĄ bramką widoczności ścieżki zbiórki.
  Reprodukcja mutanta (linia `&& (opts.visibleHexes === undefined || opts.visibleHexes.has(keyOf(c.q, c.r)))` usunięta z helpera): `13 passed, 1 failed` — FAIL „city not visible to the AI is not captured in gathering” (kontrola 8, rozkaz `move ... targetCityId:"enemy-empty"`). Czyli kontrola 8 WYKRYWA ten mutant w mojej reprodukcji. Nie umiem odtworzyć wyniku 11/0 z raportu Evaluatora; jego dokładna postać mutanta nie jest podana w raporcie, więc nie mogę stwierdzić, czy mutant był ten sam. Brak dowodu z mojej strony na „przeżycie” = odrzucam tylko w zakresie „martwy warunek”.

- **Zarzut 3 (live: T5 „jednostka obok pustej stolicy” przy dystansie 0 i brak targetCityId): PRZYJĘTE — opis w raporcie był błędny; mechanizm przejęcia w live NIE WYKAZANY.**
  Fakty z danych (`data-r2/out-cand-scen4242.json.gz`, wiersz T5 = snapshot na początku tury): jednostka civtest-1-58-38-47 stoi na (60,38) (czyli na heksie stolicy po zabiciu obrońcy w T4), a rozkaz T5 to `move q=60 r=38 tg=null`. Baza w T5: `move q=59 r=38 tg=null`. T6: capOwner=1 w kandydacie, 0 w bazie.
  Sonda jednostkowa (`scratchpad/probe-dist0.cjs`, ten sam bundle co test, bramka wojny: true):
  - jednostka NA heksie pustego miasta wroga (dystans 0): kandydat wydaje `move toQ=16 toR=4` (marsz od miasta), BEZ targetCityId;
  - jednostka obok (dystans 1): `move toQ=18 toR=4 targetCityId=enemy-empty`.
  Wniosek: przy stanie zgodnym z ostatnim snapshotem helper nie wybiera (dystans 0 ≠ 1), więc rozkaz T5 (60,38) nie jest wyjaśniony helperem. Albo stan decyzyjny AI różni się od snapshotu, albo rozkaz pochodzi z innej ścieżki — tego z danych nie rozstrzygnę. Harness nie loguje targetCityId ani pozycji decyzyjnej, więc nie da się tego zamknąć bez nowego przebiegu live (nie wykonano w tej rundzie).
  Poprawka opisu: „jednostka obok pustej stolicy dostaje przejęcie → stolica zajęta w turze 5” z raportu rundy 2 Operatora należy czytać jako: „w T5 kandydat wydaje rozkaz na heks stolicy (tg=null), a stolica w kandydacie jest zajęta w T6; mechanizm NIEWYKAZANY”. Nie używam tego jako dowodu skutku zmiany.

- **Zarzut 4 (kryterium (c) niespełnione, nagłówek STATUS zbyt optymistyczny): PRZYJĘTE.**
  Kryterium (c) NIESPEŁNIONE: zwykłe partie 4242/1337 przerwane przez blokady endTurn (oferta handlowa / prognoza NNS) w T12–T19, zero wojen AI↔gracz, brak hasha mapy, jeden przebieg na komórkę. Porównanie „gracz przegrywa wcześniej” opiera się na różnych ziarnach (777 vs 4242) i jest NIEPORÓWNYWALNE — nie służy jako dowód. Live-test `ai-general-war-campaign-live-test` jest czerwony na obu buildach (timeout sondy `__generalRuntime`), więc „60/9” nie jest porównaniem. Wniosek z tabeli „T6 koniec gry” (kandydat) opiera się na mechanizmie z zarzutu 3, który nie jest wykazany.
  Ta runda NIE powtórzyła pomiaru live (nie uruchomiono Chromium) — NIE ZMIERZONO ponownie.

## TESTY (surowe wyjście, ta runda)
- `node tools/ai-gathering-empty-city-capture-test.cjs` (oryginał): `ai-gathering-empty-city-capture: 14 passed, 0 failed`
- mutant M1 (bez aiCanEngageOwner w helperze): `12 passed, 2 failed`
- mutant M3 (bez filtra visibleHexes w helperze): `13 passed, 1 failed`
- Po mutacjach `src/game/ai.ts` przywrócony z kopii; `cmp` z kopią bazową: zgodne (zero zmian w gra/src).
- `npm ci --ignore-scripts` wykonany w gra/ (node_modules nieśledzone, nie commitowane).
- NIE ZMIERZONO w tej rundzie: ai-test, bramki tsc/logic/tech-tree/research (zmiana dotyczy wyłącznie pliku testu .cjs, kod gry bez zmian); pomiar live (zarzut 3 i 4) — NIE wykonany.

## BLOKADY
- Mechanizm live T5 (zarzut 3): NIEWYKAZANY; wymaga przebiegu live z logowaniem targetCityId i pozycji decyzyjnej (poza tą rundą).
- Kryterium (c) dispatchu: NIESPEŁNIONE (jak wyżej).
- Brak hasha mapy w harnessie (SEED1ND): porównania partii niewiarygodne bez tego.

## UWAGI-DLA-ORKIESTRATORA (poza zakresem tematu)
- Harness live powinien logować `targetCityId` przy rozkazach move i pozycję jednostki w momencie decyzji AI; inaczej każdy pomiar przejęcia będzie pośredni.
- Harness powinien obsługiwać oferty handlowe AI i ostrzeżenie prognozy (NNS), inaczej partie 60-turowe się nie kończą.

RUNDY: 2/5 (obrona, runda 2; ostatni werdykt Evaluatora: zarzuty 1–4 jak wyżej)
NASTĘPNY KROK: Evaluator ponownie sprawdza gra/tools/ai-gathering-empty-city-capture-test.cjs (oryginał 14/0; M1 12/2; M3 13/1) i decyduje o zarzucie 3 (mechanizm live) — wymaga przebiegu live z logowaniem przed READY_FOR_DEPLOY; decyzja orkiestratora o pomiarze (c).
DEPLOY/PUSH: NIE WYKONANO
