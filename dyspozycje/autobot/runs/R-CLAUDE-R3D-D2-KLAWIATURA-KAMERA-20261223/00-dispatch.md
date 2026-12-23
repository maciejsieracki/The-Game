# DISPATCH R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223 (dział D2 OKNO, pozycja D2-10)
TEMAT: R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md D2 poz. 10) i jego potwierdzenie z 2026-12-23, że camera.rs, input.js, mod.rs i battle.rs są wolne; D2-2 zamknięte przez FC.

## KONTEKST
Kamera okna 3D ma już kontroler i wejście (tematy KAMERA-A/B/C, KAMERA-LIMITY): src-tauri/src/gpu3d/camera.rs, frontend-v2/public/map3d/input.js, CameraController w rust-port/renderer. Część skrótów prawdopodobnie działa, więc najpierw ustal faktyczne luki.

## NAJPIERW
Stan PRZED: gpu3d --lib i src/map3d/map3dInput.test.mjs. Potem web, pin 07d2fbd72 (tylko git show): WSZYSTKIE klawisze wpływające na kamerę (gra/src/render/camera.ts oraz obsługa klawiszy w main.ts i innych plikach gra/src), wraz z: modyfikatorami (Shift, Ctrl, Alt, Meta), powtarzaniem klawisza, prędkością i zależnością od odległości i czasu klatki, kilkoma klawiszami naraz, blokadą przy polu tekstowym, otwartym panelu, menu lub bitwie, zwolnieniem klawiszy po utracie fokusu.

## GOAL
Każdy skrót klawiszowy kamery z webu działa w oknie 3D tak samo, a port nie ma skrótów kamery, których web nie ma.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela runs/<ID>/tabela-klawisze.md: klawisz lub warunek → web (plik:linia) → port (plik:linia) → zgodne / różnica / nie dotyczy.
2. Każda różnica w allowliście poprawiona i pokryta testem na drodze zdarzenie DOM (input.js) → WindowInput → ruch kamery, z wartością liczbową policzoną ze wzoru web.
3. Nowe testy czerwienieją po cofnięciu poprawki.
4. Jeśli różnic nie ma: brak zmian produkcyjnych, raport z tabelą; brakujące testy zgodnych skrótów wolno dopisać.
5. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/camera.rs, src-tauri/src/gpu3d/mod.rs, src-tauri/src/gpu3d/battle.rs (tylko filtr wejścia kamery), src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, src-tauri/src/gpu3d/testdata/map3d-input.json i jego generator, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223/**.
NIE: runtime.rs, scene.rs, move_anim.rs (zajęte: PIXELRATIO, MARSZ-ANIM), rust-port/renderer (D1), engine, reszta frontu, gra/. Różnicę wymagającą tych plików opisz jako kandydata, nie poprawiaj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klawiatura-kamera, baza 5e3de6b445a0234a49387f7c7c8d87546920549c (wip). D2-2 (a7c2848f0, rust-port-wip/claude-d2-kamera-podazanie-fc) dodaje w camera.rs MarchPoint i focus_march_start, a jeszcze nie jest w bazie: nie powielaj i sprawdź próbne scalenie z tą gałęzią.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który woła CameraController wprost, nie dowodzi, że klawisz działa: droga zaczyna się od zdarzenia klawiatury w input.js. „Zgodne” w tabeli wymaga linii po obu stronach.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji; działanie w natywnym oknie wpisz jako NIE_ZMIERZONO. Decyzja produktowa: DECISION_REQUIRED.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klawiatura-kamera-fc → integracja orkiestratora.
