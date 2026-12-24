# DISPATCH R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 (dział D2 OKNO, pozycja D2-52, węzeł A)
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja orkiestratora z 2026-12-24 po próbie D2-58: panele w trakcie walki pokazuje osobne przezroczyste okno HTML nad oknem map3d, z obszarem wejścia równym prostokątom paneli i ukrywaniem razem z map3d po stronie gry. Ten węzeł buduje okno i pokazuje w nim pierwszy panel: panele boczne oblężenia (mur i siły stron). Kolejne panele dojdą w następnych węzłach.

## KONTEKST
- Wyniki i źródła próby: runs/R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224 (tabela-porownanie.md, proba/okno/src/main.rs). Ustalenia: parent(map3d), focusable(false), bez ramki; obszar wejścia przez GTK input_shape_combine_region na X11; bez kompozytora ten sam obszar jako kształt okna; na Windows odpowiednik SetWindowRgn (niezmierzony); samo set_ignore_cursor_events nie wystarcza; ukrycie map3d nie ukrywa paneli.
- Web, pin 07d2fbd72: gra/src/battle/siegeHud1E.ts (updateSiegeHud1E, fazy siege i storm), battleScene.ts:7833 (dane) i :7882 (widoczność), endDetails i ekran końca zasłaniają panele (_setBattleChromeForEndScreen).
- Port: gpu3d/mod.rs (window_for, wysyłanie zdarzeń), siege_lead.rs, siege_end.rs (dane strony z ramki i setup), runs/R-CLAUDE-R3D-D2-BITWA-PANELE-20261224/tabela-panele.md część 3, frontend-v2 (vite, i18n Fluent, ui/battleHudTheme.ts).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Z pinu: kiedy panele boczne są widoczne w szturmie gracza bez ręcznego dowodzenia, każde pole SiegeHudState i jego wzór w battleScene.ts, położenie i rozmiar przy różnych szerokościach okna, moment zniknięcia.

## GOAL
W trakcie szturmu gracz widzi nad oknem 3D panele „mur” i „siły” takie jak w web, a klawisze i mysz poza nimi nadal sterują bitwą.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-warstwa.md: (a) każde pole paneli → wzór w web (plik:linia) → źródło w ramce lub setup silnika (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA; (b) każde zdarzenie okna (pokazanie, ukrycie, przesunięcie, rozmiar, DPI, minimalizacja, zamknięcie map3d, przełączenie na 2D, koniec bitwy, ekran końca, nowa sesja, zamknięcie aplikacji) → co robi okno paneli → jak sprawdzone.
2. Okno paneli powstaje dopiero przy pierwszej bitwie, należy do map3d, nie ma ramki ani wpisu na pasku zadań i nie odbiera fokusu. Znika z końcem bitwy, przy ekranie końca (jak web), przy ukryciu lub zamknięciu map3d i w widoku 2D. Nigdy nie zostaje samo na ekranie. Aplikacja zamyka się tak jak dotąd (okno paneli jej nie podtrzymuje).
3. Obszar wejścia równy prostokątom widocznych paneli, aktualizowany po każdej zmianie układu; ten węzeł nie ma przycisków, więc klik w panel zachowuje się jak w web (panele mają tam pointer-events z siegeHud1E.ts; ustal i odtwórz). Kółko, przeciąganie, V, H, P i kamera działają poza panelami i, jeśli web przepuszcza zdarzenia, także pod nimi.
4. Bez kompozytora (X11) obraz 3D nie jest zasłonięty: wykrycie kompozytora i kształt okna jak w próbie. Gdy platforma nie wspiera żadnego sposobu (np. Wayland) albo utworzenie okna się nie uda: bitwa działa jak dotąd bez paneli, jeden wpis w dzienniku, bez zawieszenia.
5. Panele: ten sam HTML i CSS co w web (przeniesiony siegeHud1E.ts, zmiany tylko i18n i źródło danych), teksty PL i EN przez Fluent, zmiana języka działa. Fazy siege i storm przełączają się na tych samych progach co w web. Wartości liczone po stronie Rust z ramki; front nic nie liczy z reguł gry; pole bez źródła pokazane jako „brak danych”, bez zmyślania.
6. Dane idą do okna najwyżej raz na klatkę i tylko po zmianie; koszt na klatkę zmierzony (z nazwą maszyny); nowe okno ma własne minimalne uprawnienia (capabilities) i nie może wysyłać komend silnika ani wejścia map3d.
7. Testy: prawdziwy szturm w Rust do danych paneli (wspólny fixture w testdata), prawdziwa strona paneli w jsdom i Chromium obok panelu web z pinu na tych samych danych (DOM równy poza różnicami z tabeli), logika okna (kiedy widoczne, prostokąty, położenie) jako czyste funkcje z testami. Testy czerwienieją po cofnięciu poprawki.
8. Próba okien pod Xvfb: małą aplikacją próbną z prawdziwym modułem okna paneli (nie aplikacją gry), z kompozytorem próbnym i bez niego: panele widać razem z obrazem 3D, klik obok trafia do map3d, ukrycie map3d ukrywa panele. Źródła w katalogu runu bez plików o nazwie Cargo.toml.
9. Kod dla Windows (SetWindowRgn, okno zależne) kompiluje się: cargo check dla celu Windows, jeśli zestaw narzędzi jest w środowisku; inaczej NIESPRAWDZONE i wskazany krok CI (tauri-windows-check.yml). Zachowanie na Windows: NIE_ZMIERZONO, opisane jako ryzyko razem z warunkami przejścia na wgpu z raportu D2-58.
10. Testy wcześniejszych tematów zielone, żaden nie usunięty ani osłabiony. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/: najwyżej trzy nowe pliki, mod.rs, runtime.rs (tylko wysłanie danych i zdarzeń okna oraz testy), siege_lead.rs, siege_end.rs (wspólne funkcje strony), state_event.rs, siege_tests.rs, testdata/**; src-tauri/src/lib.rs (tylko rejestracja, jeśli jest konieczna; wtedy bramka bridge_contract); src-tauri/capabilities/ (jeden nowy plik); src-tauri/Cargo.toml i src-tauri/Cargo.lock (tylko zależności, które już są w Cargo.lock jako pośrednie: gtk, windows; w tych samych wersjach); src-tauri/frontend-v2/vite.config.ts i package.json (tylko druga strona wejściowa); src-tauri/frontend-v2/: nowa strona paneli i jej katalog src/battlePanels/, src/ui/siegeHud1E.ts (nowy, przeniesiony 1:1), locales/{pl,en}/battle-panels.ftl, tools/*.json (tylko wpisy wymagane przez bramki), testy; tools/bramki-przed-push.map.json (tylko, jeśli bramka tego wymaga); dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224/**.
NIE: scene.rs, battle.rs, renderer, rust-port/, main.ts, public/map3d/input.js, .github/, gra/. Potrzebna zmiana poza listą: BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-warstwa-a, baza 7559aa25dfb92596f373c56fb3b62827a83e8727 (scalenie lokalne: wip e7500d6467c550f1817f9d4b5f70c786ac848cba, -fc D2-38 c4fe16ef2, D2-55 97f4de1fb i D2-58 70278076e). Zakres liczony względem niej; temat wejdzie na wip po tamtych. Równolegle D2-57 i D2-62 (tylko front: main.ts, panele, kreator): wypisz próbne scalenie (git merge-tree) z claude-wip/d2-lista-dyplomacji i claude-wip/d2-nowa-gra-blad.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, npm run harness:i18n, npm run build do katalogu poza repo (obie strony wejściowe powstają). git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Strona paneli otwarta sama w przeglądarce nie dowodzi, że gracz ją zobaczy nad obrazem 3D: potrzebny jest zrzut całego ekranu z oboma oknami. Xvfb nie potwierdza pulpitu gracza ani Windows.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Aplikacji gry nie uruchamiaj; wolno uruchomić tylko własną aplikację próbną pod Xvfb i po pomiarze zakończyć własne procesy. Nie instaluj pakietów systemowych.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-warstwa-a-fc → integracja orkiestratora.
