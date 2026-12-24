# DISPATCH R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224 (dział D2 OKNO, pozycja D2-37)
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Pozycja 37 rejestru D2, uwaga z Final Control D2-29: web w bitwie czyta położenie klawisza (KeyboardEvent.code), a okno 3D dostaje tylko znak (key). Przy innym układzie klawiatury (AZERTY, cyrylica) i przy AltGr te same klawisze działają inaczej niż w web.

## KONTEKST
public/map3d/input.js wysyła keyDown i keyUp z samym key (code mają dziś tylko klawisze gry, strzałki w kopii dla main i battleKey). Odbiór: WindowInput w gpu3d/camera.rs; zapamiętywanie trzymanych klawiszy w pętli i w bitwie: D2-27; kamera bitwy: gpu3d/battle_camera.rs, battle.rs, runtime.rs (D2-29); klawisze V, H, P: siege_lead.rs (D2-8).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts wszystkie keydown i keyup bitwy (co czyta code, a co key, modyfikatory, pola tekstowe, reakcja na blur) oraz gra/src/render/camera.ts (klawisze mapy: key czy code).

## GOAL
Klawisze kamery i sterowania w bitwie okna 3D działają na tym samym fizycznym klawiszu co w web, przy każdym układzie klawiatury, a klawisze mapy zachowują się jak dotąd.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-code.md: każdy klawisz bitwy i mapy → web (plik:linia, key czy code, modyfikatory) → port przed i po (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Bitwa czyta code tam, gdzie web; mapa czyta key tam, gdzie web. Przykłady w teście: QWERTY, AZERTY, układ cyrylicki, AltGr, Caps Lock, Shift.
3. Puszczenie klawisza zdejmuje dokładnie ten klawisz, który był wciśnięty, także gdy znak się zmienił w trakcie (puszczony Shift, zmiana układu), po blur i przy wejściu do bitwy i wyjściu z niej z trzymanym klawiszem; żaden klawisz nie zostaje „wciśnięty”.
4. Zdarzenie bez code (puste pole) działa jak dotąd według key; stary kształt wiadomości nadal jest przyjmowany.
5. Klawisze V, H, P, klawisze gry dla main (N, spacja, Escape, 1, 2, Enter) i strzałki okna wyboru bez zmian w działaniu; żaden klawisz nie działa podwójnie.
6. Test od prawdziwego input.js (zdarzenie DOM) do prawdziwego odbioru w Rust przez wspólny fixture w testdata, na kamerze bitwy i na kamerze mapy; czerwienieje po cofnięciu poprawki. Zachowanie web potwierdzone w Chromium na module z pinu, o ile da się go uruchomić osobno. Bramki zielone; testy D2-10, D2-26, D2-27, D2-28, D2-29 i D2-8 nie usunięte ani nie osłabione.

## ALLOWLISTA
src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/*.test.mjs, src-tauri/src/gpu3d/{camera.rs,battle_camera.rs,battle.rs,window_keys.rs,siege_lead.rs (tylko odczyt klawisza)}, src-tauri/src/gpu3d/runtime.rs (tylko droga klawiszy i testy), src-tauri/src/gpu3d/siege_tests.rs (tylko testy klawiszy), src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224/**.
NIE: scene.rs, map_click.rs, state_event.rs, main.ts, controller/, lib.rs, renderer, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klawisze-code, baza 7f3213f3936c60c4be5c80b360cd0e0380c10378 (wip). Zakres liczony względem niej. Równolegle D2-45 (camera.rs nowy wariant WindowInput, siege_lead.rs, runtime.rs) i D2-48 (runtime.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-bitwa-panele i claude-wip/d2-main-pozycja. Zmiany w runtime.rs i camera.rs jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Fixture z ręcznie wpisanym code, którego input.js nie wysyła, niczego nie dowodzi: dane dla Rust mają pochodzić z prawdziwego toWindowInput na zdarzeniach z key i code takimi, jakie daje przeglądarka dla danego układu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klawisze-code-fc → integracja orkiestratora.
