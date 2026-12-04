# R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1 — Evaluator (Sonnet), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: Q57=C — AI przejmuje puste miasto wroga (w wojnie) obok swojej jednostki w zbiórce kampanii generała od razu w turze.
KANDYDAT: 35f7dba34 (baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c)

## ZMIANY/COMMIT (allowlista)
`git diff --name-only baza..35f7dba34`: gra/src/game/ai.ts, gra/tools/ai-gathering-empty-city-capture-test.cjs, runs/<ID>/10-operator-claude.md. Wszystko w allowliście; brak gra/data, WERSJE.md, main.ts. Diff ai.ts = +45 linii, tylko nowa funkcja pomocnicza i jedna gałąź w gałęzi recruiting/gathering; brak usuniętych/osłabionych asercji (testy tylko dodane); reguły walki i warunki wojny bez zmian.

## TESTY (własne, surowe wyniki w tym worktree, npm ci --ignore-scripts)
- tsc --noEmit: 0 błędów.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6 pass 0 fail.
- ai-test 297/0 (baza też 297/0); zero-trust unit 44/0; war-declare-zero-trust 45/0.
- ai-general-war-campaign-test 52/0 (baza też 52/0); ai-city-garrison-min-one-test 38/0.
- Test tematu: kandydat 8/0; na ai.ts z bazy 6 pass / 2 fail (czerwony->zielony potwierdzony).
- Mutacje: (M1) wyłączenie gałęzi przejęcia -> 2 FAIL (test łapie). (M3) usunięcie sprawdzenia obrońcy na heksie -> 1 FAIL (łapie). (M2) usunięcie `!claimedCityIds.has` -> 8/0, MUTANT PRZEŻYŁ (zarzut 1).
- NIE ZMIERZONO: ai-general-war-campaign-live-test (wymaga Chromium/vite; baza 60/9, brak porównania przed/po); pomiar skutku w partiach 4242/1337 oraz scenariusz FAKTY na żywo (operator też NIE ZMIERZONO).

## ZARZUTY
1. gra/tools/ai-gathering-empty-city-capture-test.cjs, „Kontrola 6” (ok. l.116–125): jednostka `infantry-b` na (17,3) jest w odległości 2 od miasta (18,4) (hexDistance: dq=1, dr=1, ds=2), więc nie jest sąsiadką; asercja `capturing.length <= 1` jest pusta. Dowód: mutacja usuwająca `!claimedCityIds.has(c.id)` daje nadal 8 passed, 0 failed. Limit „jedna jednostka na miasto” jest nietestowany. Poprawka: druga jednostka na heksie faktycznie sąsiednim (np. (17,5) lub (18,3)).
2. Test nie sprawdza wpływu na pozostałe jednostki (kontrola „druga jednostka dalej zbiera się do wodza”) ani widoczności (`visibleHexes`) / fortu-baszty przez `cityBuildings` — tylko maMur. Drobna luka pokrycia, nie wada kodu.
3. Brak pomiaru (5) z dispatchu (partie 4242/1337, FAKTY na żywo, live 60/9 przed/po) — jawnie NIE ZMIERZONO w raporcie operatora; kryterium (c) niespełnione, orkiestrator decyduje, czy wymagać przed FALĄ.
4. Uwaga projektowa (nie błąd): gałąź dotyczy każdego wroga w wojnie (aiCanEngageOwner), nie tylko celu kampanii — zgodne z treścią „wroga w stanie wojny”; jednostka bez ruchLeft nie jest sprawdzana (rozkaz zostanie obsłużony/odrzucony przez egzekutor jak w gałęzi 4b).

## BLOKADY
Brak; podpis commita — patrz DEPLOY/PUSH.

## RUNDY
1/5 (Evaluator, bez werdyktu końcowego).

## NASTĘPNY KROK
Obrona/Operator: naprawić Kontrolę 6 (zarzut 1), zdecydować co do pomiaru live (zarzut 3); potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
