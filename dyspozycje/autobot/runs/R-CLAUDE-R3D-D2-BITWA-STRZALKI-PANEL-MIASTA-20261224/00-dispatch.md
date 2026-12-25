# DISPATCH R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224 (dział D2 OKNO, pozycja D2-40)
TEMAT: R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Uwaga z D2-29: gdy pod bitwą otwarty jest panel miasta, w web strzałki lewo/prawo przełączają miasto i nie dochodzą do kamery bitwy. W porcie poruszają kamerę bitwy.

## KONTEKST
- Web: gra/src/ui/cityUxFrame.ts:119-150 (bindCityUxNavKeys: document, capture, stopImmediatePropagation; ← → oraz , . także po code Comma i Period), gra/src/ui/cityPanel.ts:10745-10774 (switchCity), gra/src/battle/battleScene.ts:10828-10850 (_setPanKey). Wszystko pin 07d2fbd72, tylko git show.
- Port: src-tauri/src/gpu3d/camera.rs:463-475 (city_panel_open, city_panel_takes: dziś tylko kamera mapy), battle_camera.rs (key, pan_key_code), runtime.rs (map_input), window_keys.rs i controller/mapWindowKeys.ts (klawisze panelu miasta z okna 3D, D2-55), controller/cameraKeys.ts (droga z main, D2-60), testdata/city-panel-keys.json i main-keys.json.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Ustal w web: czy panel miasta może być otwarty podczas bitwy i co go wtedy zamyka; czy keyup strzałki dochodzi do kamery bitwy (nasłuch jest tylko na keydown); co dzieje się z polem tekstowym.

## GOAL
Panel miasta otwarty pod bitwą zabiera strzałki lewo/prawo kamerze bitwy tak jak w web, niezależnie od tego, które okno ma fokus.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-strzalki.md: każdy klawisz (← → ↑ ↓, W A S D, przecinek, kropka, + -) × fokus (main, okno 3D) × panel (otwarty, zamknięty) × bitwa (jest, nie ma) → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Bitwa i otwarty panel: ← i → przełączają miasto raz (nie dwa razy) i nie ruszają kamery bitwy ani mapy; ↑ ↓, WASD i zoom działają na kamerę bitwy.
3. Strzałka trzymana w chwili otwarcia lub zamknięcia panelu, startu lub końca bitwy: zachowanie jak w web; żaden klawisz nie zostaje wciśnięty.
4. Jedna wspólna reguła „panel zabiera klawisz” dla obu kamer (publiczna metoda w camera.rs), bez drugiej kopii listy klawiszy.
5. Test od zdarzenia DOM w prawdziwym main.ts i prawdziwym input.js przez wspólny fixture do kamery bitwy w Rust; czerwienieje po cofnięciu zmiany. Istniejące testy D2-29, D2-37, D2-55 i D2-60 nie usunięte ani nie osłabione.
6. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{camera.rs,battle_camera.rs,battle.rs,window_keys.rs}, src-tauri/src/gpu3d/runtime.rs (tylko droga wejścia i testy), src-tauri/src/gpu3d/mod.rs (tylko testy), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/src/controller/{mapWindowKeys.ts,cameraKeys.ts} (tylko jeśli konieczne) i ich testy, src-tauri/frontend-v2/src/main.*.test.mjs, src-tauri/frontend-v2/src/map3d/*.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224/**.
NIE: main.ts, input.js, scene.rs, present.rs, siege_lead.rs, lib.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-strzalki-panel, baza c8e1fe5c575a9ecf9c17e0321497206685db6248 (scalenie lokalne: wip 153675519d5191cd011aeee2e3cff9f1e548ea0e oraz -fc D2-52A 1fadab8a92 i -fc D2-60 2a497e5594). Zakres liczony względem niej. Równolegle D2-39 (claude-wip/d2-paski: battle.rs, battle_camera.rs, runtime.rs) i D2-35+56 (claude-wip/d2-mapa-ui: main.ts, scene.rs, runtime.rs, mod.rs): wypisz próbne scalenie (git merge-tree). Dział D1 zmienia składanie listy rysowania w runtime.rs, więc zmiany tam jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wiadomości dla Rust mają pochodzić z prawdziwych modułów main i input.js, nie z ręcznie wpisanych danych. Test bez otwartej bitwy albo bez otwartego panelu niczego tu nie dowodzi.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Zmiana we frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-STRZALKI-PANEL-MIASTA-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-strzalki-panel-fc → integracja orkiestratora.
