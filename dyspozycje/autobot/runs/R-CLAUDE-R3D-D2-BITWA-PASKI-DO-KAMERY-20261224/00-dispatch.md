# DISPATCH R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224 (dział D2 OKNO, pozycja D2-39)
TEMAT: R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Uwaga z D2-29: w web paski nad jednostkami w bitwie co klatkę obracają się do kamery. Renderer ma do tego gotową funkcję, ale okno 3D jej nie wywołuje, więc po obrocie lub przesunięciu kamery paski stoją pod złym kątem.

## KONTEKST
- Renderer: rust-port/renderer/src/battle/dynamics.rs:1065-1190 (billboard, billboard_all), battle/units.rs:304 (grupa pasków).
- Okno: src-tauri/src/gpu3d/battle.rs (scena bitwy i rysowanie), battle_camera.rs (kamera, tick_battle_camera), runtime.rs (klatka bitwy).

## NAJPIERW
Stan PRZED: gpu3d --lib. Web, pin 07d2fbd72 (tylko git show), gra/src/battle/battleScene.ts: :9245-9300 (pętla: faza rozstawiania, zwykła, przyspieszenie _runFastForward, które nie obraca pasków), hpBarGroup i miejsca, gdzie powstaje. Ustal, kiedy klatka bitwy w oknie jest rysowana ponownie, a kiedy brana z pamięci.

## GOAL
Paski nad jednostkami w bitwie są zawsze zwrócone do kamery bitwy tak jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-paski.md: każdy moment z web (rozstawianie, walka, pauza, przyspieszenie, śmierć jednostki, zanikanie, koniec bitwy) → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Po każdym ruchu kamery (klawisze, przeciąganie, kółko, zoom z klawiatury) i po ruchu jednostki paski w narysowanej klatce mają obrót równy web; liczby pochodzą z prawdziwego lookAt z three r169 na danych z pinu, nie z Rust.
3. Martwe jednostki: jak w web. Kolejność względem ruchu kamery w klatce jak w web (najpierw kamera, potem paski).
4. Klatka bez ruchu kamery i bez zmiany stanu nadal niczego nie rysuje ponownie; podaj koszt obrotu pasków na klatkę przy największej bitwie z testów (CPU, opisane jako takie).
5. Test na prawdziwym World i prawdziwej klatce bitwy (macierz paska lub obraz offscreen), czerwony po usunięciu wywołania i po zamianie kolejności z kamerą.
6. Bramki zielone; istniejących testów nie usunięto ani nie osłabiono.

## ALLOWLISTA
src-tauri/src/gpu3d/{battle.rs,battle_camera.rs,siege_lead.rs (tylko jeśli konieczne),siege_tests.rs}, src-tauri/src/gpu3d/runtime.rs (tylko klatka bitwy i testy), src-tauri/src/gpu3d/testdata/**, rust-port/renderer/src/battle/dynamics.rs (tylko jeśli billboard_all nie pasuje do pinu; wtedy bramki renderera: test, clippy, fmt i cargo test --features gpu --no-run), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224/**.
NIE: scene.rs, present.rs, camera.rs, mod.rs, lib.rs, frontend-v2, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-paski, baza c8e1fe5c575a9ecf9c17e0321497206685db6248 (scalenie lokalne: wip 153675519d5191cd011aeee2e3cff9f1e548ea0e oraz -fc D2-52A 1fadab8a92 i -fc D2-60 2a497e5594). Zakres liczony względem niej. Równolegle D2-40 (camera.rs, battle_camera.rs) i D2-35+56 (claude-wip/d2-mapa-ui: scene.rs, runtime.rs, mod.rs): wypisz próbne scalenie (git merge-tree). Dział D1 zmienia składanie listy rysowania w runtime.rs, więc zmiany tam jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test samej funkcji billboard_all nie dowodzi, że okno jej używa. Dowodem jest klatka z okna po ruchu kamery.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Zmiana we frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check i kroki frontend-v2.yml podane niżej. git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PASKI-DO-KAMERY-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-paski-fc → integracja orkiestratora.
