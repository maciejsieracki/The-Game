# DISPATCH R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223 (dział D2 OKNO, pozycja D2-5)
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Kolejna pozycja listy D2 (5), odblokowana po scaleniu PIXELRATIO (1412a1b10); zwolnione miejsce po D2-29.

## KONTEKST
Gdy bufor rysowania jest mniejszy od okna (pixel ratio ograniczone presetem jakości lub zoomem, scene.ts:1630, :3243 @07d2fbd72), okno 3D idzie dziś drogą zapasową: klatka wraca z GPU do RAM, jest wysyłana z powrotem i rozciągana (gpu3d/runtime.rs World::render, warunek gpu_copy; gpu3d/present.rs PresentPath::Readback i Blitter). To samo dotyczy powierzchni Bgra8*. Dzieje się to w zwykłej grze przy oddaleniu kamery.

## NAJPIERW
Stan PRZED: gpu3d --lib; pomiar czasu World::render + odesłania klatki dla 1920x1080 przy skali 1,5 i pixel ratio 0,75 na obecnej drodze (krótki, do minuty, llvmpipe). Potem web, pin 07d2fbd72 (tylko git show): styl canvas (image-rendering) i kontekst WebGL w gra/src/render/scene.ts, czyli jakim filtrem przeglądarka rozciąga canvas do rozmiaru CSS.

## GOAL
Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Mapa świata i bitwa z buforem mniejszym od okna nie wykonują odczytu GPU → RAM na klatkę; dowód: licznik odczytów lub równoważny ślad w teście pętli, nie sam odczyt kodu.
2. To samo dla powierzchni Bgra8Unorm i Bgra8UnormSrgb, także przy równym rozmiarze; kolory (kolejność kanałów, sRGB) zgodne z drogą sprzed zmiany (test pikseli dla czterech formatów).
3. Filtr rozciągania zgodny z web (dowód plik:linia; brak image-rendering = filtr domyślny przeglądarki) i zapisany w raporcie; test pikseli przy 0,5 i przy proporcji niecałkowitej. Jeśli obecny filtr (Nearest) różni się od web, zmiana wyglądu jest opisana wprost.
4. Przy równym rozmiarze i formacie Rgba8 zostaje kopia 1:1, bajt w bajt jak dotąd.
5. Droga przez RAM zostaje tylko tam, gdzie jest potrzebna (np. klatka przed sesją, zrzut autopilota), z wypisaną listą miejsc; autopilot i last_image działają.
6. Po 20 zmianach rozmiaru, skali i zoomu nie rośnie liczba tekstur, buforów i bind group (test).
7. Pomiar czasu PRZED i PO tą samą metodą, z podaną kartą (llvmpipe) i zastrzeżeniem, że to nie jest karta gracza.
8. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/present.rs, src-tauri/src/gpu3d/runtime.rs (World::render i podpięcie), src-tauri/src/gpu3d/battle.rs (tylko render/render_texture), src-tauri/src/gpu3d/testdata/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223/**.
NIE: scene.rs, camera.rs, mod.rs, frontend, engine, gra/. rust-port/renderer (D1): bez zmian; jeśli tekstura klatki nie ma potrzebnego usage, opisz brak i zgłoś BLOCK z dokładnym miejscem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-gpu-skalowanie, baza 1d80974c802a58833656c36d11159462c781c32a (wip). Równolegle runtime.rs zmieniają D2-28, D2-29 i D2-34; trzymaj logikę w present.rs, a zmiany w runtime.rs małe. Wypisz konflikty próbnego scalenia (git merge-tree) z claude-wip/d2-kamera-bitwy, claude-wip/d2-klik-lewy i claude-wip/d2-klawisze-skoku.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy --features gpu3d --all-targets (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test pominięty z powodu braku adaptera nie jest zielony: podaj, że testy GPU się wykonały (brak SKIPPED). Test samego Blittera nie dowodzi, że pętla okna z niego korzysta.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-gpu-skalowanie-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2 (2026-12-23): przebazowanie
Runda 1 zakończona oceną PASS-WITH-NOTES na 264e7117354b2657c30ca1d54bc759b8e5a4a9cc. Od bazy rundy 1 na wip weszły D2-28 i D2-29, a D2-34 (lewy klik w mapę) jest wypchnięte i czeka na scalenie; kolidują z tym tematem w battle.rs i runtime.rs. Start tej rundy: Obrona, potem Final Control.
Nowa baza: c99cd7510e60340022e24fa50f307e8f805f5793 (gałąź -fc D2-34; zawiera D2-28 i D2-29). Zakres tematu liczony jest względem tej bazy; allowlista bez zmian. Ten temat wejdzie na wip po D2-34.
Kryteria dodatkowe (PRAWDA/FAŁSZ):
9. Gałąź przebazowana (git rebase) na tę bazę; zostają zmiany obu stron: camera_input i camera_frame bitwy (D2-29), publish_key_guards (D2-28), obsługa kliku (D2-34) oraz droga klatki tego tematu; BattleOverlay::render i nieużywane importy usunięte. Każdy konflikt i sposób rozwiązania opisany w raporcie.
10. Testy D2-27, D2-28, D2-29 i D2-34 zielone na nowej bazie; żaden test nie usunięty ani osłabiony.
11. Wszystkie bramki tematu powtórzone na nowej bazie: gpu3d --lib bez filtra, clippy z cechą gpu3d i bez niej, fmt, git diff --check.
12. Po przebazowaniu odczyt klatki do RAM nadal nie występuje na drodze mapy ani bitwy (mutacja przywracająca odczyt czerwona co najmniej raz dla każdej z nich).
