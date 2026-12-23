# DISPATCH R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223 (dział D2 OKNO, pozycja D2-3)
TEMAT: R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja orkiestratora z 2026-12-23 (startować mimo spodziewanych konfliktów w runtime.rs i scene.rs, najpierw D2-3), zwolnione miejsce po D2-7.

## KONTEKST
Okno 3D ma zaznaczenie i podgląd trasy (tematy ZAZNACZENIE-3D i ZAZNACZENIE-B) oraz animację ruchu po ścieżce z silnika (RUCH-SCIEZKA, last_player_move). D2-2 dodał skok kamery przy rozkazie marszu. Nie sprawdzono, co dzieje się z zaznaczeniem i trasą w trakcie i po ruchu.

## NAJPIERW
Stan PRZED: gpu3d --lib. Potem web, pin 07d2fbd72 (tylko git show): wszystkie wywołania unitRenderer.clearPathRoute w gra/src/main.ts (m.in. ok. 7101, 7247, 9713, 17931, 18006, 25950, 26016, 31072-31209, 31425, 32275-32311, 33457, 36273) oraz to, co dzieje się z zaznaczeniem, pierścieniem zaznaczenia, zasięgiem ruchu i ataku oraz trasą: przy wydaniu rozkazu, w trakcie animacji, na jej końcu, gdy zostały punkty ruchu, gdy się skończyły, po walce, po śmierci jednostki, po zajęciu miasta, po odznaczeniu.

## GOAL
Podczas i po ruchu jednostki gracza okno 3D pokazuje zaznaczenie, zasięg i trasę dokładnie tak jak web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-zaznaczenie-ruch.md: sytuacja → zaznaczenie / pierścień / zasięg / trasa w web (plik:linia) → port (plik:linia) → zgodne / różnica / brak źródła w porcie.
2. Każda różnica możliwa do naprawy w allowliście poprawiona i pokryta testem przez pętlę okna i prawdziwe komendy silnika.
3. Nowe testy czerwienieją po cofnięciu poprawki.
4. Dźwięk: sprawdź, czy frontend-v2 ma odtwarzanie dźwięku; jeśli nie, wpisz „nie dotyczy” z dowodem, bez kodu.
5. Sytuacje bez źródła w porcie wypisane, bez kodu. Skok do następnej armii to osobny temat D2-25, a wykrywanie rozkazu po seq to D2-24: nie wykonuj ich tutaj.
6. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/runtime.rs, src-tauri/src/gpu3d/scene.rs (bez przebudowy object_batches_with_units, którą zmienia dział D1), src-tauri/src/gpu3d/mod.rs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223/**.
NIE: move_anim.rs (MARSZ-ANIM), camera.rs, resize i pixel ratio (PIXELRATIO), renderer, engine, front, gra/. Różnica wymagająca tych plików: kandydat w raporcie.

## IZOLACJA
Worktree i gałąź claude-wip/d2-zaznaczenie-cel, baza 15998fa0c186ecb56f5eb542b6bc06bce2c51357 (wip). PIXELRATIO zmienia runtime.rs i scene.rs, D1-22 zmienia scene.rs: trzymaj zmiany małe i lokalne, bez przenoszenia i formatowania cudzego kodu.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sprawdza tylko pole stanu, nie dowodzi, co widać: asercja ma dotyczyć partii rysowanych (pierścień, zasięg, trasa) w klatce po danym etapie. „Zgodne” w tabeli wymaga linii po obu stronach.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-zaznaczenie-cel-fc → integracja orkiestratora.
