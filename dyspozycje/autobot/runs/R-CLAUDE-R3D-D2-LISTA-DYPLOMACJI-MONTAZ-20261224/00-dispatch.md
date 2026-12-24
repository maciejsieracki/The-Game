# DISPATCH R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224 (dział D2 OKNO, pozycja D2-57)
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-24 (z D3-28): silnik podaje listę dyplomacji (GetDiploList), ale front jej nie pokazuje, a moduł dekodujący powtarza funkcje paneli i ma teksty na stałe po polsku.

## KONTEKST
- controller/diploList.ts: dekoder GetDiploList oraz kopie tierLabel, treatyDisplayLabel, compareDiploListEntries, formatDiploCivListLines i stałych, które są też w ui/diploListHud.ts i ui/diplomacyPanel.ts (możliwe, że i w innych plikach; wyszukaj). Luki silnika: GAP_* w tym pliku.
- ui/diploListHud.ts: przeniesiony panel (createDiploListHud, setDiploListFilter, show, hide, refresh), niezamontowany.
- main portu ma zamontowaną listę armii (controller/cameraFocusPanels.ts, medalion), panel miasta (D2-55, controller/cityPanelHost.ts, cityPanelMount.ts), okna wyboru (D2-43, D2-44), ekran końca bitwy (D2-45), nacisk mapy zamykający listy (D2-47), odświeżanie po zdarzeniach (D2-30, D2-48). Paska narzędzi web (hud.ts, mapToolbar) main nie montuje.

## NAJPIERW
Stan PRZED: testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts buildPlayerDiploListEntries (8365), buildPlayerDiploSummary, toggleDiploListFromToolbar i openDiploListWarEnemies (8506-8530), closeAllMapToolbarModes, wszystkie wywołania hideDiploListHud, konfiguracja createDiploListHud (co robi klik wiersza i celownik), mapToolbar.onOpenDiplomacy (26672); gra/src/ui/diploListHud.ts; przycisk paska narzędzi i jego miejsce.

## GOAL
Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-dyplomacja.md: (a) drogi otwarcia i zamknięcia w web (plik:linia) → port → ZROBIONE / BRAK ŹRÓDŁA; (b) każde pole wiersza i karty → źródło w silniku albo nazwa luki GAP_*; (c) lista usuniętych powtórzeń: funkcja, gdzie była, gdzie jest.
2. Każda powtórzona funkcja i stała ma jedną kopię; wyszukiwanie po nazwach i po treści to potwierdza. Wyniki funkcji zgodne z pinem (dotychczasowe wektory testów D3-28 zielone).
3. Wszystkie teksty listy, wierszy i traktatów pochodzą z i18n (pl i en), brzmienie polskie jak w web; żadnego tekstu na stałe w controller/diploList.ts. Po zmianie języka lista zmienia teksty.
4. Lista montuje się w prawdziwym main.ts, otwiera ją przycisk jak w web (to samo miejsce, wygląd i podpowiedź co przycisk dyplomacji w pasku web, obok istniejącego medalionu armii), filtr „wojna” działa jak w web, o ile w porcie istnieje jego wywołanie; inaczej BRAK ŹRÓDŁA.
5. Dane tylko z GetDiploList; pole z luką nie jest pokazywane jako 0 ani inna wartość domyślna, tylko tak, jak opisuje to D3-28 (pominięte) lub jawnie jako „brak danych”, gdy układ web wymaga pola. Gracz nie widzi słów „silnik”, „DTO” ani „rozkaz”.
6. Klik wiersza (w web audiencja) i inne działania, których port nie ma: nieaktywne z wyjaśnieniem dla gracza, bez wysyłania rozkazu. Celownik „pokaż stolicę” przesuwa kamerę okna 3D jak w web, jeśli położenie stolicy jest znane graczowi; inaczej opisany brak.
7. Zamykanie i wykluczanie z innymi panelami jak w web (lista armii, panel miasta, okna wyboru, ekran końca bitwy, nacisk mapy w oknie 3D, Escape z obu okien, koniec tury, nowa gra i wczytanie). Spóźniona odpowiedź innej sesji nie trafia do listy.
8. Otwarta lista odświeża się po końcu tury i po odkryciu nowego państwa, bez podwójnego odczytu, z zachowaniem przewinięcia.
9. Test: prawdziwa odpowiedź GetDiploList silnika jako wspólny fixture (istniejący z D3-28 albo nowy wygenerowany z silnika), prawdziwy main.ts i DOM; czerwienieje po cofnięciu poprawki. Zrzuty z Chromium obok web z pinu, obejrzane. Testy wcześniejszych tematów zielone, żaden nie usunięty ani osłabiony. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/controller/** (diploList.ts, nowy plik montażu, cameraFocusPanels.ts, cityPanelHost.ts, cityPick.ts, cityAttack.ts, mapPress.ts i testy), src-tauri/frontend-v2/src/ui/{diploListHud.ts,diplomacyPanel.ts,i18nValues.ts} i pliki ui/, w których jest powtórzona kopia tych samych funkcji (tylko usunięcie powtórzenia i teksty; układ i style bez zmian), locales/pl/ui-diplomacy.ftl, locales/en/ui-diplomacy.ftl i wspólne pliki locales, w których są już klucze tych tekstów, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, src-tauri/frontend-v2/tools/*.json (tylko wpisy, których wymaga npm run check), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/**.
NIE: src-tauri/src/, rust-port/ (fixture silnika tylko odczyt; brak danych = kandydat), .github/, gra/, pozostałe ui/**. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-lista-dyplomacji, baza 3e39822e6db91eaaadacb62d82f6132705f084ba (scalenie lokalne: wip 01aa6c6183d5fecdc4646689c3b5ca155340cd40, -fc D2-38 c4fe16ef2 i D2-55 4123c2802, który czeka na bramkę przed push). Zakres liczony względem niej; temat wejdzie na wip po D2-55. Równolegle D2-61 (endDetails1E.ts, siegeEnd.ts): wypisz próbne scalenie (git merge-tree) z claude-wip/d2-remis.

## BRAMKI
Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, npm run harness:i18n. git diff --check. Bramki Rust niepotrzebne (kod Rust bez zmian).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Jedna kopia” po zmianie nazwy funkcji nadal jest powtórzeniem: porównuj treść, nie tylko nazwy. Lista z ręcznie zbudowanymi wierszami nie dowodzi, że działa na odpowiedzi silnika.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-lista-dyplomacji-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS-WITH-NOTES na 39a21ace77. Powód rundy 2: temat ma stanąć na D2-55 rundzie 3 (naprawione harness:i18n) i na D2-62 (ekran błędu nowej gry), z którym koliduje w main.ts i main.cameraFocus.test.mjs.
NOWA BAZA: 6c9177cfd9d76d075bb71654c9c225d2a33910f7 (lokalne scalenie: wip b85e55d53, -fc D2-55 r3 03490544b, D2-62 b99695516 w trakcie rundy 2, która zmienia tylko tools/dom-harness/mutate-i18n-panels.mjs). Zakres liczony względem niej. Runda od Obrony, potem Final Control.
ALLOWLISTA dodatkowo: src-tauri/frontend-v2/tools/dom-harness/{i18n-panels.mjs,i18n-panels.exceptions.json,mutate-i18n-panels.mjs} (tylko, jeśli wymaga tego nowy zamontowany widok).
Dodatkowe kryteria:
10. Gałąź stoi na nowej bazie, konflikty rozwiązane z zachowaniem obu stron i opisane.
11. Ekran błędu nowej gry (showNewGameError) zamyka też listę dyplomacji (diploList.drop) i panel miasta (cityPanelHost.close(false)); żadne okno gry nie zostaje na ekranie błędu ani w kreatorze, a druga udana próba otwiera nową grę z działającą listą i panelem. Test na prawdziwym main.ts czerwienieje po usunięciu każdego z tych wywołań.
12. npm run harness:i18n, typecheck:harness, harness:i18n:mutate: kod 0 (mutacja M24 może być czerwona „podmiana trafia 0 razy” wyłącznie z powodu D2-62; wtedy zapisz to jawnie i sprawdź pozostałe mutacje). Pozostałe kroki frontend-v2.yml wykonalne w kontenerze zielone: lista z wynikami.
13. Testy D2-43 do D2-48, D2-55, D2-61 i D2-62 zielone, żaden nie usunięty ani osłabiony.
