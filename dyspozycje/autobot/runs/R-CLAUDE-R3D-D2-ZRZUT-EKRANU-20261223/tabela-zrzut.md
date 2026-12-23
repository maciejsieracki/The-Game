# Tabela dróg zrzutu ekranu w webie (D2-19)

Pin web: `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Ścieżki względem `gra/`. Odczyt wyłącznie `git show` / `git grep`.
Zakres domyślny („src”): `gra/src/**` i `gra/index.html`. Metoda jest statyczna: gry nie uruchamiano.

**Wynik: gracz nie ma w webie zrzutu mapy ani okna. Kryterium 2: „nie dotyczy”, bez kodu.**

## A. Funkcje dla gracza

| # | Droga | Wynik | Dowód |
|---|---|---|---|
| 1 | Skrót klawiszowy, mapa | nie ma | `src/main.ts:43908-44035`: Escape, Spacja, G (dev), F i M (mgła, bramka `FOG_DEV_SHORTCUTS`), B, Ctrl+S (zapis gry), Ctrl+L, N; `src/main.ts:32130-32155`: F9, F10, Ctrl+Shift+D; kamera `src/render/camera.ts:222-281`: WASD i strzałki |
| 2 | Skrót klawiszowy, bitwa | nie ma | rejestracja `src/battle/battleScene.ts:3502-3524`, obsługa `:10802-10945`, `:11716`, `:17405-17432`: +/-, WASD i strzałki, V, H, I, P, M, Ctrl+M (łączenie rannych), R, Escape, Spacja; `src/battle/manualBattle.ts:402-433`: WASD i strzałki |
| 3 | Skrót klawiszowy, panele UI | nie ma | wszystkie pozostałe nasłuchy keydown (lista w C): Enter, Spacja, Escape, strzałki, Home/End, 1/2/3, przecinek i kropka |
| 4 | Menu główne | nie ma | `src/ui/mainMenu.ts:424-481`: Rozpocznij, Kontynuuj, Kampania, Multiplayer, Ustawienia, Więcej, Wyjdź, Wczytaj, O grze, Test wydajności (opcjonalny) |
| 5 | Ustawienia menu | nie ma | `data/ui-params.json` sekcja `menu.ustawienia`: muzyka, efekty, język |
| 6 | Menu pauzy | nie ma | `src/ui/gamePauseMenu.ts:164-203`: dźwięk, automatyzacja budowy, autozapis, Wróć, Zapisz, Wczytaj, Nowa gra, Menu główne |
| 7 | Przyciski HUD i paska mapy | nie ma | `src/ui/hud.ts:551-553` (zoom), `:1507-1542` (moc, rekruci, Civpedia, pełny ekran, rekrutacja, menu), `:1614-1618`; `src/ui/mapToolbarHud.ts:137-148` (miasta, badania, dyplomacja, wojsko, budowa, dyplomacja między fotelami) |
| 8 | Ustawienia i przyciski bitwy | nie ma | `src/battle/battleScene.ts:3261-3345`: muzyka, efekty, paski, statystyki, pomoc, pomiń do wyniku |
| 9 | Ekran zwycięstwa | nie ma | `src/ui/victoryScreen.ts:317`: jedyny przycisk to nowa gra |
| 10 | Pobranie obrazu jako pliku | nie ma | jedyne pobranie w grze to tekst: `src/ui/perfReport.ts:168-184` (`text/plain`, raport czasów, patrz B2) |
| 11 | Zapis pliku na dysk | nie ma obrazu | `src/game/fsa-autosave.ts:128,396-397`: autozapis stanu gry `civ-autosave-N.json` |
| 12 | Schowek | nie ma obrazu | tylko tekst: `src/game/diag-log.ts:70-83`, `src/ui/perfTestPanel.ts:463-479`; brak `ClipboardItem` i `clipboard.write(` |
| 13 | Miniatura zapisu gry | nie ma | `src/game/save.ts:214-228` (`SaveSlotMeta`) i `src/ui/saveLoadDialog.ts:18-27` (`SaveSlotSummary`): tylko tekst i liczby; w obu plikach brak `canvas`/`<img>`/`png` |
| 14 | Udostępnianie | nie ma | brak `navigator.share`/`canShare`; pełna lista użyć `navigator.` w src: clipboard, userAgent, storage, keyboard (komentarz), hardwareConcurrency, deviceMemory |
| 15 | Druk, nagrywanie, osobne okno | nie ma | brak `window.print`, `captureStream`, `MediaRecorder`, `getDisplayMedia`; `window.open` tylko w komentarzu `src/ui/mainMenu.ts:444` |
| 16 | Prawy przycisk na płótnie 3D („Zapisz obraz jako” przeglądarki) | zablokowane | `preventDefault` na `contextmenu`: `src/main.ts:32218-32219` (mapa), `src/battle/battleScene.ts:3531` (bitwa) |
| 17 | Poradnik gracza | nie opisuje zrzutu | `src/data/wikiBundle.json`, rozdz. 101 „Skróty klawiaturowe”: Enter/N, H, C, minimapa, Escape, S/P/H/M, Ctrl+M; w całym pliku zero trafień: screenshot, zrzut ekran, print screen, PrtSc, F12, schowk, nagrywa; `udostępni` ma 2 trafienia, oba bez związku ze zrzutem: `poradnik[2]` („chyba że gra udostępni seed ręcznie w przyszłości”) i `poradnik[4]` („gdy UI ją udostępnia”, o rozdzielaniu armii) |

Uwaga do 16: na płótnach 2D (minimapa, miniatury jednostek) gra nie blokuje menu przeglądarki. Zapis takiego
obrazka albo klawisz PrintScreen to funkcje przeglądarki i systemu, a nie gry, i nie obejmują mapy 3D.

## B. Trafienia, które nie są zrzutem, oraz narzędzia testowe

| # | Miejsce | Co robi |
|---|---|---|
| B1 | `src/ui/unitMiniPreview.ts:36,107` | `preserveDrawingBuffer` i `drawImage` z własnego, ukrytego płótna z modelem jednostki, nie z płótna mapy; wynik trafia do karty UI |
| B2 | `src/ui/perfReport.ts:168-197,275-288`, `src/ui/sceneTimingReport.ts:200` | plik tekstowy z czasami ładowania mapy |
| B3 | `src/ui/perfTestPanel.ts:362-367` | `readPixels` jednego piksela własnego płótna testu, tylko domknięcie pracy GPU; wynik nieużyty |
| B4 | `src/ui/minimapHud.ts:314` | `drawImage` warstwy bazowej minimapy (2D) |
| B5 | `src/render/cityMapStatChip.ts:568,571,666`, `unitOwnerEmblem.ts:303,311`, `unitUpgradeBadges.ts:297` | `drawImage` ikon na etykiety i odznaki |
| B6 | `src/ui/cityPanel.ts:10507` | `foreignObject` w SVG okolicy; nie ma `XMLSerializer`, więc nie jest eksportem |
| B7 | `src/battle/battleScene.ts:608,2777` | komentarze „screenshot only” przy parametrze `?bt=` (wybór terenu); zrzutu nie robi |
| B8 | `src/map/mapSnapshot.ts:106` | „zrzut” mapy = JSON do zapisu gry |
| B9 | haki `window.*`: `__*TestDebug`, `__dealsLiveDebug`, `__civTest`, `__civEmbarkDebug`, `__civAutoImproveDebug`, `__civPhaseLog`, `__civLoseCtxExt`, `__civPublishMarkers`, `__unitHealCount` | stan silnika i pomiary; żaden nie czyta obrazu (w src nie ma API obrazu z listy C1). API `__civTest`: `src/game/civ-test-hooks.ts:101-126` |
| B10 | `gra/tools/*.cjs`, `*.mjs`: 209 plików pasuje do wzorców C1 lub `.screenshot(` | zrzuty Playwright i analiza obrazów w testach; `src` nie importuje niczego z `tools` |
| B11 | `Gra-podglad-POLE-BITWY.html`, `tools/**/*.html` | zbudowane pakiety; wzorce trafiają w zminifikowane, bardzo długie linie (m.in. biblioteka three.js). To podglądy, a nie źródło gry; treści tych pakietów nie analizowano |
| B12 | port: `src-tauri/src/gpu3d/runtime.rs:1025-1042` (autopilot, `CIV_GPU3D_AUTOPILOT=1`, `mod.rs:511`) i `save_png` w `scene.rs` | zapis PNG diagnostyczny; w przeszukaniu portu (C7) nie znaleziono wejścia dla gracza, czyli zgodnie z webem |

## C. Użyte wzorce i zakres

1. API obrazu, src, **0 trafień**: `toDataURL|toBlob|convertToBlob|captureStream|MediaRecorder|ImageCapture|getDisplayMedia|html2canvas|XMLSerializer|ClipboardItem|clipboard\.write\(|navigator\.share|PrintScreen|WebGLRenderTarget|readRenderTargetPixels|getImageData|createImageBitmap|OffscreenCanvas|window\.print`. Kontrola, że wzorzec działa: łącznie z `.screenshot(` trafia w 209 plików `gra/tools`.
2. Też 0 trafień w src: `dom-to-image|capturePage|desktopCapturer`, `transferToImageBitmap`, `setRenderTarget|copyFramebuffer|EffectComposer`, `showSaveFilePicker|saveAs\(|FileSaver`, `XMLHttpRequest|sendBeacon|fetch\(`, `__TAURI__|invoke\(|electron`.
3. Trafienia ocenione w A/B: `preserveDrawingBuffer`, `readPixels`, `drawImage\(`, `\.download\b|createObjectURL|new Blob`, `navigator\.`, `renderer\.domElement`, `foreignObject`, `clipboard|execCommand`.
4. Słowa, bez rozróżniania wielkości: `screen-?shot|zrzut|print[- ]?screen|photo-?mode|tryb foto|fotograf|przechwy` (65 linii; wszystkie to komentarze TS lub CSS, z jednym wyjątkiem: `src/render/mapRenderStyle.ts:304` to napis w kodzie „rozrzut topY”, fałszywe trafienie wzorca `zrzut`; wariant „print screen” ze spacją występuje tylko w komentarzach `src/render/scene.ts:372` i `:3714`; brak nazw funkcji i etykiet UI), `thumbnail|miniatur`, `Pobierz|Udostępnij|Eksportuj|Kopiuj`.
5. Klawisze: `addEventListener('key…')`, `onkey…=`, `KeyboardEvent`, porównania `key`/`code`, `case 'Key…'`, `keys.has(`. Nasłuchy poza wierszami A1-A2: `main.ts:14146` (odblokowanie dźwięku) oraz w `src/ui`: armyListHud:283, armyMergePanel:326, armySplitPanel:301, armyStackHud:411, buildModeHud:762 i 809, cityAttackChoice:165, cityCaptureNotice:303 i 367, cityForeignPick:239, cityListHud:232, cityPanel:7495, cityUnitPick:260, cityUxFrame:146, diploListHud:408, escapeOverlayStack:74, hoverDetailDock:351, hud:1709 i 1712, postBattleSummary:550, preBattle:649, saveLoadDialog:377, scienceHubHud:726 i 739, sidePanelHud:642, 687, 701, 965, 990, siegeMapPanel:215, techTreeView:955, unitForeignPick:240, unitReplacePicker:239.
6. `gra/index.html`: jeden skrypt `src/main.ts` i obsługa błędu startu (`window.onerror`, linia 20); brak przycisków. Zależności uruchomieniowe w `package.json`: tylko `three`.
7. Port (HEAD tematu; `src-tauri/src`, `frontend-v2/public`, `frontend-v2/src`): `screen-?shot|zrzut ekranu|toDataURL|toBlob|PrintScreen|capture_?(frame|image|window)|copy_texture_to_buffer|save_png`; trafienia tylko w `runtime.rs` i `scene.rs` (pokazano pierwsze 40 linii, wyszło 18).
