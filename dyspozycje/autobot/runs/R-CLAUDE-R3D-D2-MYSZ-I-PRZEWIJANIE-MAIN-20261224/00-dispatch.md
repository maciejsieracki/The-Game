# DISPATCH R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224 (dział D2 OKNO, pozycje D2-63 i D2-64)
TEMAT: R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Dwie różnice względem web znalezione w D2-60: (63) przeciąganie mapy kończy dopiero puszczenie ostatniego przycisku myszy, w web dowolnego; (64) w bitwie klawisze kamery przewijają też panel okna main, które ma fokus, w web nie.

## KONTEKST
- Web (pin 07d2fbd72, tylko git show): gra/src/render/camera.ts:160-208 i :225-233 (mousedown na canvas, mouseup na window, każdy przycisk), gra/src/battle/battleScene.ts:3521-3529 (pointerdown, pointerup, _onPanUp), :10798-10838 (_onKeyZoom i _setPanKey z preventDefault, pola tekstowe pominięte). Klik: main.ts:32352 (mouseup na canvas).
- Port: src-tauri/frontend-v2/public/map3d/input.js (pointerdown i pointerup; przeglądarka przy kilku wciśniętych przyciskach wysyła pointerdown tylko za pierwszy i pointerup tylko za ostatni, pozostałe zmiany idą jako pointermove z polem buttons), src-tauri/src/gpu3d/camera.rs (MouseDown, MouseRelease, MouseUp), battle_camera.rs, map_click.rs, src-tauri/frontend-v2/src/controller/cameraKeys.ts (dziś świadomie bez preventDefault, bo main nie wie o bitwie), main.ts, panele bitwy z D2-52A (skąd front może wiedzieć, że bitwa jest na ekranie).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Ustal w web: co robi każde wciśnięcie i puszczenie przy dwóch i trzech przyciskach osobno na mapie (mouse) i w bitwie (pointer) oraz co z klikiem heksu; czy sama mapa bez bitwy (camera.ts:222) blokuje przewijanie (wygląda na to, że nie: wtedy w porcie też nie). Ustal, czy main ma już wiarygodną informację, że bitwa jest na ekranie; jeśli nie, użyj najmniejszego istniejącego kanału i opisz wybór.

## GOAL
Mysz z kilkoma przyciskami i klawisze kamery w bitwie zachowują się jak w web: puszczenie dowolnego przycisku kończy przeciąganie mapy, a klawisze kamery bitwy nie przewijają okna main.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-web.md: sekwencje przycisków (L, P, środkowy; jeden, dwa, trzy naraz; różna kolejność puszczania) × mapa i bitwa oraz klawisze (strzałki, WASD, + - i odmiany) × bitwa jest/nie ma × pole tekstowe → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Na mapie puszczenie dowolnego przycisku kończy przeciąganie, a dalszy ruch myszy z innym wciśniętym przyciskiem mapy nie przesuwa. Bitwa zachowuje się dokładnie jak web dla zdarzeń pointer.
3. Klik heksu, próg przeciągania i pointercancel działają jak dotąd; jedno fizyczne puszczenie daje najwyżej jeden klik.
4. W bitwie strzałki, WASD oraz + i - wciśnięte w main mają zablokowaną akcję domyślną jak w web (keydown i keyup tam, gdzie web); w polu tekstowym jak w web; bez bitwy przewijanie jak dotąd. Panel miasta i jego strzałki (D2-40) działają bez zmian.
5. Informacja o bitwie gaśnie po końcu bitwy, wczytaniu gry i nowej grze; test na każdy z tych przypadków.
6. Test myszy oparty na prawdziwych zdarzeniach Chromium (Playwright, kilka przycisków) lub fixture z nich nagranym przez generator, przez prawdziwy input.js do Rust; test klawiszy przez prawdziwy main.ts. Czerwienieją po cofnięciu zmian. Istniejące testy nie usunięte ani nie osłabione.
7. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/*.test.mjs, src-tauri/frontend-v2/src/controller/cameraKeys.ts i jego testy, src-tauri/frontend-v2/src/main.ts (tylko przekazanie informacji o bitwie do attachCameraKeys), src-tauri/frontend-v2/src/main.*.test.mjs, moduł controller z D2-52A niosący stan bitwy (tylko odczyt tej informacji) i jego testy, src-tauri/src/gpu3d/{camera.rs,battle_camera.rs,map_click.rs,window_keys.rs}, src-tauri/src/gpu3d/runtime.rs i mod.rs (tylko droga wejścia, ewentualny sygnał o bitwie i testy), src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224/**.
NIE: scene.rs, present.rs, battle.rs, siege_lead.rs, lib.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-mysz-przewijanie, baza 78b1f39d8ea52885bafd843fcd1ba2a20acd0197 (scalenie lokalne: wip cd894f5ab205069e85ee81451c7242c2aedd9bb8 oraz niescalone D2-52A 1fadab8a92, D2-60 2a497e5594, D2-40 2344f0e7db). Zakres liczony względem niej. Równolegle D2-39 (claude-wip/d2-paski: battle.rs, battle_camera.rs, runtime.rs) i D2-35+56 (claude-wip/d2-mapa-ui: main.ts, scene.rs, runtime.rs, mod.rs): wypisz próbne scalenie (git merge-tree). Zmiany w main.ts, runtime.rs i mod.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Sztuczna para pointerdown/pointerup dla każdego przycisku nie dowodzi niczego: przeglądarka tak nie robi. Kolejność i pole buttons mają pochodzić z prawdziwej przeglądarki. Sprawdzenie, że preventDefault zostało wywołane, ma dotyczyć zdarzenia przechodzącego przez prawdziwy main.ts przy trwającej i przy nietrwającej bitwie.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-mysz-przewijanie-fc → integracja orkiestratora.
