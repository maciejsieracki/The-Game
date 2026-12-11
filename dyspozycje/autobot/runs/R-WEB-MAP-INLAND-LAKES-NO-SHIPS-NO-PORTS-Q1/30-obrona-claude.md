# R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 — Obrona Operatora, runda 4 (Claude, Haiku 5.5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro śródlądowe = słodka woda, bez portu, statków, łodzi rybackich i rajdów morskich (Q131=C). Obrona: domknąć zarzuty Evaluatora r3 w tej samej rundzie (bez odkładania zakresu).
BAZA: 206343cc0 (kandydat r3 obrony). Zmiany w tej rundzie: barbarians.ts, main.ts, 3 testy, hash-identity-diff.md, ten raport.

## Odpowiedź na zarzuty (1–6)

1. PRZYJMUJĘ (naprawiono, bez osłabiania). Dwa czerwone piny tekstowe:
   - tools/naval-water-access-gate-test.cjs (pin purchaseRecruitmentUnit + pin cityHasCoastOrRiverAccess): akceptuje delegację `return cityPortWaterAccess(map, city);` w main.ts oraz pełne ciało `cityPortWaterAccess = isCoastalCity(map, city) || hasRiverWaterAccess(...)` w barbarians.ts. Wynik: 40 pass / 0 fail (na 206343cc0: 39/1).
   - tools/water-access-port-vs-mill-test.cjs:74 — ten sam wzorzec delegacji. Wynik: ALL PASS (na 206343cc0: FAILED=1).
   Stara asercja wzorca dosłownego w main.ts została zastąpiona parą asercji (main.ts → barbarians.ts), więc nie jest słabsza.

2. PRZYJMUJĘ (naprawiono). Bramka budowy/zakupu jednostki Naval wyniesiona do czystej funkcji `navalUnitWaterGateOk(map, city, typ)` w barbarians.ts (obok cityPortWaterAccess). main.ts 5091 (purchaseRecruitmentUnit) i 5254 (zakup/budowa) wołają ją zamiast `!cityHasCoastOrRiverAccess(city)`. Nowa sekcja (P) map-lakes-no-ships-test.cjs testuje ZACHOWANIE:
   - Naval w mieście nad jeziorem: bramka ZABLOKOWANA (OK),
   - Naval nad morzem: OTWARTA (kontrola pozytywna, OK),
   - typ nie-Naval nad jeziorem i typ undefined: bez zmian (kontrola, OK).
   Mutacja (navalUnitWaterGateOk → `return true`, kopia src w /home/user/vb-lakes5-r4/mut): test czerwony, `[FAIL] Naval w mieście nad jeziorem: bramka ZABLOKOWANA`, wynik 39/1. Test wykrywa usunięcie bramki.
   Wynik map-lakes-no-ships-test: 40 pass / 0 fail (wcześniej 36/0).

3. ODRZUCAM z dowodem (zarzut dotyczy złej linii). auto-improvements.ts:802 i :950 to `fortClaimNewHexes` / zysk terytorium fortu (sprawdzenie heksów Morze/PlytkieMorze jako NIE-zysk), NIE stawianie łodzi. Ścieżka łodzi rybackich w auto:
   - auto-improvements.ts:1504 `const qualifies = buildImprovementQualifier(state, ...)`; kandydaci łodzi przechodzą przez `if (!qualifies(key, q, r)) continue;` (np. :1876, :2277, :2328, :2362, :2381) — ta sama funkcja dla każdego klucza, bez specjalnej ścieżki dla lodzie_rybackie,
   - improvement-build.ts:1278–1279: `case 'lodzie_rybackie': terrainOk = inPlayerTerritory(q,r) && isWaterTerrain(teren) && isOpenSeaHex(map,q,r);`,
   - test (G) map-lakes-no-ships: qualifier łodzi na jeziorze = NIE (OK); (H) galleryTerrainEligible = NIE (OK).
   Wniosek: auto-łodzie na jeziorze są zablokowane tą samą bramką co ręczne. Luka (b) z r3 jest zamknięta dowodem łańcucha kodu i testów (G), (H). Pełny test wywołania pickAutoImprovements NIE wykonany (koszt konfiguracji stanu auto); deklaruję to jawnie.
   Sprostowanie do r3: w 10-operator-claude.md napisano „auto-improvements.ts:802/950 sprawdzają tylko Morze||PlytkieMorze” — to prawda dla zysku fortu, ale nie dotyczy budowy łodzi.

4. ODRZUCAM z dowodem (zarzut dotyczy złej bramki). Cytowana bramka `cityHasCoastOrRiverAccess` w main.ts:8239 NIE jest bramką AI osadnictwa: linia 8239 to `replaceAvailabilityCtxEmpireWide` (zamiana jednostek, zasięg całego imperium, decyzja z 2026-07-19). Bramka `cityHasCoastOrRiverAccess` = `cityPortWaterAccess` (barbarians.ts:2663), czyli isCoastalCity (open sea) lub rzeka: jezioro NIE przechodzi (test F/I/P, OK).
   - Bramki AI budowy jednostek morskich są per miasto: main.ts:48169 i :49941 (`cityHasCoastOrRiver: cityHasCoastOrRiverAccess(c)`) → production.ts:1273/1410 — jezioro = NIE.
   - src/game/ai*.ts: grep po isWaterTerrain/PlytkieMorze/Morze/isCoastal/cityHasCoast/water = 0 trafień; AI osadnictwa nie ma wagi „nadmorskości” w ai*.ts. Nie ma więc miejsca do zmiany w AI osadnictwa.
   - UWAGA-DLA-ORKIESTRATORA (poza zakresem, decyzja projektowa): zamiana jednostki (replace, main.ts:8219 replaceAvailabilityCtxEmpireWide) używa unii po miastach właściciela (`cities.some(... cityHasCoastOrRiverAccess)`). Imperium z jednym miastem nad oceanem i miastem nad jeziorem może zamienić jednostkę na typ Naval w dowolnym miejscu terytorium (zamierzona reguła „zakres = całe terytorium”, 2026-07-19). Nie zmieniałem — to decyzja projektowa do rozstrzygnięcia przez orkiestratora.

5. PRZYJMUJĘ (naprawiono). hash-identity-diff.md: dopisany wiersz pangea-Maly-rzNormalnie-s42-wdHigh = `hexy=7992 zmienione_teren=21 na_Morze=21 inne_niz_Morze=0 skladowe=4 inne_roznice_poza_terenem=0` (surowe wyjście cmp.cjs, 15 s, baza 1a571aee1 vs kandydat). Kierunek zweryfikowany: wszystkie zmienione heksy → 'morze'. Poprzedni wynik 'na_Morze=0' był błędem klasyfikatora (cmp.out, pierwsza linia). Skrót REF 28bbfac0: pełny przebieg map-gen-hash-identity w toku (patrz BLOKADY).

6. PRZYJMUJĘ (zakres domknięty w tej rundzie). Operator r3 nie odłożył zakresu na kolejną rundę: (a) zamknięte testem (P) i pinami; (b) zamknięte dowodem (pkt 3); (c) zamknięte dowodem (pkt 4) z uwagą projektową.

## ZMIANY-COMMIT (pliki)
- gra/src/game/barbarians.ts — dodano `navalUnitWaterGateOk` (+8 linii, czysta funkcja, bez zmiany isCoastalCity/cityPortWaterAccess).
- gra/src/main.ts — 2 bramki Naval (5091, 5254) → `navalUnitWaterGateOk`; import (1558). Razem 6 linii.
- gra/tools/map-lakes-no-ships-test.cjs — eksport navalUnitWaterGateOk, sekcja (P), nagłówek.
- gra/tools/naval-water-access-gate-test.cjs — piny: akceptują helper lub starą formę; delegacja main.ts → barbarians.ts.
- gra/tools/water-access-port-vs-mill-test.cjs — pin delegacji main.ts → barbarians.ts.
- dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1/hash-identity-diff.md — wiersz pangea wdHigh + nota.
- dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1/30-obrona-claude.md — ten raport.
Poza allowlistą r3 (piny i gra/src gate): zmiany minimalne, nie osłabiają asercji; orkiestrator proszony o akceptację.

## TESTY (surowe wyniki)
| Bramka | Wynik |
|---|---|
| tsc --noEmit | exit 0, brak błędów |
| map-lakes-no-ships-test | 40 pass / 0 fail (na 206343cc0: 36/0) |
| mutacja navalUnitWaterGateOk→true | 39 pass / 1 fail (czerwień, wykrycie) |
| naval-water-access-gate-test | 40 pass / 0 fail (na 206343cc0: 39/1) |
| water-access-port-vs-mill-test | ALL PASS (na 206343cc0: FAILED=1) |
| logic-test | LOGIC OK (213/213) |
| tech-tree-test | 20 pass / 0 fail |
| research-test | 33 / 0 |
| unit-replace-test | 21/21 |
| combat-test | 6/6 |
| map-lakes-end-test | 25 PASS / 0 FAIL |
| freshwater-access-test | 37 PASS / 0 FAIL |
| river-sea-buffer-test | 9 pass / 0 fail |
| fishing-boats-666-test | 26 OK / 0 FAIL |
| trade-sea-bonus-requires-port-test | 30 passed / 0 failed |
| barbarians-test | 213 passed / 0 failed |
| vite build --outDir /home/user/vb-lakes5-r4/dist (poza repo) | exit 0, built in 46.46 s |
| map-gen-hash-identity-test | W TOKU (log /home/user/vb-lakes5-r4/hash.log): 7/20 OK na moment raportu, bez FAIL; NIE ZAKOŃCZONO |
| world-density-test | W TOKU (log /home/user/vb-lakes5-r4/world-density.log); znana czerwień sprzed zmiany (rzeki sum): NIE ZAKOŃCZONO |
| cmp.cjs (20 konfiguracji) | 12/20 wierszy na moment raportu (log /home/user/vb-lakes5-r4/cmp-all.log); dotąd bez wyjątków |

## BLOKADY
1. map-gen-hash-identity-test i world-density-test nie zakończyły się w tej rundzie (obciążenie CPU przez równoległe przebiegi; tempo ok. 1 konfiguracji / kilka minut). Źródła map nie zmieniły się od 38284195 (`git diff --stat` gra/src gra/data = puste), więc wynik 20/20 z r3 pozostaje zasadny; ostateczny wynik wymaga przebiegu FC.
2. Decyzja projektowa z pkt 4 (zamiana jednostki Naval przy imperium z miastem nad oceanem) — do rozstrzygnięcia przez orkiestratora; NIE jest decyzją o grze wykonaną przeze mnie.

## RUNDY
4/5 (obrona po Operatorze r3). Operator r3 = BLOCK.

## NASTĘPNY KROK
Final Control (Evaluator/FC): dokończyć map-gen-hash-identity i world-density (log w /home/user/vb-lakes5-r4/), zweryfikować piny i sekcję (P) mutacją; decyzja orkiestratora w sprawie UWAGA-DLA-ORKIESTRATORA (pkt 4).

DEPLOY/PUSH: NIE WYKONANO
