# DISPATCH R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224 (dział D2 OKNO, pozycja D2-55)
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-24 (wysoki priorytet): panel miasta nigdzie się w porcie nie otwiera. src-tauri/frontend-v2/src/main.ts ma jedno miejsce otwierania (openCityPanel), które zawsze zwraca false.

## KONTEKST
- Panel przeniesiony częściami, niezamontowany: ui/cityPanel/** (k01…k09), ui/cityUxFrame.ts, ui/cityPanelUxBridge.ts; jeden punkt instalacji: controller/cityPanelWiring.ts (installCityPanelWiring, showCityPanelFromDto) i jego części k06aWiring, k07bWiring, k08cWiring, k08dWiring, k08eWiring, k09aWiring. Część wejść jest obowiązkowa, dwa delegaty rzucają wyjątek (cityPracaSplit, civWideSixStatsFromEmpireSnap).
- Dane: komenda get_city_panel (rust-port/engine/src/bridge.rs, GetCityPanel) i dekoder controller/cityPanel.ts: cityId, ownerId, name, hex, population, rangeRadius, builtBuildingIds, garrisonCount oraz gaps (nazwane braki). Raport: runs/R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223.
- Klik własnego miasta w oknie 3D: gpu3d/map_click.rs; z jednostkami → okno wyboru (controller/cityPick.ts, deps.openCityPanel), puste miasto → dziś nic (komentarz „An empty city opens its panel in the web”). Kamera okna zna otwarty panel: focusCity w camera.rs, city_panel_open().
- W przygotowaniu u innych działów: D3-43 (racje, wzrost), D3-44 (handel, religia, zamożność), D3-45 (porządek, zdrowie), D6-47 i D6-48 (pola miasta w stanie).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts openCityPanelForPlayer (7195-7238), applyCityPanelWorldView i jego przywracanie, hideCityPanelFull, wszystkie otwarcia i zamknięcia panelu (6645, 7245, 8501, 8572, 9704, 32390, 32424, 32438, 32607-32636), Escape, koniec tury przy otwartym panelu, przejście do następnego miasta; gra/src/ui/cityPanel.ts showCityPanel (12538) i cityUxFrame.

## GOAL
Gracz otwiera panel własnego miasta tak jak w web (klik miasta w oknie 3D, „Miasto” w oknie wyboru, lista lub wydarzenie, które go dziś otwiera w web) i widzi w nim prawdziwe dane silnika, a tam, gdzie silnik ich nie ma, jawne „brak danych”.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-panel.md, dwie części: (a) każda droga otwarcia i zamknięcia w web (plik:linia) → port (plik:linia) → ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA; (b) każda sekcja i wartość panelu → źródło w silniku (plik:linia) albo dokładna nazwa braku i pozycja, która go dostarczy (D3-43, 44, 45, D6-47, 48 lub nowy kandydat).
2. Panel montuje się w prawdziwym main.ts przez istniejące cityPanelWiring, z układem i stylami jak web. Klik pustego własnego miasta w oknie 3D i „Miasto” w oknie wyboru otwierają panel tego miasta.
3. ŻADNA wartość nie jest zmyślona: pole z listy gaps, pole bez źródła i wynik atrapy (k08cStubbed, k07bMissing) są pokazane jako „brak danych” (tekst z i18n) albo ich sekcja jest nieaktywna z wyjaśnieniem; nigdy 0, 100% ani wartość domyślna. Żaden delegat nie rzuca wyjątku na ekranie gracza. Test przechodzi po wszystkich liczbach w DOM panelu i pokazuje źródło każdej.
4. Przyciski, których rozkazów silnik nie zna (budowa, zakup, racje, podziały, okolica, przejęcie), są nieaktywne z wyjaśnieniem i niczego nie wysyłają. Lista brakujących komend w tabeli jako kandydaci.
5. Zamknięcie (przycisk, Escape z obu okien, klik poza panelem o ile robi to web, wybranie jednostki, nowa gra, wczytanie, bitwa, inne okna D2-43, D2-44, D2-45) jak w web; otwarty panel nie zostaje po zmianie sesji i nie przyjmuje spóźnionej odpowiedzi innego miasta ani innej sesji. Miasto utracone w trakcie: panel się zamyka.
6. Panel odświeża się po rozkazie z okna 3D i po końcu tury (zdarzenie D2-30), bez utraty przewinięcia i otwartej karty, bez podwójnych odczytów. Obce miasto nigdy nie otwiera panelu własnego.
7. Okno 3D wie, że panel jest otwarty i zamknięty, tą samą drogą, która już istnieje (focusCity / powrót kamery w camera.rs), jak web przesuwa i przywraca kamerę. Chowanie plakietek (D2-35) i strzałki pod bitwą (D2-40) są poza zakresem; opisz, z jakiego sygnału skorzystają.
8. Test od wejścia okna 3D (WindowInput, prawdziwy silnik, wspólny fixture z prawdziwą odpowiedzią get_city_panel) do DOM panelu w prawdziwym main.ts; czerwienieje po cofnięciu poprawki. Zrzuty z Chromium na prawdziwym main.ts obok panelu web z pinu, 1280x800 i 1920x1080, obejrzane i opisane.
9. Testy wcześniejszych tematów zielone, żaden nie usunięty ani osłabiony. Bramki zielone.
10. Przy okazji: w dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-F-20261223/tabela-klawisze.md numer input.js:38 zgodny z kodem.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/controller/** (nowy plik montażu, cityPanel*.ts, k0*Wiring.ts, cityPick.ts, cameraFocusPanels.ts, mapStateEvents.ts i testy), src-tauri/frontend-v2/src/ui/cityPanel/** oraz ui/cityUxFrame.ts i ui/cityPanelUxBridge.ts (tylko pokazanie braku danych, nieaktywne przyciski i dług K09B-D3; układ i style bez zmian), locales/pl/ i locales/en/ (jeden nowy plik ui-city-panel.ftl albo dopiski w ui-city*.ftl), src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, src-tauri/frontend-v2/tools/*.json (tylko wpisy, których wymaga npm run check dla zmienionych plików), src-tauri/src/gpu3d/{map_click.rs,city_pick.rs,state_event.rs}, najwyżej jeden nowy plik w src-tauri/src/gpu3d/, src-tauri/src/gpu3d/testdata/**, src-tauri/src/gpu3d/runtime.rs (tylko World::click, obsługa jego wyniku i testy), src-tauri/src/gpu3d/mod.rs (deklaracja modułu), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224/** i plik z kryterium 10.
NIE: rust-port/ (brak danych = kandydat, nie zmiana), camera.rs, scene.rs, lib.rs, renderer, pozostałe ui/**, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-panel-miasta, baza 795acdaae0a86a3c8cf0d3a9ee2bcf64d192efa1 (scalenie lokalne: wip 07abd09dbb215a19f0528b2f20fee32df01875bb i -fc D2-45 4a771d1d529f708a16dc2bf87e1811131ad645d1). Zakres liczony względem niej; temat wejdzie na wip po D2-45. Równolegle D2-48 (runtime.rs, state_event.rs, mapStateEvents.ts, main.ts) i D2-37 (input.js, camera.rs, runtime.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-main-pozycja i claude-wip/d2-klawisze-code. Zmiany w Rust jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Panel pełen liczb wygląda na gotowy, choć pochodzą z atrap NEUTRAL i MOCK. Zacznij od wypisania, skąd dziś każda sekcja bierze wartość; każda bez silnika ma na ekranie wyglądać inaczej niż prawdziwa. Test na ręcznie zbudowanym mieście nie dowodzi, że panel działa na odpowiedzi silnika.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-panel-miasta-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS na a4044b53c6. Powód rundy 2: D2-48 jest już na wip i koliduje z tym tematem w src-tauri/src/gpu3d/testdata/map-press.json; D2-37 wejdzie na wip przed nim.
NOWA BAZA: a528209c72eed9410f81b895aa135bd7ab1dcc2c (lokalne scalenie: wip 7bc9e0240506b6b6b728bf12d42578ceb67aeebb i -fc D2-37 0ed5c9d2b21f77657a2e2bcf4d4ec3622262796e). Zakres liczony względem niej, allowlista jak w rundzie 1. Runda od Obrony, potem Final Control.
Dodatkowe kryteria:
11. Gałąź stoi na nowej bazie, konflikt rozwiązany z zachowaniem obu stron i opisany; każdy przypadek z map-press.json obu tematów nadal jest w pliku i w obu testach (Rust i front).
12. Panel miasta a marsz (D2-48): panel otwarty w trakcie marszu, marsz zakończony pod otwartym panelem i jednostka wchodząca do miasta z otwartym panelem dają po dojściu jedno odświeżenie panelu z nowym garnizonem, bez podwójnego get_city_panel. Pokaż testem.
13. Klawisze (D2-37): nowe wiadomości codeDown i codeUp pod otwartym panelem działają tak samo jak dotychczasowe (kamera, strzałki, Escape). Numer linii input.js w tabela-klawisze.md (kryterium 10) zgodny z kodem po przebazowaniu.
14. Wszystkie bramki powtórzone na nowej bazie; testy D2-8, D2-30, D2-37, D2-43 do D2-48 zielone, żaden nie usunięty ani osłabiony. Wypisz próbne scalenie z claude-wip/d2-bitwa-mysz (D2-38).
15. Wyjaśnienia braków są napisane dla gracza, nie dla programisty: bez słów „silnik”, „DTO”, „rozkaz” i nazw pozycji, po polsku i angielsku, w stylu tekstu z D2-44 („… jeszcze nie ma w tej wersji gry”). Zrzuty zakładki budowy powtórzone po zmianie. Nazwy budynków jako identyfikator silnika („stolarnia”) zostają, opisz w tabeli, skąd weźmie się nazwa.

## DOPISEK, RUNDA 3/5 (2026-12-24): bramka harness:i18n
Po rundzie 2 wykryto, że npm run harness:i18n (krok frontend-v2.yml) jest czerwone na scaleniu tego tematu z wip: 7 wpisów K2 (hud-bottom-bar, city-section-title, city-build-list, city-build-list-rival, stock-resource-labels, stock-resource-k05a, stock-resource-building-card). Panel miasta sprawił, że main.ts osiąga moduły, które harness uznaje za niezamontowane. Bramki rund 1 i 2 tego kroku nie obejmowały.
Baza rundy: d334e0ba47331c56cbb7df55cf460a3b61ae2b47 (lokalne scalenie wip z -fc tego tematu 97f4de1fb). Gałąź claude-wip/d2-panel-miasta-r3. Start od Obrony, potem Final Control.
ALLOWLISTA rundy: src-tauri/frontend-v2/tools/dom-harness/{i18n-panels.mjs,i18n-panels-entry.ts,i18n-panels.exceptions.json,mutate-i18n-panels.mjs}, src-tauri/frontend-v2/src/controller/cityPanel*.ts, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/ui/** (tylko odświeżenie tekstu po zmianie języka, jeśli widok jest naprawdę pokazywany), testy tych plików, katalog runu.
Kryteria (PRAWDA/FAŁSZ):
16. Dla każdego z 7 wpisów ustalone na podstawie działania prawdziwego main.ts, czy gracz może dziś zobaczyć ten widok przez panel miasta. Widoczny: po zmianie języka przy otwartym panelu teksty zmieniają się (PL → EN → PL), wyjątek „stale” usunięty, appWiring ustawione. Niewidoczny (moduł tylko zaimportowany): harness opisuje to zgodnie z prawdą, z powodem, bez osłabiania reguły K2 dla innych widoków.
17. npm run harness:i18n, npm run typecheck:harness i npm run harness:i18n:mutate (dowód czerwieni) mają kod 0; liczba mutacji nie spada.
18. Pozostałe bramki frontu zielone: node --test (wszystkie), tsc, npm run check; harness:newgame i harness:mapa-duza w Chromium, jeśli środowisko pozwala, inaczej NIESPRAWDZONE z powodem. Przejrzany cały frontend-v2.yml i każdy inny workflow, który obejmuje zmienione pliki tego tematu: lista kroków z wynikiem albo powodem braku.
19. Próbne scalenie (git merge-tree) z claude-wip/d2-lista-dyplomacji i claude-wip/d2-nowa-gra-blad; po scaleniu z listą dyplomacji harness:i18n też ma być zielony (sprawdź w osobnym worktree).
