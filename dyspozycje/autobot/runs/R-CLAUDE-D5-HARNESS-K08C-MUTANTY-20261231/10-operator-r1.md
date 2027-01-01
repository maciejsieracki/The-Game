STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231
GOAL: Poz. 189: 19 przeżytych mutantów k08b-owned / k08b-purchase (lista w src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-przezycia.json) zabić nowymi wektorami harnessu albo udowodnić równoważność (K1); mutate-k08c-literals --batch owned bez nieuzasadnionych przeżyć i run-k08c-owned-purchase-pin EXIT 0, praca bez regresu (K2); tools/*.test.mjs, npm run check i check-dom-harness-ci zielone (K3).
ZMIANY/COMMIT: gałąź claude-wip/d5-mut, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mut, commit: patrz pole commit w wyniku operatora (SHA z `git log -1`). Allowlista: src-tauri/frontend-v2/tools/** + katalog runu. Pliki:
  - M src-tauri/frontend-v2/tools/dom-harness/run-k08c-owned-purchase-pin.mjs (rozszerzenie harnessu: scenariusze built>0, rival, data=null, W4 z jednostką i kolejką, obserwacja kart szczegółów przez docki/podgląd, prawdziwe SVG ikon marki, atrapy K06B wiersza budynku głośne przy wywołaniu)
  - M src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs (TAGI += 'details', 'summary' — patrz BLOKADY 1)
  - M src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-przezycia.json (owned: zostaje tylko k08b-owned.ts:39 z dowodem równoważności; usunięte wpisy zabitych mutantów)
  - A src-tauri/frontend-v2/tools/dom-harness/prove-k08c-owned-39-rownowaznosc.mjs (dowód równoważności: esbuild transform oryginału i mutanta, EXIT 0 = JS identyczne)
  - A dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/10-operator-r1.md (ten raport)
  Port (k08b-owned.ts, k08b-purchase.ts, k08c-praca.ts) NIE zmieniony. gra/ NIE zmieniony.
TESTY:
  PRZED (baza 220c2ad3ce / 2f95a76824, pin 9b019a7d8):
    - run-k08c-owned-purchase-pin: EXIT 0, 29/29 zgodnych
    - mutate-k08c-literals --batch owned: 39 mutantów, zabite 20, przeżyte 19 (wszystkie z nazwanym powodem), nieZmierzone 0; real 40.8 s, user 28.8 s
    - mutate-k08c-literals --batch praca: 56 mutantów, zabite 55, przeżyte 1 (uzasadniony, k08c-praca.ts:46), nieZmierzone 0
  PO:
    - run-k08c-owned-purchase-pin: EXIT 0, 61/61 zgodnych (pin-exec vs port, outerHTML, klasy montażu, karty szczegółów)
    - mutate-k08c-literals --batch owned: 39 mutantów, zabite 38, przeżyte 1 (k08b-owned.ts:39, równoważny — dowód niżej), nieZmierzone 0; EXIT 0; real 171.6 s, user 34.4 s (real zawyżony obciążeniem 4 rdzeni przez inne tematy; porównywać user: +19 %)
    - mutate-k08c-literals --batch praca: 56 / 55 / 1 (bez zmian, EXIT 0)
    - run-k08c-praca-pin: EXIT 0, 26/26 zgodnych
    - verify-k08c-copies --pin-dir <pin>: OK (praca)
    - prove-k08c-owned-39-rownowaznosc: EXIT 0, JS identyczne (4073 B)
    - czas harnessu pin: PRZED real 1.1 s / user 0.7 s; PO real 4.0 s / user 0.8 s
    - npm run check: EXIT 0
    - node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: 328 testów, 323 pass, 0 fail, EXIT 0
    - node tools/check-dom-harness-ci.mjs: ok (56 plików osiągalnych z CI)
  Pin: PIN_DIR = web 9b019a7d8 (gra/src/ui/cityPanel.ts z `git show 9b019a7d8:...`, poza repo). Uwaga: dispatch w GOAL/pinie wskazuje 07d2fbd72, ale markery w portach (`// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9504-9575` itd.) i zakresy harnessu wskazują 9b019a7d8; kotwice pinu (9504, 9661, 9195, 9518, 9202, 9281, 9257) zgadzają się tylko z 9b019a7d8 (potwierdzone PASS 61/61).

ZABICIE 19 PIERWOTNYCH PRZEŻYĆ (k08b-owned / k08b-purchase):
  - owned:39 — RÓWNOWAŻNY (dowód): mutant dotyczy literału 'left' w adnotacji typu `detailSide: 'left' | 'right'`; esbuild usuwa typy, wyjście JS identyczne (prove-...-rownowaznosc.mjs). Runtime'owa zamiana gałęzi ('right'/'left') jest osobno obserwowalna: zabija ją hover.ownedRow.right (sprawdzone: FAIL 60/61).
  - owned:52 (ikona res-treasury w sumie utrzymania, compact) — ZABITY: prawdziwe SVG ikon marki w globie harnessu + scenariusz owned.builtCompact.
  - owned:64 (bld-owned-summary) — ZABITY: owned.built (non-compact).
  - owned:69, :71 (list-scroll fill/visible) — ZABITE: owned.builtFill, owned.builtVisible.
  - owned:78 (' bld-group-empty' w klasie grupy pustej) — ZABITY: owned.built (non-compact, grupa pusta). Tag 'details' — patrz BLOKADY 1.
  - owned:80 (bld-group-h) — ZABITY: owned.built. Tag 'summary' — patrz BLOKADY 1.
  - owned:85 (muted, pusta grupa) — ZABITY: owned.built.
  - owned:94, :95 (gałąź else, data=null) — ZABITE: owned.noData (ikona cp-buildings widoczna dzięki prawdziwym SVG).
  - purchase:40, :41 (karta „Rekrutacja" bez danych) — ZABITE: hover.purchaseInfo.noData (dock/podgląd, pin vs port).
  - purchase:51 (brak danych gry) — ZABITY: purchase.noData.
  - purchase:53 (miasto rywala) — ZABITY: purchase.rival (isMeCity=false).
  - purchase:67, :73, :79 (ikony res-treasury, cp-recruit, tb-army) — ZABITE: prawdziwe SVG ikon marki (luka atrapy glob usunięta).
  - purchase:76 (cls green przy units>0) — ZABITY: purchase.w4Units.
  - purchase:82 (cls blue przy rqLen>0) — ZABITY: purchase.w4Units (kolejka rekrutacji przez getProd).
Wynik końcowy owned: 38 ZABITE, 1 PRZEZYLA (równoważny, powód nazwany), 0 NIE_ZMIERZONE.

ZMIANY W HARNESSIE (wszystkie w tools/, identyczne dla pinu i portu; porównanie pin vs port pozostaje właściwe):
  - services wiringu K08C (installK08cWiring, drugi argument): groupBuiltBuildingIds = [{grupa:'Gospodarka', ids:[pierwszy]}, {grupa:'Wojsko', ids:[]}], sumOwnedBuildingsUpkeep = 3 × liczba budynków. Oczekiwana lista wiring.stubbed: 5 → 3 atrap (appendRecruitMilitaryResourceStrip, purchasableUnits, sortByUnitPowerDescending).
  - port reguł K01B (ustawRegulyKontrolera): stała testowa buildingResourceUpkeep = {drewno: 2}; brak innych metod = jawny błąd.
  - atrapy K06B: pozostałe nazwy z K06B_FN_NAMES dostają atrapę rzucającą „brak atrapy K06B <nazwa>”; neutralne: appendBuildingInlineIcon (no-op), filterRuntimeActiveBuiltIds (tożsamość), loadSpichlerzDrainParams ({}), resolveOwnedBuildingInactiveStatus (nieaktywny), buildingOwnedLevel (1), buildingUpkeepDisplay, formatBuildingUpkeepRowHtml, buildingOwnedBonusCompactHtml, buildingConverterProductionDisplay (null), buildBuildingDetailCard (stub z id); realne: attachHoverDetail, attachInteractiveDetail, showHoverDetailNow.
  - glob ikon marki (brandAssets.ts): zamiast pustego słownika — prawdziwe pliki SVG z src/ui/icons/brand (jak Vite).
  - getProd z NEUTRAL_RULES czyta globalThis.__K08C_PROD (domyślnie puste).
  - Obserwacja kart: docki lewy/prawy (setHoverDetailDocks) + pływający podgląd; pusty wynik = błąd, nie zgodność.

BLOKADY / NOTATKI DLA EVALUATORA:
  1. ZMIANA ZAKRESU NARZĘDZIA (do potwierdzenia): mutate-k08c-literals traktował 'details' i 'summary' jako literały do mutacji (brak na liście TAGI). Mutant nazwy znacznika rzuca w el() → harness EXIT 2 → NIE_ZMIERZONO (to samo zjawisko co R4). Dopisałem oba znaczniki do TAGI (są nazwami znaczników HTML, zgodnie z regułą R4). Skutek: na liniach 78 i 80 mierzony jest pierwszy literał niebędący znacznikiem (' bld-group-empty' i 'bld-group-h'), oba zabite. Mutanty nazwy znacznika 'details'/'summary' NIE są już mierzone przez narzędzie (zgodnie z regułą R4). Obserwacja: mutant 'details~' powoduje wyjątek w el() (harness crash). Nie liczę go jako ZABITY. Evaluator ma zdecydować, czy ta zmiana zakresu jest akceptowalna.
  2. Heurystyka narzędzia: „pierwszy literał w linii” trafił w adnotację typu (owned:39). Nie poprawiałem (poza zakresem partii); rekomendacja: pomijać adnotacje typów w przyszłej wersji.
  3. Atrapy K06B, services i port K01B są testowe (stałe wartości). Harness weryfikuje równoważność DOM port vs pin przy tych samych atrapach, NIE poprawność reguł gry (utrzymanie, kolejki, inaktywność). To ograniczenie wskazuję jawnie.
  4. Rozbieżność pinu w dispatchu (07d2fbd72 vs 9b019a7d8) — patrz TESTY.

RUNDY: 1/10 (pierwsza runda tematu; bez poprawek po FAIL).
NASTĘPNY KROK: Evaluator (ten sam TEMAT, gałąź claude-wip/d5-mut) → Final Control. Operator nie integruje.
DEPLOY/PUSH: NIE WYKONANO
