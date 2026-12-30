# DISPATCH R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (dział D2 OKNO, pozycje D2-92 i D2-23)
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 · RUNDA: 1/5 · DATA: 2026-12-25 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
(92) Rozdzielczość rysowania w bitwie zależy od tego, jak bardzo oddalona była mapa przed bitwą, bo okno bierze frame_pixel_ratio z zoomu mapy (zgłoszenie orkiestratora, gpu3d/runtime.rs ok. :1372-1376). W web bitwa zawsze rysuje z devicePixelRatio. (23) Nieaktualne komentarze przy kierowaniu wejścia w runtime.rs i przy gpu3d_input w lib.rs.

## KONTEKST
- Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts:3413-3414 (setPixelRatio(window.devicePixelRatio) raz, w konstruktorze), :9296-9307 (_syncRendererSize, bez zmiany pixel ratio), gra/src/render/scene.ts i main.ts (pixel ratio mapy i jego zależność od zoomu).
- Port: src-tauri/src/gpu3d/runtime.rs (użycie frame_pixel_ratio), camera.rs (scale), present.rs (rozmiar celu), battle.rs (render_texture, aspekt), battle_camera.rs (canvas), runs/R-CLAUDE-R3D-*PIXELRATIO*.

## NAJPIERW
Stan PRZED: gpu3d --lib. Ustal z pinu: co dzieje się z pixel ratio bitwy, gdy w jej trakcie zmieni się skala ekranu lub rozmiar okna (przejście na inny monitor), i czy web ma tu górny limit. Zmierz w porcie rozmiar celu bitwy przy mapie przybliżonej i oddalonej, dla skali 1, 1,5 i 2.

## GOAL
Bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-pixelratio.md: mapa blisko i daleko × skala 1, 1,5, 2 × (przed bitwą, pierwsza klatka bitwy, w bitwie, ekran końca, po bitwie, zmiana skali lub rozmiaru w bitwie) → web (plik:linia, wartość) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. W bitwie rozmiar rysowanego obrazu jest równy rozmiarowi okna w pikselach fizycznych, jak w web, niezależnie od zoomu mapy; po bitwie mapa wraca do swojej reguły, a pierwsza klatka po obu przejściach ma właściwy rozmiar.
3. Kamera bitwy, przeliczanie kliknięć i kółka oraz panele nad bitwą działają bez zmian przy każdej skali.
4. Nie ma zbędnego przydzielania tekstur co klatkę ani wycieku po wielu przejściach mapa-bitwa (istniejący licznik z testów rozmiaru).
5. Koszt klatki bitwy przy oddalonej mapie przed i po zmierzony (z nazwą maszyny) i podany.
6. Komentarze z pozycji 23 opisują stan faktyczny; w lib.rs zmieniają się wyłącznie komentarze.
7. Test wartości pixel ratio i rozmiaru obrazu na prawdziwej bitwie i pętli okna; czerwienieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/runtime.rs (pixel ratio, komentarze, testy), src-tauri/src/gpu3d/{camera.rs,present.rs,battle.rs,battle_camera.rs,siege_tests.rs,resize_leak_tests.rs} (tylko jeśli konieczne), src-tauri/src/lib.rs (tylko komentarz przy gpu3d_input; wtedy bramka bridge_contract), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225/**.
NIE: scene.rs, map_ui.rs, build_ghost.rs, mod.rs, renderer, rust-port/, frontend-v2, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-pixelratio, baza 91b2673e4ff7cc18e6c0482a7f764774570fbb37 (wip). Zakres liczony względem niej. Równolegle D2-52B+41 (claude-wip/d2-minimapa-tempo: runtime.rs, battle_camera.rs, siege_tests.rs), D2-24+25+87 (claude-wip/d2-nastepna-armia: runtime.rs, camera.rs) i D2-18+86 (claude-wip/d2-awaria-gpu: runtime.rs, present.rs), wszystkie mogą wejść na wip wcześniej: wypisz próbne scalenie (git merge-tree) z każdą. Dział D1 (D1-26) zmienia listę rysowania w runtime.rs i present.rs, więc zmiany jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test samej funkcji liczącej pixel ratio niczego nie dowodzi, jeśli pętla okna jej w bitwie nie używa: sprawdź rozmiar tekstury, którą okno naprawdę rysuje. Prawdziwy ekran o skali 2 i przenoszenie okna między monitorami: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check, git diff --check; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Pliki pomocnicze zapisuj wyłącznie w worktree tematu lub w katalogu logów podanym niżej.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).
REGUŁA KOD-EN (wip od 25752064e, blokująca w CI): komentarze i nazwy testów w nowych liniach WYŁĄCZNIE po angielsku (bez polskich słów, także bez znaków diakrytycznych); w kodzie żadnych polskich znaków. Dane gry i oczekiwane teksty w kodzie: `i18n-allow: <powód>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (można go dopisać poza allowlistą). Sprawdzenie na zatwierdzonym commicie gałęzi, w każdej roli: node tools/i18n/check-new-code-en.mjs --base <baza z IZOLACJI> --head HEAD (kod 0). Opisy commitów i raporty zostają po polsku.
Rust: CI używa 1.100.1. Wszystkie polecenia cargo uruchamiaj z RUSTUP_TOOLCHAIN=1.100.1 (toolchain jest zainstalowany; nie zmieniaj domyślnego, bo pracują na nim inne tematy).
Od wip f054416f0 (D5-70) node tools/bramki-przed-push.mjs przy zmianie frontend-v2 lub locales uruchamia też kroki frontu, mutacje i18n i harness kreatora (ok. 2-3 min): ustaw limit czasu co najmniej 10 min. Kod 2 z powodu node_modules lub pinów weba to brak środowiska: wykonaj podane polecenie w worktree albo wpisz NIESPRAWDZONE.
Zasada z wip (D5-53): test lub narzędzie frontu, które czyta NOWY pin weba (inny niż już wpisane), wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i w FRONTEND_CI_PINS w jego teście. Pin 07d2fbd72 sprawdź w web-pins.tsv przed użyciem w nowym teście.
Zasada z wip (D5-72): zmiana w rust-port/client wymaga node tools/bramki-przed-push.mjs --pelne przed oddaniem rundy; nowy crate z testami wymaga kroku cargo test w CI.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-pixelratio-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-30): samo scalenie z wip
Final Control rundy 1: PASS (c020798db4). Scalenie z wip 975ac6912f daje konflikt w src-tauri/src/gpu3d/siege_tests.rs (lista importów).
Zadanie: scal (git merge --no-ff, bez przebazowania) aktualny lokalny origin/rust-port-wip/civ3-claude-20261220; w konflikcie zachowaj obie strony (w szczególności publish_guards i test_render_window). Jeśli na wip jest już D2-24+25+87, zachowaj również jego zmiany w runtime.rs.
Kryterium: kryteria rundy 1 i testy obu stron zielone na scalonym drzewie, żaden test nie usunięty ani nie osłabiony, git merge-tree z wip bez konfliktu, node tools/bramki-przed-push.mjs kod 0, gpu3d --lib, clippy, bridge_contract, KOD-EN zielone (RUSTUP_TOOLCHAIN=1.100.1). Istniejących commitów nie przepisuj. Stopka jak w poleceniu roli, bez nazwy modelu.
