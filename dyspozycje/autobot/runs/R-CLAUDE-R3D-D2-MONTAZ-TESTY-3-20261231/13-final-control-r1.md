STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231
GOAL: Testy przez prawdziwy main.ts pilnują: (a) podświetlenia zaznaczonej armii po montażu listy, (b) usunięcia paneli na ekranie błędu startu, (c) odświeżenia minimapy przy otwarciu listy.
ZMIANY/COMMIT: Stan badany: 71c479f3b7acb9893be3b488e6219f1869eaecec (gałąź claude-wip/d2-montaz-testy, baza 195a04e1c5893efb2e73b8d5ad2a90e4944dee66, merge-base zgodny). Zakres (git diff --name-only 195a04e..71c479f): 3 pliki, wszystkie w allowliście: src-tauri/frontend-v2/src/main.cameraFocus.test.mjs (+46/-1, usunięta tylko linia stubu getContext, żadna asercja ani test() nie zniknął), dyspozycje/.../R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231/tabela.md, .../10-operator-r1.md. Brak zmian w gra/, src-tauri/src, rust-port/, .github/, main.ts, controller/. git diff --check: czysto. Commit wewnątrz tematu: 9af8d97df1 (testy), 71c479f3b7 (obrona r1). Brak commita z tego przebiegu FC; nic nie pushowano.

TESTY (pomiar FC, świeży worktree na 71c479f3b7, usunięty po pomiarze):
- node --test (8 plików: main.cameraFocus, mapState, viewRefresh, minimapView, cityPanel, diploList, cityList, nextArmy): 112 testów, 111 pass, 0 fail.
- npm run typecheck: 0. npm run check: 0. npm run harness:i18n: 0.
- node tools/i18n/check-new-code-en.mjs --base 195a04e1c5893efb2e73b8d5ad2a90e4944dee66 --head HEAD: 0. Polskie znaki w dodanych liniach frontend-v2/src: brak.
- Mutacje na kopii cameraFocusPanels.ts (przywracane kopią, cmp potwierdził przywrócenie, plik końcowo identyczny z oryginałem):
  * usunięcie 413-414 (minimap w toggleArmyList): 1 czerwony, to nowy test "army list opened: the minimap draws the units where the 3D window moved them".
  * usunięcie 352: 3 czerwone (mapState, testy 70-72: "the game of the fixture...", "a march: ...", "the selection of the 3D window is marked on the open army list").
  * usunięcie 335: 1 czerwony (main.cameraFocus.test.mjs, test 3 "army list: rows from the frame; click selects the unit in Rust, then focuses it").
  * usunięcie 335 i 352 razem: 4 czerwone (suma powyższych).
  * usunięcie 551 (mount): 0 czerwonych, 111 zielonych.
- Nie uruchomiono: npm run harness:i18n:mutate, npm run typecheck:harness, pełnego node --test frontend-v2, node tools/bramki-przed-push.mjs (wynik 0 podany przez Operatora, FC nie weryfikował), cargo (temat nie zmienia plików Rust; bramki cargo nie dotyczą).

BLOKADY: brak blokad dla integracji. Pozycje nie zmierzone przez FC: harness:i18n:mutate, typecheck:harness, bramki-przed-push, pełny node --test (wynik Operatora nie zweryfikowany przez FC; nie blokuje, bo zmiana dotyka wyłącznie jednego pliku testowego i nowy test przechodzi w pełnym zestawie 8 plików).

RUNDY: 1/10 (ID bez zmian, bez decyzji właściciela).

ROZSTRZYGNIĘCIA ZARZUTÓW (numer = numer zarzutu):
1. NAPRAW. Teza zweryfikowana: toggleArmyList wysyła clear_selection przed pokazaniem listy (src/controller/cameraFocusPanels.ts:401 przed armies.show() :416), answerAfter (:335) ustawia podświetlenie na null, a mount (:551) tworzy listę zamkniętą (unmount niszczy poprzednią). Mutacja :551 daje 0 czerwonych, więc żaden test obserwowalny nie pokryje tej linii. Web robi to samo: onOpenArmy zaczyna się w gra/src/main.ts:26679 i wywołuje clearPlayerUnitSelection() (:26680). Web rozstrzyga sprawę (dispatch: wtedy robimy jak web), więc nie kieruję jej do człowieka. Dopisek jest w tabela.md (wiersz a', sekcja Obserwacje) i w 10-operator-r1.md. Kwalifikacja: pokryte jest zaznaczenie w oknie 3D przy otwartej liście (wiersz a, mapState:301). Usunięcie martwej linii :551 to zmiana produkcyjna poza tym tematem (poza allowlistą); FC jej nie wykonuje.
2. ODDAL. Żądana zmiana na gra/src/main.ts:26679 jest błędna. Pin 07d2fbd72: linia 26679 to `onOpenArmy: () => {`, a linia 26680 to `clearPlayerUnitSelection();` (sed -n 26676,26690p). Stan 71c479f3b7 już wpisuje 26680 w tabela.md i 10-operator-r1.md, i to jest poprawne. Zarzut 2 nie wymaga zmiany.
3. NAPRAW (wykonane w 71c479f3b7). src-tauri/frontend-v2/src/main.cameraFocus.test.mjs:42: `if (name === 'then') return undefined;`, więc kontekst Proxy nie jest thenable. Pełny zestaw 8 plików zielony.
4. NAPRAW (nieblokujące, opcjonalne doprecyzowanie). Przypisanie zmierzone przez FC: cztery czerwone testy to 1 x main.cameraFocus.test.mjs (test 3, linia 218) i 3 x main.mapState.test.mjs (testy 70-72). Obecny tekst w tabela.md (liczba 4, „przypisanie nazw plików nie zweryfikowane”) jest poprawny, bo podaje tylko liczbę. Można go zaktualizować o powyższe przypisanie, ale to nie jest warunek integracji.

KRYTERIA KOŃCA (K1), pomiar na 71c479f3b7:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. tabela.md: zachowanie → web plik:linia → kod portu → test → czy było pokryte | Odczyt runs/.../tabela.md: kolumny Zachowanie / Web (pin 07d2fbd72) / Kod portu / Test / Czy było pokryte; wiersze a, a', c, b. Zweryfikowane linie: gra/src/main.ts:7263 (setArmyListSelectedId(u.id)), 26679/26680 (onOpenArmy/clearPlayerUnitSelection), port cameraFocusPanels.ts:335, 352, 401, 413-414, 416, 551 | spełnione |
| 2. Każdy nowy test czerwienieje po usunięciu odpowiadającej linii | Mutacja cameraFocusPanels.ts 413-414 → node --test (8 plików): 110 pass, 1 fail = „army list opened: the minimap draws…” | spełnione (dla jedynego nowego testu, c) |
| 3. Istniejące testy nie usunięte ani nie osłabione | git diff 195a04e..71c479f -- main.cameraFocus.test.mjs: jedna zmieniona linia (stub getContext null → rejestrujący Proxy), zero usuniętych test()/assert. Zestaw 112 testów: 111 pass, 0 fail | spełnione |
| Bramki zielone | typecheck 0; check 0; harness:i18n 0; check-new-code-en 0; git diff --check czysto; node --test 8 plików 111/112 pass (1 pominięty, jak w bazie) | spełnione w zakresie zmierzonym |
| Zakres = allowlista, bez gra/ | git diff --name-only 195a04e..71c479f: 3 pliki w allowliście | spełnione |
| Dyscyplina języka kodu (EN w nowych liniach) | check-new-code-en --base 195a04e... --head HEAD: exit 0; grep polskich znaków w dodanych liniach: brak | spełnione |

Kryteria niemierzalne w tej rundzie (wymienione osobno, z powodem):
- Pełne bramki bramki-przed-push.mjs, harness:i18n:mutate, typecheck:harness, pełny node --test frontend-v2: nie uruchomiono w FC (koszt czasu i zasobów kontenera; wynik Operatora niezweryfikowany przez FC).
- Bramki cargo (test --features gpu3d, clippy, fmt, bridge_contract): nie dotyczą, bo temat nie zmienia plików Rust.

NASTĘPNY KROK: Integracja orkiestratora (READY_FOR_DEPLOY wystawia wyłącznie orkiestrator po integracji). Zalecenie nieblokujące: w osobnym temacie rozważyć usunięcie martwej linii cameraFocusPanels.ts:551 (poza tym tematem).
DEPLOY/PUSH: NIE WYKONANO
