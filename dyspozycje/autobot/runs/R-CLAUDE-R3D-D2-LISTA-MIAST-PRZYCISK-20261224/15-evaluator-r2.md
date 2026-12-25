STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (D2-67), runda 2/5
GOAL: Przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web, a wybór miasta otwiera jego panel.

OCENIANY COMMIT: 6938c5ff6fe3909ce0a8f6d16f1f1b84ba583313 (gałąź claude-wip/d2-lista-miast). Worktree oceny: /tmp/claude-0/s/463370339795/scratchpad/eval--MIAST-PRZYCISK-20261224-r2 (świeży, detached, usunięty po ocenie). Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224-eval2/.

ZMIANY/COMMIT (zakres, zmierzony):
- Commity tematu: 1c8327360c (dispatch), 44e6bf2397 (kod rundy 1), d7a6617f64 (dopisek), 6938c5ff6f (runda 2). Wszystkie mieszczą się w allowliście. 44e6: controller/cameraFocusPanels.ts, controller/cityListMount.ts (nowy, jeden plik), main.ts, main.cameraFocus.test.mjs, main.diploList.test.mjs, main.cityList.test.mjs (nowy), tools/dom-harness/i18n-panels{.exceptions.json,.mjs,-entry.ts}. 6938: main.cityList.test.mjs i pliki w runs/R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/ (tabela, zrzut, porównanie, PNG). Nie dotknięto ui/cityListHud.ts, locales/, src-tauri/src/, rust-port/, gra/.
- Zakres względem bazy 582e412d: 173 pliki, +10455 / -534. Cały zakres poza allowlistą pochodzi z mandatowego scalenia wip b85dac39c6 (rust-port/, src-tauri/src/gpu3d/*.rs, locales/en/*.ftl, tools/ frontendu i CI). Scalenie nie zmienia main.ts, cameraFocusPanels.ts ani lib.rs względem d7a6617f64. Patrz ustalenie 4.

TESTY (wykonane przeze mnie w świeżym worktree):
- node --test (wszystkie src/tools *.test.mjs): tests 760, pass 759, fail 0, skipped 1. main.cityList.test.mjs: 12/12.
- npx tsc --noEmit: exit 0.
- npm run check: exit 0 (verify-port-completeness: bez_wpisu=0).
- npm run typecheck:harness: exit 0.
- npm run harness:i18n: WYNIK PASS. npm run harness:i18n:mutate: exit 0 (mutacje czerwone, oczekiwane). npm run test:i18n: exit 0.
- npm run harness:mapa-duza: exit 0, clickMismatches 0. npm run harness:newgame: exit 0, nieoczekiwane=0.
- git diff --check: czysto. check-new-code-en.mjs --base 582e412d --head HEAD: exit 0, 0 trafień, 6 ostrzeżeń nieblokujących (ustalenie 7).
- zrzut-chromium-miasta.mjs odtworzony: 1280x800 i 1920x1080, 44/44 elementów, różnic 0, zamknięcie drugim kliknięciem takie samo, błędy strony 0. Zakres tego porównania: patrz ustalenie 5.
- Mutacje jednej linii w main.cityList.test.mjs (każda przywrócona przez cp + cmp):
  M1 main.ts:646 refresh: czerwony test 6. M2 main.ts:420 refresh: czerwony test 10. M3 main.ts:526 drop: czerwony test 7. M4 main.ts:671 drop: czerwony test 8. M5 main.ts:745 drop: czerwony tylko test 3 (ustalenie 3). M6 main.ts:315 hideLists w openCity: ZIELONY (ustalenie 2). M7 cameraFocusPanels.ts:465 onOpenCities: czerwone 11 z 12. M8 cityListMount.ts:61 filtr właściciela: czerwone 3, 7, 12. M9 cityListMount.ts:64 inGarnizon: czerwone 3, 12. M10 cityListMount.ts:64 właściciel jednostki: czerwone 3, 12. M11 cameraFocusPanels.ts:346 close w toggleArmyList: czerwony 9. M12 cameraFocusPanels.ts:371 close w toggleDiploList: czerwony 9. M13 cameraFocusPanels.ts:393 guard isCityPanelOpen: ZIELONY (ustalenie 2). M14 main.ts:468 redraw: czerwony 12. M15 cityListMount.ts:156 hud.hide w onSelectCity: zielony, linia zbędna (openCity -> hideLists -> cityList.close daje to samo), nie błąd. M16 metaLine: czerwone 3, 12. M17 cityListMount.ts:124 update: czerwone 6, 10.
- Próba (probe usunięty po teście): lista otwarta, klawisz Spacja. Na 6938c5ff: calls = get_state, select_unit; lista otwarta = false. Po usunięciu cameraFocusPanels.ts:312: lista otwarta = true. Ustalenie 1.

USTALENIA (plik:linia, oczekiwana poprawka):

1. [ważne, zgodność z web, kryterium 2] src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:312 — `deps.cityList.close();` dodane w `hideLists` (linie 309-313). hideLists jest wołane z cycleUnit (:427, Spacja i strzałki) oraz selectUnitIf (:497, cityPick). W webie wybór jednostki tego nie robi: selectPlayerUnit (gra/src/main.ts:7233-7270) zamyka tylko panel miasta (isCityPanelOpen) i listę armii (`if (!keepListOpen) hideArmyListHud()`), a Spacja idzie przez cycleToAdjacentPlayerUnit (gra/src/main.ts:7308-7322) -> selectPlayerUnit(next.id). Zmierzone: lista miast otwarta + Spacja zamyka listę na 6938c5ff, a po usunięciu :312 lista zostaje otwarta. Poprawka: usunąć `deps.cityList.close()` z hideLists (zostają armies.hide i diploList.close). Listę miast zamykać jawnie tam, gdzie web ją zamyka: mapPressed (:520, naciśnięcie mapy 3D), applyHidden/setHidden (:317, ukrycie chrome), ścieżka bitwy (main.ts:401, po sprawdzeniu w webie). openCity już zamyka listę przez hud.hide (cityListMount.ts:156). Dodać test: lista otwarta, wybór jednostki (Spacja albo select_unit) -> lista zostaje otwarta i select_unit wysłany; test ma czerwienieć po przywróceniu :312. Poprawić wiersz A12 tabeli: twierdzenie „listy miast nie” i „zgodne z web” jest nieprawdziwe w kodzie. Raport operatora (BLOKADA/ZMIANY) też twierdzi, że zaznaczenie jednostki zachowuje się jak w web: to nie jest prawdą.

2. [kryterium 6 niespełnione, decyzja dla FC] (a) src-tauri/frontend-v2/src/main.ts:315 — focusPanels.hideLists() w openCity: mutacja M6 zielona. Listy armii nie da się otworzyć przy otwartej liście miast (armies.show() tylko w toggleArmyList, cameraFocusPanels.ts:354, który najpierw zamyka listę miast w :346; test 9 to pokrywa). Wywołanie jest odpowiednikiem web gra/src/main.ts:26536 (hideArmyListHud). Zgodnie ze stałą dyspozycją właściciela należy je zostawić jako parytet i w tabeli jawnie oznaczyć wyjątek od kryterium 6 (albo FC je usuwa; wtedy zachowanie się nie zmienia). (b) src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:393 — guard `!deps.isCityPanelOpen()` (web gra/src/main.ts:26652): mutacja M13 zielona, brak testu. Obrona: dodać test z osiągalnym stanem „lista i panel miasta otwarte” albo udokumentować, że stan jest nieosiągalny (A7 w tabeli to dziś „brak testu”).

3. [kryterium 5 i 6, izolacja testów] src-tauri/frontend-v2/src/main.ts:745 — cityList.drop() przy starcie nowej gry. Mutacja M5: czerwony tylko test 3 („the rows…”), ale jego błąd (rows = []) zależy od stanu zostawionego przez test 2; przy uruchomieniu samych testów 1 i 3 mutacja jest zielona. Test 11 „a new game closes the list” (src/main.cityList.test.mjs:313-319) pozostaje zielony z wywołaniem i bez niego, także po dodaniu sprawdzenia rows po ponownym otwarciu (probe). Poprawka: test, który czerwieni po usunięciu :745 w izolacji (lista otwarta -> nowa gra -> otwarcie -> rows nowej gry lub brak starego stanu), oraz reset stanu listy między testami (zamknięcie listy w końcu testu albo beforeEach), tak żeby żaden test nie zależał od poprzedniego.

4. [zakres, decyzja dla orkiestratora, nie poprawka Obrony] Gałąź ma 173 pliki względem bazy dispatchu (+10455/-534), w tym src-tauri/src/gpu3d/*.rs (w tym testdata 2020 linii), rust-port/, locales/en/*.ftl i tools/ CI. Źródłem jest mandatowe scalenie wip b85dac39c6 zapisane w dopisku dispatchu. Dispatch jednocześnie każe mierzyć zakres względem allowlisty i twierdzi, że bramki Rust nie dotyczą, a scalone treści zawierają źródła Rust. bramki-przed-push dały kod 2 (niepełne, wg raportu operatora), więc scalone zmiany Rust nie są zweryfikowane na tej gałęzi. Decyzja: albo zaakceptować scalenie i uruchomić bramki Rust/CI dla scalonej treści, albo zintegrować temat bez scalenia wip. Tego nie da się załatwić w Obronie bez złamania dispatchu.

5. [kryterium 7, częściowo] zrzut-chromium-miasta.mjs:40 — strona web dostaje ręcznie napisany onOpenCities (toggle `list.isOpen() ? hide : show`), a :30-33 buduje wpisy ręcznie. Pinowy gra/src/main.ts nie jest uruchamiany; porównywany jest tylko DOM pinowych modułów ui/cityListHud.ts i ui/mapToolbarHud.ts. Sekcja E tabeli mówi, że „web pokazuje, a port nie” dla B6-B8 i B16, ale te pola nie są przekazywane stronie web, więc nie są mierzone. Poprawka: w tabeli i w komentarzu skryptu napisać wprost, że porównanie obejmuje DOM HUD na danych z silnika; usunąć niezmierzone twierdzenia albo je zmierzyć.

6. [tabela, odnośniki] dyspozycje/.../tabela-lista-miast.md, wiersz A7: „main.ts:340-341” — podpięcie isCityPanelOpen jest w src/main.ts:327, cityList w :329. Wiersz A12: „cameraFocusPanels.ts selectUnit (:~449)” — realne wywołania hideLists to cameraFocusPanels.ts:427 (cycleUnit) i :497 (selectUnitIf); treść wiersza jest błędna (ustalenie 1). Poprawić po naprawie ustalenia 1.

7. [nit, nieblokujące] check-new-code-en.mjs: 6 ostrzeżeń po polsku w nowych liniach: main.cityList.test.mjs:1, :194, :331; main.diploList.test.mjs:197; tools/dom-harness/i18n-panels.mjs:197; cityListMount.ts:3 (identyfikator R-CLAUDE-...-LISTA-MIAST, dopuszczalny). Oczekiwane teksty UI w testach oznaczyć `i18n-allow` albo wpisem w kod-en-dopuszczenia.tsv, jak w reszcie rundy.

8. [uwaga dla orkiestratora, bez działania Evaluatora] Stopka commitów rundy 2 jest zgodna z dispatchem (Co-Authored-By: Claude <noreply@anthropic.com>), a nie z atrybucją tej sesji (Claude Haiku 5.5). Decyzja orkiestratora.

KRYTERIA Z DISPATCHU (ocena):
1. Tabela: częściowo. Większość odnośników zgadza się z kodem. Błędy: wiersz A7, A12 (ustalenie 6). Wiersz A12 jest merytorycznie fałszywy (ustalenie 1).
2. Klik „Miasta” otwiera i zamyka: TAK (testy 2, 4). Zaznaczenie jednostki i inne listy jak w web: NIE (ustalenie 1).
3. Tylko miasta gracza, kolejność i wartości silnika, pola bez źródła nieobecne: TAK. Filtr garnizonu liczy flagi inGarnizon z DTO w froncie (cityListMount.ts:64-65), zgodnie z web garnizonCountForCity (gra/src/main.ts:17478-17485); to agregacja flag, nie reguła. Do przyjęcia z notą.
4. Klik miasta zamyka armię i otwiera panel: TAK, z zastrzeżeniem ustalenia 2a (guard niewidoczny).
5. Odświeżenie po turze i zmianie stanu, język, zniknięcie przy nowej grze, wczytaniu i ekranie błędu: TAK dla tur, stanu, języka, wczytania i ekranu błędu. Nowa gra: NIE w sensie testu (ustalenie 3).
6. Test przez prawdziwy main.ts, czerwienieje po usunięciu wywołania: NIE dla M5, M6, M13 (ustalenia 2, 3). Dla pozostałych wywołań TAK.
7. Porównanie w Chromium: wykonane i odtworzone, ale z zastrzeżeniem (ustalenie 5).
8. Wyjątki i18n usunięte zgodnie z harnessem, bramki zielone: TAK (harness:i18n PASS, check exit 0). Istniejące testy zmienione tylko w oczekiwanych wartościach (dodany przycisk „cities”), nie osłabione.

BLOKADY:
- Ustalenia 1 i 3 blokują PASS (zgodność z web i kryterium 6). Ustalenie 2 wymaga decyzji FC albo testu. Ustalenie 4 wymaga decyzji orkiestratora.
- Bramki Rust i bramki-przed-push (kod 2) nie zostały uruchomione przeze mnie. Kontrola Rust na scalonej treści jest niewykonana (ustalenie 4).
- Natywne okno Tauri nie uruchamiane (NIE_ZMIERZONO, zgodnie z dispatchem).

RUNDY: 2/5 (ta ocena). Po FAIL wraca Operator, runda 3/5, na tym samym ID i gałęzi, z ustaleniami 1, 3, 5, 6, 7.

NASTĘPNY KROK: Operator (runda 3/5): naprawa ustaleń 1, 3, 5, 6, 7 i zapis decyzji dla ustalenia 2. Ustalenie 4 do decyzji orkiestratora przed Final Control.

DEPLOY/PUSH: NIE WYKONANO.
