STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-BUILD-PORZADKI-B-20261220
GOAL: `npm run check` rc=0 bez ukrywania różnic względem pinu web; rysowanie mapy SVG pokryte testem jednostkowym.
ZMIANY/COMMIT: ddf2f7a37 na gałęzi claude-wip/build-porzadki-b (worktree /tmp/claude-0/s/652261097068/op-pb-wt, baza 2f55fabe5). Pliki:
 - src-tauri/frontend-v2/tools/repin-ui3-manifest.json (tylko wpis portDomUI3B src/ui/newGameFlow.ts: sha256/bytes, onlyPort 281 pozycji, dopisek w note)
 - src-tauri/frontend-v2/src/main.ts (blok rysowania SVG → wywołanie renderVisibleMapSvg)
 - src-tauri/frontend-v2/src/rendering/visibleMapSvg.ts (nowy)
 - src-tauri/frontend-v2/src/rendering/visibleMapSvg.test.mjs (nowy, 5 testów jsdom)
TESTY przed → po:
 - npm run check: verify-repin-ui3 niezgodnych=2 (rc=1) → niezgodnych=0, cały `npm run check` rc=0. Pozostałe weryfikatory (no-logic-imports 0 trafień, verify-pin-copies 0, verify-repin-ui2 0) bez zmian.
 - tsc --noEmit: 0 → 0
 - node --test controller/* main.session-render rendering/*: 37/37 → 42/42 (+5)
 - vite build rc=0 → rc=0
 - harness:newgame (pin civ1-a/pin): 1194/1194 różnic, jsdomErrors=0, consoleErrors=0 → identycznie 1194/1194 (bez wzrostu)
 - Chromium mapa (kopia run.mjs z DIST/ipc na op-pb-wt; wyniki mapa-*.json w scratchpad/porzadki-b): ok polygons=40, aria "Mapa 8 × 5, sessionGeneration 1"; stale polygons=0, svgRect=null (brak mapy); rivers polygons=40, polylines=1.
 - Mutacje testu: usunięcie pętli rzek → 1 fail; zmiana aria-label → 1 fail (testy realnie łapią regresję).
BLOKADY: brak. Nie dotknięto: gra/, rust-port/, src-tauri/src, Cargo.*, verify-*.mjs, check-no-logic-imports, innych manifestów, plików części A. Nie uruchamiano natywnego Tauri. Bez push/merge/PR; worktree nie usunięty.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (Sonnet) — sprawdzić zwłaszcza §1 niżej (czy onlyPort jest uczciwym opisem, nie wytrychem).
DEPLOY/PUSH: NIE WYKONANO

## Jak działa weryfikator (verify-repin-ui3-copies.mjs, sekcja portDomUI3B, klasa PD)
Dla pliku portu (nie kopii) sprawdza: SHA/rozmiar pliku = manifest; DISJ (ścieżka nie w innych manifestach); WEB (sha źródła weba 9b019a7d8 = webSha256); DELTA: multizbiór linii (zmiana portu portBase→plik) musi być RÓWNY multizbiorowi zmiany weba web86→9b019a7d8, po odjęciu jawnych wyjątków `onlyWeb` (zmiany weba nieprzeniesione) i `onlyPort` (adaptacje portu; każdy wpis [„+”/„−”, linia] musi realnie wystąpić w zmianie portu, inaczej „martwy wpis” = błąd). Bez --no-git brak obiektów git też jest błędem.

## Przyczyna dryfu
Manifest był zielony na 9b4c95329 (sha 28f8d2f5 = 9b4c95329:newGameFlow.ts, sprawdzone). Od tego czasu plik zmieniły 4 commity: ebaae9e22 (CIV3-08: ścieżka Start Rust — async prepare/retry/„Wróć”, hot-seat niedostępny w kontrakcie Rust, dane z newGameQueries, ensureSelCivForEpoch), 2283ffb63 + cf78a3805 + 016604d49 (CIV1-A/B: `el()` z poprawnymi argumentami i typami przycisków, textContent/escHtml dla danych Rust). Żaden nie zmieniał weba — to wyłącznie adaptacje portu. Weryfikator zgłaszał 2 błędy (SHA i DELTA; w DELTA „tylko web” puste, „tylko port” 258 linii wg multizbioru).

## Dlaczego zmiana manifestu jest zgodna z regułami (bez rozluźniania)
 - Użyto wyłącznie istniejącego mechanizmu `onlyPort` (przeznaczonego na „adaptację portu”) + aktualizacji sha/bytes. Weryfikator i jego logika NIE zmienione (git diff: tylko manifest).
 - Wpisy wygenerowane deterministycznie (scratchpad/porzadki-b/gen.mjs) jako residuum: dla każdej linii (zmiana portu − zmiana weba) z odjętym onlyWeb → dokładnie tyle wpisów, ile jednostek różnicy, ze znakiem. Skrypt raportuje „web-only-unmatched = 0”: żadna zmiana weba 86d510c66→9b019a7d8 nie została przemilczana ani zamaskowana; zmiana weba nadal musi być w całości obecna w porcie (DELTA to egzekwuje, wpisy onlyPort dotyczą wyłącznie nadwyżki portu).
 - Każdy wpis sprawdzany jest jako „musi wystąpić” — wpisy nie są dowolną białą listą; dalszy dryf (inna linia) nadal da FAIL. Dryf wewnątrz samych wpisów nie jest wykrywalny na poziomie semantyki (weryfikator operuje na liniach) — to ograniczenie istniejącego mechanizmu, nie moja zmiana.
 - Nie było potrzeby DECISION_REQUIRED: żadna z różnic nie jest odstępstwem od zachowania weba wymagającym decyzji produktowej (to ścieżka Start Rust i poprawki typów/escapowania, już zaakceptowane przez FC CIV3/CIV1). Uwaga dla Evaluatora: część linii „−” w onlyPort to przesunięcia wcięć (opakowanie w async/try) — nie utrata funkcji; faktyczne odpięcia (np. ekran generowania świata, onStart(cfg)) wynikają z CIV3-08 i były już w FC.
 - Wada formalna: onlyPort ma 281 pozycji (manifest +1129 linii JSON). Alternatywa (zmiana portBase na 9b4c95329) NIE jest legalna — DELTA wtedy porównywałaby tylko ostatnie 4 commity z całą zmianą weba i padłaby.

## Część 2 (mapa SVG)
`renderVisibleMapSvg(doc: Document, projection: VisibleMapProjection, meta:{width,height,sessionGeneration}): SVGSVGElement` w src/rendering/visibleMapSvg.ts — identyczne atrybuty/style/kolejność węzłów jak wcześniej w main.ts (polygony, potem polyline rzek; createElementNS, brak innerHTML). Zmieniono sygnaturę względem sugestii dispatchu (meta zamiast gołej projekcji), bo aria-label wymaga width/height/sessionGeneration. Bramka sessionGeneration (shouldPresentRenderResult) i try/catch projectVisibleMap pozostały w main.ts bez zmian. Test: polygony = width×height, polyline tylko dla rzek ≥2 hex, geometria/fill/data-terrain zgodne z projekcją, aria-label z sessionGeneration (41/42), brak węzłów tekstowych i wstrzyknięcia znaczników z DTO, plus kontrola, że main.ts nie ma createElementNS/innerHTML.
