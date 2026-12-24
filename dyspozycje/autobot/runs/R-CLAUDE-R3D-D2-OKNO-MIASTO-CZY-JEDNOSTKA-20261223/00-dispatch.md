# DISPATCH R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223 (dział D2 OKNO, pozycja D2-43)
TEMAT: R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23, wysoki priorytet: po założeniu stolicy jednostki startowe stoją w mieście i nie da się ich zaznaczyć w oknie 3D (brak wykryty w D2-34, tabela-klik.md wiersz 39 i uwaga 2).

## KONTEKST
Klik mapy obsługuje gpu3d/map_click.rs (D2-34); klik własnego miasta z jednostkami, gdy nic nie jest zaznaczone, dziś nic nie robi. Okno wyboru jest przeniesione, ale nieużywane: frontend-v2/src/ui/cityUnitPick.ts (showCityUnitPick). Panele są w oknie main. Kanał Rust → main istnieje od D2-28: gpu3d/window_keys.rs (emit_to main), gpu3d/mod.rs Gpu3dHandle::take, frontend-v2/src/controller/mapWindowKeys.ts. Zaznaczenie jednostki z main: komenda select_unit, wzór w cameraFocusPanels.ts.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts:32372-32395 i 32605-32640 (klik i showCityUnitPick), 6660-6675, 6733-6750, 7160-7215, 9700-9710, 31226, 32050 (zamykanie i blokady), gra/src/ui/cityUnitPick.ts w całości.

## GOAL
Klik własnego miasta z jednostkami w oknie mapy 3D otwiera okno wyboru „miasto czy jednostka” jak w web, a wybór jednostki zaznacza ją w silniku i w obu oknach, także dla jednostek startowych w stolicy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-miasto-jednostka.md: każdy warunek otwarcia, pole danych okna, wybór, zamknięcie i blokada w web (plik:linia) → port (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA (czego brakuje i który dział to daje).
2. Okno pokazuje te same dane co web: nazwa i populacja miasta, etykieta jednostki lub stosu, procent zdrowia, ruch, liczba w stosie; wartości z silnika, bez wymyślonych zastępników. Brak danych = pole pominięte jak w web i wpis w tabeli.
3. Wybór jednostki zaznacza tę samą jednostkę stosu co web, a następny klik heksu wysyła marsz (test do stanu silnika).
4. Wybór miasta: panel miasta nie jest jeszcze montowany w main (D2-35). Kafel zostaje jak w web i woła jedno miejsce podpięcia openCityPanel; dopóki panelu nie ma, wybór zamyka okno bez skutku ubocznego, a raport i tabela mówią to wprost.
5. Zamknięcie jak w web: Esc, Anuluj, ponowny klik mapy, zmiana sesji lub koniec tury. Esc zamyka tylko to okno i nie kasuje zaznaczenia. Klawisze 1/2 jak w web.
6. Gdy okno wyboru jest otwarte, mapa blokuje to samo co web (hover, klik, spacja; N według web), także dla klawiszy i kliknięć w oknie 3D.
7. Klik puszczony po zmianie sesji lub stanu nie otwiera okna z nieaktualnymi danymi i nie zaznacza jednostki, której już nie ma w mieście (test).
8. Okno wyboru pojawia się w main, a klik był w oknie 3D: opisz, jak gracz je zobaczy (fokus lub wysunięcie okna main) i zrób to najprostszą istniejącą drogą Tauri; działanie natywne NIE_ZMIERZONO.
9. Testy od zdarzenia DOM (input.js, wspólny fixture) przez Rust do zdarzenia dla main i od zdarzenia przez prawdziwy main.ts do komendy silnika. Wygląd okna sprawdzony w Chromium zrzutem obok web. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{map_click.rs,window_keys.rs,mod.rs,runtime.rs} (małe podpięcia; wolno dodać jeden nowy plik na zdarzenie wyboru), src-tauri/src/gpu3d/testdata/**, src-tauri/capabilities/** (tylko jeśli konieczne), src-tauri/frontend-v2/src/controller/** (nowy moduł z testami, małe podpięcia w istniejących), src-tauri/frontend-v2/src/main.ts (podpięcie), src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223/**.
frontend-v2/src/ui/cityUnitPick.ts: bez zmian treści (1:1 z web); jeśli okaże się niezgodny z web, zgłoś.
NIE: scene.rs, present.rs, battle.rs, camera.rs, renderer, engine, .github/, gra/. Brakujące dane lub komenda silnika: BRAK ŹRÓDŁA, nie buduj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-miasto-jednostka, baza c99cd7510e60340022e24fa50f307e8f805f5793 (rust-port-wip/claude-d2-klik-lewy-fc: D2-34 na D2-28, czeka na scalenie do wip). Zakres liczony względem tej bazy. Równolegle D2-5 (present.rs, runtime.rs World::render) i D2-6 (nowy plik testów, jedna linia mod.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-gpu-skalowanie i claude-wip/d2-wyciek-resize.
D2-30 (osobny temat) doda ogólne zdarzenie o zmianie stanu do main: nie rób go tutaj.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam woła showCityUnitPick lub select_unit, nie dowodzi, że klik w miasto tam prowadzi. Najważniejszy przypadek to gracz tuż po założeniu stolicy: sprawdź go całą drogą, nie na sztucznym stanie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-miasto-jednostka-fc → integracja orkiestratora.
