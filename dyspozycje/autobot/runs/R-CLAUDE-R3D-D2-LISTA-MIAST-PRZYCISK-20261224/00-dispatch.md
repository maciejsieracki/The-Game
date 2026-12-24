# DISPATCH R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (dział D2 OKNO, pozycja D2-67)
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, high na wszystkich etapach (montaż panelu we froncie)

## WYZWALACZ
Pomiar działu D5 (poz. 64): przycisk „Miasta” na pasku mapy nic nie robi, bo port nie przekazuje onOpenCities.

## KONTEKST
- Web (pin 07d2fbd72, tylko git show): gra/src/main.ts:26530-26542 (createCityListHud w mountD1bHud), :26649-26661 (onOpenCities, isCityListActive), :8190-8215 (buildPlayerCityListEntries), pozostałe miejsca zamknięcia: :7148, :8488, :8562, :13921, :19969, stan :30190; gra/src/ui/cityListHud.ts, ui/mapToolbarHud.ts.
- Port (src-tauri/frontend-v2/src): ui/cityListHud.ts (już przeniesiony, nikt go nie montuje), ui/mapToolbarHud.ts i ui/hud.ts (onOpenCities, isCityListActive), controller/cameraFocusPanels.ts (wzór: lista armii, minimapa i pasek mapy), controller/cityPanelHost.ts (open(cityId)), main.ts; tools/dom-harness/i18n-panels.exceptions.json (wyjątki „nie jest importowany” dla createCityListHud, które po montażu są nieaktualne).

## NAJPIERW
Stan PRZED: testy frontu i npm run harness:i18n. Ustal z pinu wszystkie sytuacje, w których lista się otwiera, zamyka i odświeża, oraz co zamyka otwarcie listy (lista armii, inne tryby paska, zaznaczenie jednostki). Dla każdego pola CityListEntry ustal, czy silnik podaje je dziś frontowi (DTO w kodzie portu, plik:linia).

## GOAL
Przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web, a wybór miasta otwiera jego panel.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-lista-miast.md: każde otwarcie, zamknięcie, odświeżenie i każde pole wpisu → web (plik:linia) → źródło w porcie (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Klik „Miasta”: lista otwiera się, drugi klik ją zamyka, podświetlenie przycisku jak w web; zaznaczenie jednostki i inne listy zachowują się jak w web.
3. Lista pokazuje tylko miasta gracza, w kolejności i z wartościami silnika. Front nie liczy reguł gry. Pole bez źródła jest nieobecne (undefined), nie zmyślone, i opisane w tabeli.
4. Klik miasta zamyka listę armii, otwiera panel tego miasta istniejącą drogą (cityPanelHost) i zachowuje się dalej jak w web.
5. Lista odświeża się po turze i po zmianie stanu gry, zmienia język razem z grą i znika przy nowej grze, wczytaniu gry i na ekranie błędu.
6. Test przez prawdziwy main.ts (klik w prawdziwy przycisk → lista → klik miasta → panel), co najmniej dwa miasta gracza i jedno obce; czerwienieje po usunięciu onOpenCities i po usunięciu filtra właściciela.
7. Porównanie w Chromium obok web z pinu na tych samych danych: położenie, rozmiar i DOM listy równe poza różnicami z tabeli.
8. Nieaktualne wyjątki i18n usunięte zgodnie z komunikatem harnessu; żaden istniejący test nie usunięty ani nie osłabiony. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts, najwyżej jeden nowy plik w src-tauri/frontend-v2/src/controller/ (dane i montaż listy), src-tauri/frontend-v2/src/main.ts (tylko podłączenie), src-tauri/frontend-v2/src/ui/cityListHud.ts (tylko, jeśli różni się od pinu), locales/{pl,en}/ui-panels3.ftl (tylko brakujące teksty), src-tauri/frontend-v2/tools/dom-harness/*.json (tylko wpisy wymagane przez bramki), testy tych modułów i src/main.*.test.mjs, tools/i18n/kod-en-dopuszczenia.tsv (tylko oczekiwane teksty UI w testach), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/**.
NIE: src-tauri/src/, rust-port/, public/, .github/, gra/. Brak danych w DTO: BRAK ŹRÓDŁA w tabeli i kandydat dla działu D3, bez obejścia.

## IZOLACJA
Worktree i gałąź claude-wip/d2-lista-miast, baza 582e412d837eeca0696cddf190d976dbd5168054 (wip). Zakres liczony względem niej. Równolegle D2-35+56 (claude-wip/d2-mapa-ui: main.ts, cameraFocusPanels.ts, main.cityPanel.test.mjs) i D2-63+64 (claude-wip/d2-mysz-przewijanie: cameraKeys.ts): wypisz próbne scalenie (git merge-tree). Zmiany w main.ts i cameraFocusPanels.ts jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lista utworzona wprost w teście przez createCityListHud niczego nie dowodzi (tak już jest w harnessie, a przycisk nie działa). Dowodem jest klik w przycisk paska w stronie zbudowanej przez prawdziwy main.ts. Nie pisz „jak w web” bez odnośnika plik:linia.

## BRAMKI
src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check. Bramki Rust nie dotyczą.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).
REGUŁA KOD-EN (wip od 25752064e, blokująca w CI): komentarze i nazwy testów w nowych liniach WYŁĄCZNIE po angielsku (bez polskich słów, także bez znaków diakrytycznych); w kodzie żadnych polskich znaków. Dane gry i oczekiwane teksty w kodzie: `i18n-allow: <powód>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (można go dopisać poza allowlistą). Sprawdzenie na zatwierdzonym commicie gałęzi, w każdej roli: node tools/i18n/check-new-code-en.mjs --base <baza z IZOLACJI> --head HEAD (kod 0). Opisy commitów i raporty zostają po polsku.
Rust: CI używa 1.100.1. Wszystkie polecenia cargo uruchamiaj z RUSTUP_TOOLCHAIN=1.100.1 (toolchain jest zainstalowany; nie zmieniaj domyślnego, bo pracują na nim inne tematy).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-lista-miast-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24): po BLOCK Operatora
Blokada rundy 1 (kryterium 7) nie jest prawdziwa. Porównanie z web robi się bez budowania gra/: tak jak runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/zrzut-chromium.mjs (plik panelu z pinu przez git show, spakowany esbuild poza repo, obok prawdziwego main.ts w Chromium). Użyj tego wzoru.
Do zrobienia:
1. Kryterium 7: skrypt porównania w katalogu runu, dwa rozmiary okna, te same dane po obu stronach, wynik i zrzuty w runie; każda różnica w tabeli. Skrypt nie może mieć polskich komentarzy, jeśli podlega kontroli KOD-EN.
2. Brakujące testy przez prawdziwy main.ts: wczytanie gry, ekran błędu, odświeżenie po turze oraz zamknięcie listy armii przy wyborze miasta. Każdy czerwienieje po usunięciu swojego wywołania.
3. tabela-lista-miast.md musi być w commicie. Pola bez źródła (postęp i koszt produkcji, plakietka „kolejka pusta”): wskaż dokładnie brakujące pola DTO jako kandydata dla działu D3. Filtr garnizonu: użyj wartości silnika, jeśli DTO ją ma; jeśli nie, zapisz jako BRAK ŹRÓDŁA albo uzasadnij, że to tylko policzenie flag z DTO.
4. Stopka commita dokładnie `Co-Authored-By: Claude <noreply@anthropic.com>` i wiersz Claude-Session, bez nazwy modelu.
Allowlista rozszerzona o tools/dom-harness/i18n-panels.mjs i i18n-panels-entry.ts (tylko wpisy listy miast, wymuszone przez harness).
Przed końcem rundy scal (git merge --no-ff, bez przebazowania) aktualny wip: origin/rust-port-wip/civ3-claude-20261220 w stanie, jaki już jest w repozytorium lokalnym.
bridge-contract-cjs: zostaje dla CI, nie jest blokadą.
