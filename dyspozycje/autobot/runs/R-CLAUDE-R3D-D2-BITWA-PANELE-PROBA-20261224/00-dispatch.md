# DISPATCH R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224 (dział D2 OKNO, pozycja D2-58)
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: INFORMATIONAL · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja orkiestratora z 2026-12-24 do D2-52: zanim wybierzemy sposób pokazania paneli w trakcie walki, potrzebne są pomiary dwóch rozwiązań. HTML w oknie map3d nad obrazem wgpu jest na Linux/X11 niewidoczny (src-tauri/src/gpu3d/mod.rs:6-22, próba RR-T1).

## KONTEKST
Panele do pokazania: runs/R-CLAUDE-R3D-D2-BITWA-PANELE-20261224/tabela-panele.md, część 3 (panele boczne oblężenia, pasek górny, minimapa i tempo, dziennik starć, znacznik pauzy i prędkości, stan oddziałów pod I). Okno i powierzchnia: gpu3d/mod.rs (window_for, make_instance), surface.rs, present.rs. Renderer ma już rysowanie pasków i plakietek z tekstem (rust-port/renderer).

## GOAL
Orkiestrator dostaje zmierzone porównanie dwóch rozwiązań dla paneli w trakcie walki i jedną rekomendację: b) osobne przezroczyste okno z HTML nad oknem 3D, c) panele rysowane przez renderer (wgpu).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. b) Próbna aplikacja Tauri w scratchpad (te same wersje tauri, tao, wry i wgpu co src-tauri/Cargo.lock) z oknem wgpu i drugim przezroczystym oknem HTML nad nim, pod Xvfb. Zrzut ekranu i pomiar pikseli pokazują, czy jednocześnie widać panel i obraz 3D przez przezroczystą część; osobno bez menedżera okien i kompozytora oraz z nimi, jeśli są dostępne bez zmiany środowiska.
2. b) Klik: w panel trafia do HTML, a poza panelem do okna 3D. Sprawdź set_ignore_cursor_events (całe okno) i możliwość obszaru wejścia; opisz, co działa na X11, a co wynika tylko z dokumentacji lub kodu tao dla Windows (źródło podane).
3. b) Synchronizacja: przesunięcie, zmiana rozmiaru, minimalizacja, zasłonięcie innym oknem, zmiana fokusu, DPI. Zmierzone opóźnienie i rozjazd w pikselach dla przesuwania i zmiany rozmiaru; lista przypadków niezmierzonych.
4. c) Lista wszystkich paneli i ich elementów z pinu 07d2fbd72 (tekst, ikony, przyciski, wykresy, przewijanie), co renderer już umie narysować (plik:linia), czego brakuje, liczba nowych elementów i szacunek wielkości pracy w tematach AutoBot. Koszt klatki: pomiar istniejącego rysowania tekstu i prostokątów z nazwą karty (llvmpipe to nie karta gracza).
5. Porównanie w tabeli: zgodność 1:1 z web, i18n, dostępność, ryzyko na Linux i Windows, koszt pracy, koszt klatki, wpływ na klawisze i mysz (D2-27, D2-37, D2-38), testowalność w CI. Jedna rekomendacja z uzasadnieniem i warunkiem, który by ją zmienił.
6. Każde twierdzenie oznaczone: ZMIERZONE (polecenie i wynik), Z KODU / DOKUMENTACJI (źródło) albo NIE_ZMIERZONO. Raport mówi wprost, że Xvfb nie potwierdza zachowania pulpitu gracza.
7. Repo bez zmian poza katalogiem runu: raport, tabele, zrzuty (każdy do 500 KB) i źródła próby jako tekst (bez plików wynikowych), aby dało się ją powtórzyć.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224/**. Kod próby powstaje w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224/ i tam jest budowany.
NIE: żadnych zmian w src-tauri/, rust-port/, gra/, .github/. Nie instaluj pakietów systemowych i nie zmieniaj środowiska.

## IZOLACJA
Worktree i gałąź claude-wip/d2-panele-proba, baza b241c8c39830068819a72ed6a8617c6b5db6b9e8 (wip). Zakres liczony względem niej.

## BRAMKI
git diff --check; git diff --stat względem bazy pokazuje tylko katalog runu; próba b) powtórzona przez Evaluatora i Final Control z zapisanych źródeł (ten sam wynik widoczności i klików). Bramki gpu3d i frontu niepotrzebne (kod bez zmian).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zrzut samego okna HTML albo samego okna wgpu niczego nie dowodzi: potrzebny jest zrzut całego ekranu i kolor piksela spod przezroczystej części, zmieniający się razem z obrazem 3D. Brak kompozytora pod Xvfb może dać czarne tło zamiast przezroczystości: to wynik środowiska, a nie dowód na pulpit gracza.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny brak; kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Wolno uruchamiać tylko własną aplikację próbną pod Xvfb; aplikacji gry nie. Własne procesy (Xvfb, próba) zakończ po pomiarze; cudzych nie zatrzymuj. Wybór rozwiązania należy do orkiestratora.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-panele-proba-fc → decyzja orkiestratora do D2-52.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS-WITH-NOTES. Powód rundy 2: node tools/bramki-przed-push.mjs na scaleniu z wip jest czerwony (tools/rust-lint-coverage.test.mjs): każdy plik o nazwie Cargo.toml w repo musi mieć zadanie fmt + clippy w CI, a próba zostawia dwa (proba/okno/Cargo.toml i proba/panel-wgpu/Cargo.toml).
Runda od Obrony, potem Final Control. Dodatkowe kryteria:
8. W katalogu runu nie ma pliku o nazwie Cargo.toml; źródła są zachowane pod inną nazwą (wzór w repo: payload-probe-Cargo.toml), a powtorz.sh odtwarza właściwe nazwy w katalogu roboczym. Nie dopisuj wyjątku w tools/.
9. powtorz.sh uruchomiony z zapisanych źródeł po zmianie daje ten sam skrót widoczności, klików i klawiszy (731b97ff088d92cebac2fa60b2d3c080).
10. node --test tools/rust-lint-coverage.test.mjs na scaleniu gałęzi z aktualnym lokalnie znanym wip jest zielony.
Wyniki, rekomendacja i pozostałe dokumenty bez zmian merytorycznych.
