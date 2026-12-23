# DISPATCH R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223 (dział D2 OKNO, pozycja D2-29)
TEMAT: R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 (D2 poz. 29), kandydat 4 z FC tematu R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223; zwolnione miejsce po D2-4. Idzie przed D2-28, bo D2-28 opiera się na trwającym D2-26.

## KONTEKST
Kamera bitwy w porcie (BattleCamera w rust-port/renderer/src/battle/field.rs, używana w gpu3d/battle.rs) stoi nieruchomo. Web, battle/battleScene.ts @07d2fbd72: przesuw WASD i strzałkami (_setPanKey, _tickCameraPanKeys, 14 px na klatkę, _clampCamTarget), zoom + = - _ Add Subtract (_onKeyZoom, ×0,88 i ÷0,88), wygładzanie zoomu (_tickZoom, 0,18 na klatkę).

## NAJPIERW
Stan PRZED: gpu3d --lib. Pełna lista klawiszy bitwy w web z podziałem: kamera (ten temat) i pozostałe (np. V, pauza, Esc; tylko wypisz). Ustal limity camDistMin/camDistMax, stan początkowy, zachowanie przy resize, w fazie rozstawienia, w polu tekstowym oraz co dzieje się z wciśniętymi klawiszami przy otwarciu i zamknięciu bitwy.

## GOAL
W oknie bitwy 3D klawisze przesuwu i zoomu ruszają kamerą bitwy dokładnie jak w web, a mapa świata wtedy stoi.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-kamera-bitwy.md: klawisz lub warunek → web (plik:linia) → port (plik:linia) → zgodne / różnica / brak źródła.
2. Każdy klawisz kamery działa na drodze WindowInput → route_cmd → klatka bitwy; testy z wartościami liczbowymi policzonymi ze wzorów web (przesuw jednej klatki, skos, granice pola, krok zoomu, kilka klatek wygładzania, limity zoomu).
3. Prędkość: zachowanie web „na klatkę” odwzorowane; różnica częstotliwości klatek okna i przeglądarki opisana i pokryta testem albo jawnie zgłoszona.
4. Kamera świata nie rusza się w trakcie bitwy, a po bitwie stoi tam, gdzie przed nią (test).
5. Zmiana kamery bitwy wymusza nową klatkę także wtedy, gdy animacja bitwy stoi; bez ruchu kamery okno nie renderuje bez potrzeby (test).
6. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
nowy plik src-tauri/src/gpu3d/battle_camera.rs, src-tauri/src/gpu3d/battle.rs, src-tauri/src/gpu3d/runtime.rs (tylko podpięcie wejścia i klatki bitwy), src-tauri/src/gpu3d/mod.rs (tylko deklaracja modułu), rust-port/renderer/src/battle/field.rs wyłącznie wtedy, gdy BattleCamera nie da się przestawić publicznym API: małe dodane metody z testem, bez zmiany istniejących, wypisane w raporcie dla działu D1; dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223/**.
NIE: camera.rs, scene.rs, move_anim.rs, front, engine, reszta renderera, gra/. Kółko i mysz w bitwie, prędkość V i dane walki (D2-8): tylko wypisz jako kandydatów.

## IZOLACJA
Worktree i gałąź claude-wip/d2-kamera-bitwy, baza e81046337a7db2594f1de20942b8f86981bbd22f (wip). Równolegle D2-27 zmienia world_input_allowed w battle.rs i jego testy, a D2-26 mod.rs i camera.rs: logikę trzymaj w nowym pliku, w istniejących tylko małe wywołania.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; przy zmianie field.rs także testy i clippy rust-port/renderer dla modułu battle; git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Oczekiwane wartości w testach licz ze wzoru web zapisanego osobno w teście, nie z funkcji portu. Zmiana pola kamery bez nowej klatki nie dowodzi, że gracz cokolwiek zobaczy.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-kamera-bitwy-fc → integracja orkiestratora.
