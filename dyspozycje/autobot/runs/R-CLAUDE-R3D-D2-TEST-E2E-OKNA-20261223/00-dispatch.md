# DISPATCH R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223 (dział D2 OKNO, pozycja D2-20)
TEMAT: R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md D2 poz. 20); zwolnione miejsce po D2-19. Wybrana przed wcześniejszymi pozycjami, bo mieści się w nowym pliku testowym, a runtime.rs, scene.rs i move_anim.rs są zajęte przez PIXELRATIO i MARSZ-ANIM.

## KONTEKST
Pętla okna 3D (World w src-tauri/src/gpu3d/runtime.rs) ma testy pojedynczych elementów, m.in. window_loop_glides_a_player_move_along_the_route w move_anim.rs. Nie ma jednego testu całego przebiegu.

## NAJPIERW
Stan PRZED: gpu3d --lib. Lista istniejących testów pętli okna: co który pokrywa, żeby ich nie powielać.

## GOAL
Jeden automatyczny test przechodzi przez prawdziwe komendy i pętlę okna drogę nowa gra → zaznaczenie → ruch jednostki → koniec tury → kolejne klatki i potwierdza poprawny obraz stanu na każdym etapie, bez natywnego okna.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Nowy plik src-tauri/src/gpu3d/e2e_tests.rs, test new_game_move_end_turn_frames; rejestracja modułu pod cfg(test) w mod.rs.
2. Stan gry zmieniają wyłącznie komendy silnika używane przez aplikację (nowa gra, SelectUnit, MoveUnit, AdvanceTurn), bez ręcznego wstrzykiwania DTO; okno dowiaduje się o zmianach tą samą drogą co w aplikacji.
3. Klatki renderowane poza ekranem na GPU (jak w istniejących testach) po każdym etapie: brak błędu walidacji wgpu, obraz niepusty i niejednolity.
4. Asercje treści: jednostka na heksie startu przed ruchem, w ruchu między heksami w trakcie animacji, na celu po niej; po końcu tury numer tury okna zgodny z silnikiem i brak zawieszonej animacji.
5. Nietautologiczność: co najmniej 3 mutacje źródła (np. pominięte odświeżenie okna, zatrzymana animacja, pominięta klatka) dają czerwony test; mutacje cofnięte przez kopię pliku, git diff --quiet po cofnięciu.
6. Wynik stabilny: 5 kolejnych przebiegów zielonych; czas jednego przebiegu podany w raporcie, cel poniżej 60 s.
7. Błąd kodu produkcyjnego wykryty przez test: opisz go z odtworzeniem jako kandydata na osobny temat, nie naprawiaj i nie osłabiaj asercji po cichu.

## ALLOWLISTA
src-tauri/src/gpu3d/e2e_tests.rs (nowy), src-tauri/src/gpu3d/mod.rs (tylko deklaracja modułu testowego), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223/**.
NIE: runtime.rs, scene.rs, move_anim.rs, camera.rs i reszta kodu produkcyjnego, renderer, engine, front, .github, gra/. Brak dostępu do potrzebnego pola lub metody: wypisz w raporcie, nie zmieniaj widoczności w zajętych plikach.

## IZOLACJA
Worktree i gałąź claude-wip/d2-test-e2e-okna, baza 78785842ecbc55047de8d817afbfd8db26f045bb (wip). PIXELRATIO, MARSZ-ANIM, D2-2 i D2-10 zmieniają pętlę równolegle: nie opieraj asercji na dokładnych pikselach ani na rozmiarze celu renderowania.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Klatka bez błędu” to za mało: pusta klatka też jest bez błędu. Test pominięty z powodu braku adaptera GPU nie liczy się jako zielony; w tym kontenerze Vulkan programowy jest dostępny, więc test ma się faktycznie wykonać.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Zakaz ignorowania i wyłączania istniejących testów.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-test-e2e-okna-fc → integracja orkiestratora.
