# R-CLAUDE-I18N-TEKSTY-UI-A-20261222 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-A-20261222
GOAL: część A wyciągania tekstów UI frontend-v2 do Fluent (PL dosłownie z weba, pin 07d2fbd72; szkic EN) + uwagi FC z WYBOR-JEZYKA.

## ZMIANY/COMMIT

Commit `00dddbc8efb8842a937193e94e5e67cc7ededad9` na `claude-wip/i18n-ui-a` (baza d7d82c584), 31 plików. Bez zmian w gra/ i w Rust.
Część zmian i pomiarów PRZED powstała w przerwanej wcześniejszej próbie (były niezacommitowane); w tej sesji zweryfikowałem je, domknąłem i zacommitowałem.

- locales/{pl,en}/newgame.ftl (po 186 kluczy), locales/{pl,en}/session.ftl (po 101), locales/en/data.ftl (103; napisy danych uiParams, bez pl/data.ftl).
- src: main.ts, ui/newGameFlow.ts, hexInfoPanel.ts, foundFirstCityPanel.ts, rivalsPanel.ts, saveLoadPanel.ts, languageSwitch.ts, nowy ui/dataText.ts, i18n/{core,index}.ts (`tryT`), i18n/testTranslator.mjs.
- Uwagi FC: src/main.language.test.mjs (jsdom + atrapa Tauri), frontend-v2.yml uruchamia languageSetting + main.language + i18n-data-coverage, sekcja „Ustawienia” zachowuje stan otwarcia po przebudowie widoku.
- tools: harnessy kreatora ustawiają PL; wzorce mutacji pod t() (mutate-repin-ui2f; mutate-newgame N32/N33); build.mjs nodePaths; repin-ui3-manifest.json (wpis newGameFlow).

## TESTY (przed = d7d82c584, po = commit)

| Bramka | przed | po |
|---|---|---|
| typecheck | rc 0 | rc 0 |
| test:i18n | 6/6 | 7/7 |
| node --test (src + tools) | 150/150 | 154/154 |
| npm run check | rc 0 | rc 0 (niezgodnych=0) |
| vite build | OK, index 219,11 kB, newGameFlow 84,49 kB | OK, index 261,34 kB, newGameFlow 82,80 kB |
| git diff --check | — | rc 0 |
| harness:newgame | 99 różnic, 124 oczekiwane, 0 nieoczekiwanych | identyczny wynik |
| harness:repin-ui3b | 37 różnic (rc 1, stan zastany) | identyczna linia końcowa |
| run-newgame.mjs (stary pin edb8fb56) | 1194/1194 różnic, rc 1 | to samo |
| run-newgame-rust-path | NIE_ZMIERZONO | 23 przypadki, 0 niespełnionych |
| harness:mapa-duza | NIE_ZMIERZONO | wszystkie asercje OK |
| mutacje harness:newgame | NIE_ZMIERZONO | 34/34 wykryte (M01–M05 i M06–M34 w dwóch biegach) |

Dodatkowo (po):
- 287 komunikatów PL z newgame.ftl i session.ftl: każdy fragment występuje w pinie 07d2fbd72 albo (teksty portowe) w kodzie bazy; 0 nieznalezionych (scratchpad/uia/verify-pl-r1.mjs).
- Czułość main.language.test: 3 celowe zepsucia main.ts (stan Ustawień, przerysowanie startu, przerysowanie sesji) — każde daje FAIL; plik przywrócony.
- Obejście kreatora w EN (37 scenariuszy, Chromium, tymczasowy skrypt usunięty): 0 pageerror; pozostałe polskie napisy pochodzą z danych katalogu/silnika (nazwy cywilizacji, styl/religia, parametry i ich statusy, podgląd startu, opisy liczby cywilizacji). 8 scenariuszy z operacjami po polskiej etykiecie nie wykonało tych operacji w EN. Wynik: scratchpad/uia/en-walk-r1.txt.
- Workflow GitHub: NIE_ZMIERZONO (bez pusha); te same trzy pliki testów lokalnie 13/13.

## Uwagi dla Evaluatora

1. repin-ui3-manifest.json: wpis newGameFlow.ts przeliczony (sha/bytes + wyjątki liniowe onlyPort/onlyWeb, diff ok. 1,8 tys. linii). Bramka delty dla tego pliku akceptuje teraz te linie (patrz I18N-MANIFEST-2).
2. Komunikaty błędów z kontrolerów pokazywane w widoku sesji przez `{ $message }` (controller/foundFirstCity.ts, saveLoad.ts, fieldPower.ts) są nadal po polsku — do B (wymagają kodów błędów). To ścieżki błędów kontraktu.
3. newGameFlow.ts: pozostałe polskie literały to wartości wewnętrzne (klucze danych, prefs, parametry dla Rust) oraz nieużywana stała GEN_STATUS.
4. mutate-newgame N19–N22: wzorce nie pasują już na bazie (stan zastany), nie ruszane. Mutacje mutate-newgame i N1–N4/G5 z mutate-repin-ui3b sprawdzone tylko statycznie (wzorzec występuje dokładnie raz), bo ich harnessy i tak mają różnice bazowe.
5. en.ftl to szkic bez słownika pojęć (I18N-SLOWNIK).

## Zakres B (pliki z polskimi literałami, poza A)

Liczby to literały z polskimi znakami (komentarze pominięte); zawierają też wartości wewnętrzne, więc są górnym oszacowaniem. Pliki A widoczne na liście (newGameFlow, kontrolery) — patrz uwagi 2 i 3.
Poza frontem (osobny temat I18N-TEKSTY-SILNIK): nazwy i opisy z danych silnika widoczne w kreatorze.

```
files=154 literals=2617
312	ui/empireDetailPanel.ts
96	ui/hud.ts
94	ui/diplomacyTradeBasket.ts
87	ui/cityPanel/k03-cards.ts
74	ui/diplomacyAudience.ts
66	ui/cityPanel/k08e-karty-b.ts
60	ui/cityPanel/k08e-magazyn.ts
56	ui/cityPanel/k07a-fundament.ts
55	ui/cityPanel/k08d-wealth.ts
54	ui/cityPanel/k04d-gospodarka.ts
52	ui/cityPanel/k04c-zamoznosc.ts
50	ui/diplomacyAcceptanceBalance.ts
48	ui/buildModeHud.ts
48	ui/cityPanel/k06b-garnizon.ts
48	ui/cityPanel/k08e-karty-a.ts
47	ui/cityPanel/k07b-p1.ts
46	ui/cityPanel/k04c-kultura.ts
45	ui/techDiscoveryNotice.ts
44	ui/cityPanel/k04c-porzadek.ts
43	ui/cityPanel/k08d-handel.ts
40	ui/cityPanel/k05b-podzial.ts
40	ui/cityPanel/k08c-praca.ts
37	ui/techTreeView.ts
37	ui/cityPanel/k04d-zycie.ts
36	ui/cityPanel/k07b-p2.ts
33	ui/hexContextTooltip.ts
29	ui/cityPanel/k04c-wyzywienie.ts
29	ui/cityPanel/k05b-jednostki.ts
27	ui/entityCards/unitAdapter.ts
25	ui/cityPanel/k08d-religia.ts
23	ui/cityPanel/k04d-kultura.ts
23	ui/entityCards/technologyAdapter.ts
22	ui/diplomacyNegotiationModal.ts
21	ui/preBattle.ts
21	ui/sciencePicker.ts
21	ui/cityPanel/k06b-jednostki.ts
20	ui/unitInfoCard.ts
20	ui/victoryScreen.ts
20	ui/cityPanel/k01a-fundament.ts
20	ui/cityPanel/k05b-karty.ts
19	ui/diplomacyDealDisplay.ts
19	ui/scienceHubHud.ts
19	ui/siegeMapPanel.ts
17	ui/gamePauseMenu.ts
17	ui/mainMenu.ts
17	ui/cityPanel/k06b-kolejki.ts
15	ui/sceneTimingReport.ts
15	ui/entityCards/buildingAdapter.ts
14	ui/unitCardStatus.ts
13	ui/saveLoadDialog.ts
13	ui/techIcons.ts
12	ui/armyListHud.ts
12	ui/armyStackHud.ts
12	ui/bottomBarHud.ts
12	ui/newGameFlow.ts
12	ui/perfReport.ts
12	ui/cityPanel/k08d-wealth-pasek.ts
11	ui/unitRecruitCard.ts
11	ui/wikiHubHud.ts
11	ui/cityPanel/k04b-surowce.ts
11	ui/entityCards/improvementAdapter.ts
10	controller/fieldPower.ts
10	ui/interHumanDiplomacyHud.ts
10	ui/orderPanel.ts
10	ui/cityPanel/k05a-fundament.ts
10	ui/cityPanel/k05b-host.ts
10	ui/cityPanel/k08b-rail.ts
10	ui/entityCards/wonderAdapter.ts
9	ui/armySplitPanel.ts
9	ui/postBattleSummary.ts
8	controller/mockCatalog.ts
8	ui/armyMergePanel.ts
8	ui/empireOverlayHud.ts
8	ui/sidePanelHud.ts
7	ui/empireRecruitPanel.ts
7	ui/cityPanel/k02-units.ts
7	ui/cityPanel/k08b-purchase.ts
6	ui/armyStackPrompt.ts
6	ui/diploListHud.ts
6	ui/diplomacyPanel.ts
6	ui/cityPanel/k01b-dto.ts
6	ui/cityPanel/k01b-r.ts
6	ui/cityPanel/k05b-chipy.ts
6	ui/cityPanel/k08a-fundament.ts
6	ui/cityPanel/k08c-podzial.ts
5	ui/cityListHud.ts
5	ui/mapLoadingOverlay.ts
5	ui/unitInfographic.ts
5	ui/unitReplacePicker.ts
5	ui/cityPanel/k01b-f.ts
5	ui/cityPanel/k09a-rerender.ts
5	ui/entityCards/renderer.ts
4	controller/bridgeTypes.ts
4	controller/foundFirstCity.ts
4	controller/saveLoad.ts
4	ui/armyMergePickPanel.ts
4	ui/cityAttackChoice.ts
4	ui/cityCaptureNotice.ts
4	ui/cityForeignPick.ts
4	ui/empireDetailTypes.ts
4	ui/scienceHubSnapshotLogic.ts
4	ui/icons/brandAssets.ts
3	ui/empireBalance.ts
3	ui/empireMiastaTable.ts
3	ui/hotSeatHandoff.ts
3	ui/improvementBuildConfirm.ts
3	ui/triumphCityStateNotice.ts
3	ui/unitForeignPick.ts
3	ui/cityPanel/k04b-queue.ts
3	ui/cityPanel/k06a-fundament.ts
3	ui/cityPanel/k08e-topbar.ts
2	controller/cityIdAdapter.ts
2	controller/cityPanelGuards.ts
2	controller/cityPanelWiring.ts
2	controller/mock.ts
2	ui/armyStackLabel.ts
2	ui/buildStampToggle.ts
2	ui/diplomacyPendingHud.ts
2	ui/mapToolbarHud.ts
2	ui/minimapHud.ts
2	ui/powerOverlayHud.ts
2	ui/turnTransitionOverlay.ts
2	ui/wonderCompletedNotice.ts
2	ui/cityPanel/k-ui3e-web.ts
2	ui/cityPanel/k01b-t.ts
2	ui/cityPanel/k05b-widgety.ts
2	ui/cityPanel/k06b-deps.ts
2	ui/cityPanel/k08b-owned.ts
2	ui/cityPanel/k08b-title.ts
2	ui/cityPanel/k08d-slider.ts
2	ui/cityPanel/k09a-tabs.ts
1	controller/cityPanelK06bDelegates.ts
1	controller/diagnostics.ts
1	controller/diplomacyQueries.ts
1	controller/empireQueries.ts
1	controller/k08cWiring.ts
1	controller/newGameQueries.ts
1	controller/staticCatalog.ts
1	ui/battleHudTheme.ts
1	ui/cityUnitPick.ts
1	ui/civElimNotice.ts
1	ui/diploUiSkin.ts
1	ui/diplomacyProposalBanner.ts
1	ui/formatCompactNumber.ts
1	ui/formatPl.ts
1	ui/hexTileYieldIcons.ts
1	ui/resourceColors.ts
1	ui/sideListHud.css.ts
1	ui/sidePanelEventTabs.ts
1	ui/unitPanelHud.ts
1	ui/cityPanel/k01b-reguly.ts
1	ui/cityPanel/k04b-stock.ts
1	ui/cityPanel/k07b-deps.ts
1	ui/cityPanel/k09a-deps.ts
```

## BLOKADY
brak

## RUNDY
1/5

## NASTĘPNY KROK
Evaluator.

## DEPLOY/PUSH: NIE WYKONANO
