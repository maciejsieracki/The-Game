# DISPATCH R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224 (dział D2 OKNO, pozycja D2-60)
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
1. Uwaga z Final Control D2-37: gdy fokus ma okno main, kamera bitwy w oknie 3D nadal czyta znak (key), a web czyta położenie klawisza (code).
2. Uwaga z D2-38 i zasada właściciela „jak w web”: przeciąganie zaczęte na mapie web przesuwa dalej pod otwartą bitwą; port je kończy.

## KONTEKST
- controller/cameraKeys.ts wysyła tylko key dla w, a, s, d i strzałek; Rust przyjmuje od main tylko klawisze z listy PAN_KEYS (gpu3d/camera.rs, accept_input w gpu3d/mod.rs). Okno 3D wysyła od D2-37 codeDown i codeUp (public/map3d/input.js, testdata/key-layouts.json, gen-key-layouts.cjs).
- Klawisze gry z main: controller/mapWindowKeys.ts, window_keys.rs (D2-26, D2-28); klawisze bitwy V, H, P: siege_lead.rs (D2-8).
- Mysz: battle_camera.rs, runtime.rs (map_input i miejsce kończące przeciąganie mapy przy otwartej bitwie, D2-38, tabela-mysz.md), map_click.rs (ClickTracker).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts:10828-10919 (_setPanKey, isEditableTarget, V, H, P), gra/src/render/camera.ts:222-231 i :278-281, obsługa mousedown, mousemove i mouseup mapy pod otwartą bitwą (dlaczego przeciąganie trwa, kiedy się kończy, co dzieje się z kamerą mapy po bitwie).

## GOAL
Klawisze kamery bitwy działają na tym samym fizycznym klawiszu co w web także wtedy, gdy fokus ma okno main, a przeciąganie zaczęte na mapie zachowuje się pod bitwą tak jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-code-main.md: każdy klawisz wysyłany z main (kamera, gra, bitwa) → web (plik:linia, key czy code) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA; osobna część dla przeciągania mapy pod bitwą.
2. main wysyła key i code; w bitwie decyduje code, na mapie key, dla QWERTY, AZERTY, cyrylicy, Dvorak i AltGr (wspólny fixture key-layouts.json, rozszerzony o drogę z main). Klawisz, który na danym układzie ma dla mapy inny znak niż w, a, s, d, dochodzi do bitwy.
3. V, H i P przy fokusie w main: ustal, czy web je wtedy obsługuje (jedna strona), i zrób tak samo; żaden klawisz nie działa podwójnie ani jednocześnie w main i w bitwie inaczej niż w web.
4. Pola tekstowe w main nie sterują kamerą; klawisz wciśnięty w jednym oknie i puszczony w drugim nie zostaje wciśnięty; blur, zmiana sesji, wejście do bitwy i wyjście z niej jak dotąd.
5. Lista przyjmowana od main pozostaje zamknięta: Rust odrzuca nieznane klawisze, inne rodzaje wejścia i inne okna; test pokazuje odrzucenie.
6. Przeciąganie zaczęte na mapie przesuwa kamerę mapy dalej pod otwartą bitwą i kończy się puszczeniem przycisku, jak w web; przycisk nigdy nie zostaje wciśnięty (puszczenie poza oknem, pointercancel, blur jak dotąd); kamera bitwy nie rusza się od tego gestu; po bitwie kamera mapy jest tam, gdzie byłaby w web. Wiersz w tabela-mysz.md (D2-38) zaktualizowany.
7. Test od zdarzenia DOM w prawdziwym main.ts (attachCameraKeys) i w prawdziwym input.js do kamery bitwy i mapy w Rust przez wspólny fixture; czerwienieje po cofnięciu każdej z dwóch zmian. Bramki zielone; testy D2-10, D2-26 do D2-29, D2-37, D2-38 i D2-55 nie usunięte ani nie osłabione (zmienione tylko oczekiwania dotyczące przeciągania mapy pod bitwą, z uzasadnieniem).

## ALLOWLISTA
src-tauri/frontend-v2/src/controller/{cameraKeys.ts,mapWindowKeys.ts} i ich testy, src-tauri/frontend-v2/src/main.cameraKeys.test.mjs, src-tauri/frontend-v2/public/map3d/input.js (tylko jeśli jest konieczne), src-tauri/frontend-v2/src/map3d/*.test.mjs, src-tauri/src/gpu3d/{camera.rs,mod.rs (tylko accept_input i jego testy),window_keys.rs,battle_camera.rs,battle.rs,map_click.rs,siege_lead.rs (tylko odczyt klawisza),siege_tests.rs}, src-tauri/src/gpu3d/runtime.rs (tylko droga wejścia i testy), src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224/** i tabela-mysz.md w runie D2-38.
NIE: main.ts, scene.rs, present.rs, state_event.rs, lib.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-code-main, baza 3bee9de9c404feb78b447fc2ab49f49ffa73ce24 (scalenie lokalne: wip 8889acfd5892363098b74b6a5f4b16c0477d356a i -fc D2-55 r3 03490544b77aa7f8fbc08b1f22423e29b7e4f23b). Zakres liczony względem niej; temat wejdzie na wip po D2-55. Równolegle D2-52A (mod.rs, runtime.rs, siege_lead.rs, siege_tests.rs): wypisz próbne scalenie (git merge-tree) z claude-wip/d2-warstwa-a. Dział D1 zmienia w tym czasie składanie listy rysowania w runtime.rs, więc zmiany tam jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Dane dla Rust mają pochodzić z prawdziwych modułów main i input.js na zdarzeniach takich, jakie daje przeglądarka dla danego układu, a nie z ręcznie wpisanych wiadomości.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-code-main-fc → integracja orkiestratora.
