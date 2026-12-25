STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (D2-67), runda 2/5
GOAL: Przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web, a wybór miasta otwiera jego panel.

ZMIANY/COMMIT:
- Commit rundy 2: 6938c5ff6fe3909ce0a8f6d16f1f1b84ba583313 (gałąź claude-wip/d2-lista-miast, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-67, drzewo czyste). Zawartość (git add konkretnych plików):
  - src-tauri/frontend-v2/src/main.cityList.test.mjs: 12 testów (było 9): koniec tury klawiszem N, wczytanie gry, ekran błędu, dwa wiersze garnizonu (jednostka poza garnizonem i jednostka obca na hexie miasta). Trzy linie z polskimi tekstami przycisków gry mają `// i18n-allow:`.
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/tabela-lista-miast.md (teraz w commicie).
  - .../zrzut-chromium-miasta.mjs, .../porownanie-miasta-wynik.txt, .../lista-miast-{web,port}-{1280,1920}.png (porównanie w Chromium, kryterium 7).
- Scalenie wip: b85dac39c6 = `git merge --no-ff origin/rust-port-wip/civ3-claude-20261220` (lokalny ref b433567d7e), `merge-tree` bez konfliktów. Scalenie wnosi pliki spoza allowlisty tematu (rust-port/, src-tauri/src/gpu3d/testdata, tools/ frontendu); to zmiany wip, nie tematu. `src-tauri/src/lib.rs` nie jest zmieniony przez scalenie.
- Kod produkcyjny (controller/cityListMount.ts, controller/cameraFocusPanels.ts, main.ts) w rundzie 2 NIE zmieniony. Ustalenia FC dotyczyły testów, tabeli, porównania i scalenia.
- Stopka commitów: dispatch wymaga dokładnie `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: ...`. Systemowa atrybucja tej sesji każe pisać `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano dispatch (dwa wiersze, bez nazwy modelu). Decyzja orkiestratora: ewentualna zmiana wymaga amend.
- Hash z raportu rundy 1 (70b3c815b9) istnieje w repo, ale nie jest przodkiem gałęzi tematu; kod rundy 1 na gałęzi to 44e6bf2397 (ten sam tytuł).
- Raport (ten plik) jest nieskomitowany, jak artefakt; tabela jest w commicie.

TESTY (przed → po):
- Przed rundą 2 (po R1): 9 testów w main.cityList.test.mjs, Chromium kryterium 7 NIE WYKONANO.
- node --test $(find src tools -name '*.test.mjs'), po scaleniu i rundzie 2: tests 760, pass 759, fail 0, skipped 1 (ten sam skip co wcześniej). main.cityList.test.mjs: 12/12.
- Mutacje jednej linii (przywracanie sprawdzone przez cmp):
  - M1 cityList.refresh w presentSession (main.ts:646) → czerwony test 6 (koniec tury N).
  - M2 cityList.refresh w ścieżce settled (main.ts:420) → czerwony test 10 (zmiana stanu).
  - M3 cityList.drop przy wczytaniu (main.ts:526) → czerwony test 7 (wczytanie).
  - M4 cityList.drop na ekranie błędu (main.ts:671) → czerwony test 8 (ekran błędu).
  - M5 cityList.drop przy starcie gry (main.ts:745) → czerwony test 3, ale przez pozostałość listy z testu 2; bezpośrednia asercja w teście 11 „nowa gra” pozostaje zielona (luka, patrz BLOKADY).
  - M6 focusPanels.hideLists() w openCity (main.ts:315) → ZIELONY (przeżywa), patrz BLOKADY 1.
  - M7 onOpenCities: toggleCityList usunięte (cameraFocusPanels.ts:465) → czerwone 11 z 12 testów.
  - M8 filtr właściciela miast (cityListMount.ts:61) → czerwone 3 testy (3, 7, 12).
  - M9 garnizon bez warunku inGarnizon (cityListMount.ts:64) → czerwone 2 (3, 12).
  - M10 garnizon bez warunku właściciela (cityListMount.ts:64) → czerwone 2 (3, 12).
- Kryterium 7, Chromium: `zrzut-chromium-miasta.mjs` (pinowe gra/src/ui/cityListHud.ts i mapToolbarHud.ts przez git archive 07d2fbd72 do katalogu tymczasowego, bundle esbuild, bez budowania gra/), te same dane (Rzym: stolica, Stolarnia, 2 w garnizonie; Ostia: 0; Ateny obce). Wynik: 1280x800 i 1920x1080: elementy web 44, port 44, tylko web: [], tylko port: [], wiersze identyczne, zamknięcie drugim kliknięciem identyczne, błędy strony 0. Web dostaje tylko pola, które wysyła silnik (bez postępu, kosztu, plakietki „kolejka pusta” i „Tryb ręczny”), te różnice są w tabeli jako BRAK ŹRÓDŁA.
- Bramki frontendu (frontend-v2): typecheck (tsc --noEmit) exit 0; check (no-logic-imports, verify-port-completeness: bez_wpisu=0) exit 0; typecheck:harness exit 0; harness:i18n WYNIK PASS; harness:i18n:mutate exit 0 (mutacje czerwone, oczekiwane); test:i18n exit 0; harness:mapa-duza exit 0 (clickMismatches 0); harness:newgame exit 0 (oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0); harness:newgame-rust-path (pin edb8fb56) exit 0 (przypadków 24, niespełnionych 0).
- git diff --check: czysto. check-new-code-en.mjs --base 582e412d837eeca0696cddf190d976dbd5168054 --head HEAD: exit 0, 0 trafień, 6 ostrzeżeń nieblokujących. Pierwsza wersja miała 3 trafienia (polskie teksty przycisków gry w testach); naprawiono przez `// i18n-allow:` w tych samych liniach.
- Suites: rust-port/engine/tests/suites/generate.py exit 0, drzewo bez zmian (zgodne z zasadą D5-24).
- tools/bramki-przed-push.mjs --base 582e412d837eeca0696cddf190d976dbd5168054: kod 2 (NIEPELNY). ZIELONE: bramki-testy, git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine (234 s), frontend-v2-szybkie (161 s), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. NIE URUCHOMIONO (długie, tylko CI, patrz BLOKADY 3): frontend-v2-testy-node (uruchomione ręcznie powyżej, zielone), bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, i18n-testy, src-tauri-clippy; workflowy tylko CI.
- Cargo: nie uruchamiano przez operatora poza bramkami skryptu (prywatny target, usunięty przez skrypt). Brak .target w worktree.

BLOKADY:
1. Kryterium 6 („każdy test czerwieni po usunięciu swojego wywołania”) NIE SPEŁNIONE dla jednego wywołania: `focusPanels.hideLists()` w `openCity` (main.ts:315), zamykanie listy armii przy wyborze miasta (kryterium 4 i 5). Stan „lista armii otwarta przy kliknięciu wiersza miasta” jest nieosiągalny w UI. Dowód kodowy: listę armii otwiera wyłącznie `toggleArmyList` (cameraFocusPanels.ts:354), który w tym samym przebiegu zamyka listę miast (:346); wszystkie działania są w jednej kolejce `enqueue` (:267-273), więc otwarcie miast po `armies.hide()` (:397) się nie nakłada. Wywołanie zostaje jako parytet z web (`hideArmyListHud()` w onSelectCity, main.ts:26536), nie zmienia zachowania i jest przeżywającą mutacją M6. Decyzja dla FC: zaakceptować jako strażnika bez obserwowalnego efektu albo usunąć wywołanie. Operator tego nie zmieniał. Opis: tabela, U1.
2. Luka: M5 (drop przy starcie gry) czerwieni test 3 przez pozostałość listy z testu 2, a nie przez bezpośrednią asercję. Test 11 „nowa gra” po usunięciu :745 nadal przechodzi (nowy widok zamyka listę innym sposobem). Dopisanie bezpośredniej asercji nie było możliwe bez zmiany zachowania testu; zostaje do decyzji FC.
3. Bramki długie (bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, i18n-testy, src-tauri-clippy) nie uruchomione lokalnie, wynik bramek NIEPELNY. Dispatch mówi „bramki Rust nie dotyczą”, a wnoszą je zmiany wip. Do wykonania przez CI.
4. Stopka commitów: patrz ZMIANY/COMMIT (dispatch kontra systemowa atrybucja Haiku 5.5). Decyzja orkiestratora.
5. Hash 70b3c815b9 z raportu R1 nie jest na gałęzi tematu (patrz ZMIANY/COMMIT).
6. Realne okno natywne Tauri nie uruchamiane (NIE_ZMIERZONO, zgodnie z dispatchem). Porównanie w Chromium robi za pomiar wizualny.
7. Pola BRAK ŹRÓDŁA (postęp i koszt frontu, plakietka „kolejka pusta”, „Tryb ręczny”) nie są w tym temacie do naprawy. Lista braków DTO jako kandydaci dla D3 jest w tabeli, sekcja D. Silnik ma `PlayableCityProduction.postep` i `PlayableProductionItem.koszt`, ale `CityBadgeDto` (rust-port/view-model/src/owners.rs:125) ich nie wystawia; `okolica_tryb` jest w stanie domeny (rust-port/engine/src/domain/state.rs:2118), nie w DTO.

Ustalenia FC z rundy 1 — status:
1. Kod rundy 1 na gałęzi, bez nowego startu: zrobione.
2. Kryterium 7 (Chromium bez budowania gra/): zrobione (zrzut-chromium-miasta.mjs). Testy przez main.ts: wczytanie, ekran błędu, odświeżenie po turze, garnizon — zrobione. Zamknięcie listy armii przy wyborze miasta: BLOKADA 1.
3. Tabela w commicie; braki DTO dla D3 wskazane (sekcja D); filtr garnizonu wyjaśniony (sekcja C: policzenie flag inGarnizon z DTO, bo silnik nie wystawia liczby garnizonu): zrobione. Odkryto nowy brak B16 (manualTryb) i sprostowano w tabeli, że ui/cityListHud.ts NIE jest identyczny z pinem w tym zakresie.
4. Stopka commita: zrobione wg dispatchu (patrz ZMIANY/COMMIT).
5. Scalenie origin/rust-port-wip/civ3-claude-20261220 (lokalnie) i powtórzenie bramek: zrobione (b85dac39c6; bramki powyżej).

RUNDY: 2/5 (ta runda). Kolejna runda tylko na decyzje FC z BLOKAD 1-2, bez nowych zakresów.

NASTĘPNY KROK: Evaluator (runda 2) na 6938c5ff6fe3909ce0a8f6d16f1f1b84ba583313 w worktree claude-wip/d2-lista-miast. FC: decyzja o hideLists w openCity (BLOKADA 1) i o luce M5 (BLOKADA 2). Bramki długie w CI.

DEPLOY/PUSH: NIE WYKONANO.
