STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT: baza 1ddea3ca6. Allowlista: src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts (dwie sceny cityPanel listy budowy i jedna scena kreatora nowej gry; atrapy zależności), i18n-panels-catalog.ts (katalog MOCK dla sekcji constants kreatora), i18n-panels.mjs (probe STALE_REFRESH_PROBES, wykrywanie duplikatów wyjątków), i18n-panels.exceptions.json (+16 wpisów stale, każdy z reason), mutate-i18n-panels.mjs (mutacja M7), tools/dom-harness/tsconfig.json (NOWY), src-tauri/frontend-v2/package.json (skrypt typecheck:harness). Brak zmian w src/, locales/, gra/, .github/, WERSJE.md. Commit: patrz pole commit w odpowiedzi.

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 2):
1. PRZYJMUJĘ — wykonano (a) i (b).
   (a) Główny widok panelu miasta: src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:260 (scena city-build-list, miasto gracza) i :272 (city-build-list-rival). Renderuje PRAWDZIWE renderBuildList z src/ui/cityPanel/k06b-kolejki.ts (import w entry). Zależności dep(…) wstrzykuje setK06bDeps (entry :77-98), atrapy tylko dla zależności spoza renderBuildList. Wynik harnessu: teksty „Dostępne do budowy”, „Podgląd badań”, „(brak budynków — zbadaj technologie)”, „Miasto rywala — budowa niedostępna (podgląd).” — PL po EN zmienione (EN changed 4/4 i 4/4), zero „untranslated”, zero znaczników braku klucza.
   (b) Ekran nowej gry: entry :108 (newGameConfig), :284-293 (scena new-game-flow): showNewGameFlow z src/ui/newGameFlow.ts; katalog zapytań installNewGameQueries(createMockNewGameQueries()) z src/controller/newGameQueries.ts:221 (istniejąca atrapa). Moduł newGameFlow.ts:58-62 czyta staticCatalog().constants NA POZIOMIE MODUŁU; bez zainstalowanego katalogu import kończył się błędem „Cannot read properties of undefined (reading 'newGameDefaultPlayerCivId')” (exit 2). Dlatego i18n-panels-catalog.ts:16 instaluje { ...MOCK_STATIC_CATALOG, uiParams }; uiParams pozostaje prawdziwe (ui-params.json). Wynik: new-game-flow 17 tekstów, 9 zmienionych w EN, zero untranslated.
   Pokrycie (objęte): ekran startowy (przełącznik języka, „Załóż miasto”), sesja: ustawienia, panel ogólny (rywale), HUD: pasek dolny (createBottomBarHud), lista miast (createCityListHud), panel miasta: stopka wyjścia (k08b-rail), nagłówek sekcji (k08b-title), lista budowy — gałąź miasta gracza bez pozycji i gałąź miasta rywala (k06b-kolejki renderBuildList), kreator nowej gry (newGameFlow showNewGameFlow).
   Pokrycie (NIEOBJĘTE, jawnie): ekran startowy zbudowany w src/main.ts:151-159 (start-title, start-catalog-read, przycisk start-new-game) — nie jest modułem, zostaje poza zakresem zgodnie z zarzutem; lista budowy z pozycjami (appendBuildableItemRow, appendCatalogBuildingRow, podgląd epoki — gałąź items/ups > 0 w k06b-kolejki.ts); renderProd (k07b-p1.ts:400); k08c-podzial; k08e-magazyn; górny pasek HUD; przełącznik widoku mapy (mapViewToggle); panel zapisu (saveLoadPanel). Wszystkie powyższe: ta sama klasa błędu, pokrycie wymaga kolejnej rundy.
   Uwaga: harness działa w jsdom, nie w przeglądarce ani w natywnym Tauri; dane kreatora to atrapa (MOCK), teksty są prawdziwe z Fluent.

2. PRZYJMUJĘ — wpięto statyczny probe, zob. i18n-panels.mjs:211-224: STALE_REFRESH_PROBES mapuje scenę na wzorzec wywołania modułu, sprawdzany względem funkcji REFRESH_TRANSLATED (refreshTranslatedViews w src/main.ts). Gdy wzorzec występuje w funkcji, a scena ma nadal wyjątki stale → FAIL (i18n-panels.mjs:222-223). Dowód: mutacja M7 (mutate-i18n-panels.mjs:81-86) wstawia renderBuildList do refreshTranslatedViews → harness CZERWONY: „city-build-list: main.ts odświeża moduł w refreshTranslatedViews, a wyjątki „stale” nadal istnieją — usuń wyjątki i ustaw appWiring (K3)”. Probe jest dziś dormant (żaden wzorzec nie występuje w main.ts, wszystkie 43 wyjątki „użyte”). Ograniczenie jawnie: probe sprawdza tylko main.ts; wpięcie w innym pliku (np. hud.ts) nie jest widziane — kandydat do poz. 12/13. Przy okazji: wykryto zdublowany wpis wyjątku (new-game-flow „← Menu główne”, licznik użytych 43 z 44); usunięto duplikat i dodano twardy FAIL dla duplikatów (i18n-panels.mjs:200-203, „zdublowany w pliku wyjątków”).

3. PRZYJMUJĘ — dodano src-tauri/frontend-v2/tools/dom-harness/tsconfig.json (nowy: extends ../../tsconfig.json; include: i18n-panels-entry.ts, i18n-panels-catalog.ts, ../../src/vite-env.d.ts) oraz skrypt src-tauri/frontend-v2/package.json:66 "typecheck:harness": "tsc -p tools/dom-harness/tsconfig.json". Pierwsza próba bez vite-env.d.ts dała 5 błędów (?raw, ?url, import.meta.glob w src/ui/icons/brandAssets.ts, src/ui/icons/scienceOwlIcon.ts, src/ui/newGameFlow.ts) — typy Vite są potrzebne do sprawdzenia tych plików; po dodaniu: exit 0, 0 błędów. Uwaga do decyzji FC: dispatch dopuszczał w package.json tylko skrypty harness:i18n; typecheck:harness wchodzi na podstawie wprost wskazanej poprawki zarzutu 3.

TESTY (przed → po; przed = wartości z raportu Evaluatora r2):
- npm run typecheck: 0 → EXIT 0.
- npm run typecheck:harness: (brak skryptu) → EXIT 0, 0 błędów.
- npm run check: EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3-copies, check-no-logic-imports bez zmian).
- npm run test:i18n: 7/7 → 7/7 pass.
- node --test $(find src tools -name '*.test.mjs'): 209 pass → 209 pass, 0 fail (nie dodano plików *.test.mjs).
- npm run harness:i18n: 8 scen → 11 scen; wyjątki stale 27 → 43; WYNIK: PASS, EXIT 0; wall 509 ms / CPU 614 ms → wall 1473 ms / CPU 1509 ms (budżet 60 000 ms; pojedynczy przebieg, bez kontroli obciążenia maszyny).
  Linia detektora PL bez zmian: niepuste 5262, wykryte 4839, niewykryte 82 (definicja detectorCoverage()).
- npm run harness:i18n:mutate: M1–M6 CZERWONE (bez zmian), M7 CZERWONY (nowa) — 7/7 mutacji wykrytych, EXIT 0.
- git diff --check: EXIT 0.

Uwaga K3 (lista nie może rosnąć po cichu): lista wyjątków stale wzrosła z 27 do 43 (+16): city-build-list 4 wpisy, city-build-list-rival 4, new-game-flow 8. Każdy ma reason ≥ 20 znaków z mechanizmem (brak subskrypcji do onLanguageChange; main.ts wywołuje kreator przy każdym kliknięciu „Nowa gra”; kreator bez przełącznika języka, nie sprawdzone w przeglądarce). Dopisanie jest widoczne w diffie: +80 linii, 0 usuniętych. To jest świadome rozszerzenie zakresu, nie ukryte; ocena, czy taki koszt pokrycia jest akceptowalny, należy do FC/właściciela.

BLOKADY: brak blokad technicznych. Pozostała decyzja (poza tym tematem): wiring odświeżania HUD, listy miast, panelu miasta i kreatora w aplikacji — kandydaci do poz. 12/13, zgodnie z wpisami „reason” w i18n-panels.exceptions.json.
RUNDY: 2/5 (obrona po ocenie Evaluatora r2).
NASTĘPNY KROK: ponowna ocena Evaluatora r3 tym samym ID (zarzuty 1-3 odpowiedziane z dowodem).
DEPLOY/PUSH: NIE WYKONANO.
