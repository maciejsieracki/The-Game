# DISPATCH R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223 (dział D2 OKNO, pozycja D2-34)
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 z najwyższym priorytetem (D2 poz. 34), brak wykryty w D2-4; zwolnione miejsce po D2-26.

## KONTEKST
Okno 3D nie reaguje na lewy klik w mapę: gracz nie zaznaczy w nim jednostki ani nie wyda rozkazu. Gotowe są: wybór celu pod kursorem (map_target w gpu3d/plate_pick.rs, odpowiednik pickMapTarget), wysyłanie komend silnika z okna, animacja ruchu (RUCH-SCIEZKA), skok kamery przy rozkazie (D2-2) i zachowanie zaznaczenia (D2-3). Silnik ma SelectUnit, ClearSelection, MoveUnit (z attack_unit_id) i FoundFirstCity. MouseUp nie niesie dziś przycisku ani położenia (camera.rs, input.js).

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Potem web, pin 07d2fbd72 (tylko git show): cała obsługa mouseup płótna w gra/src/main.ts od 32353 do końca handlera, z funkcjami, które woła (planMarchTo, selectPlayerUnit, resolveEnemyCityClick, handleFoundCityMapClick, clearPlayerUnitSelection), oraz mousedown i DRAG_THRESHOLD.

## GOAL
Lewy klik w mapę okna 3D ma ten sam skutek co w webie dla każdego przypadku, do którego silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-klik.md: KAŻDA gałąź handlera web w kolejności (plik:linia) → czy port ma dane i komendę (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA (czego brakuje i który dział to daje).
2. Zrobione co najmniej te przypadki, dla których komendy już istnieją: klik własnej jednostki (także w stosie, wybór jednostki jak w web), klik pustego miejsca i poza mapą, klik heksu z zaznaczoną jednostką (marsz), klik własnego miasta z zaznaczoną jednostką (marsz), klik obcej jednostki i obcego miasta w zakresie, w jakim web wysyła marsz lub marsz z atakiem, zakładanie pierwszego miasta. Jeśli któryś okaże się niemożliwy: dowód w tabeli.
3. Przeciągnięcie o co najmniej próg web nie jest klikiem, a krótsze jest; próg w pikselach CSS, testy tuż poniżej i tuż powyżej, także dla skali ekranu 1,5.
4. Klik jest zablokowany tam, gdzie web go blokuje: animacja ruchu, otwarta bitwa, inny przycisk myszy; puszczenie przycisku bez wciśnięcia w oknie nie jest klikiem.
5. Testy idą od zdarzenia DOM (input.js, wspólny fixture) przez WindowInput i pętlę okna do stanu silnika i następnej klatki; asercje na stanie silnika, nie na wywołaniu funkcji.
6. Rozkaz odrzucony przez silnik nie zawiesza okna ani nie zostawia fałszywego zaznaczenia (test).
7. Jeden klik daje najwyżej jedną komendę zmieniającą stan i jeden skok kamery. Zmiana stanu dociera do okna main istniejącą drogą albo jest zgłoszona jako zależność od D2-30.
8. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
nowy plik src-tauri/src/gpu3d/map_click.rs, src-tauri/src/gpu3d/{camera.rs,mod.rs,runtime.rs,scene.rs,plate_pick.rs} (małe podpięcia; bez przebudowy object_batches_with_units), src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223/**.
NIE: battle.rs (D2-27, D2-29), move_anim.rs, renderer, engine, panele frontu, gra/. Nowa komenda silnika, okno wyboru lub panel, którego port nie ma: BRAK ŹRÓDŁA, nie buduj. Podpowiedzi tekstowe web (showHintMessage): tylko jeśli okno 3D ma już gdzie je pokazać.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klik-lewy, baza 68889451fff5c47281d9de90d21e40194373b2a9 (wip). D2-26 (0b929acf4, rust-port-wip/claude-d2-klawisze-main-fc) zmienia camera.rs i mod.rs, a nie jest jeszcze w bazie; D2-27 i D2-29 zmieniają runtime.rs. Trzymaj logikę w nowym pliku i sprawdź próbne scalenie z D2-26.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam wysyła komendę do silnika, nie dowodzi, że klik ją wysyła. Gałąź web pominięta w tabeli jest ukrytą luką: liczba wierszy tabeli ma odpowiadać gałęziom handlera.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klik-lewy-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2 (2026-12-23): przebazowanie
Runda 1 zakończona oceną PASS-WITH-NOTES na f98d08d44 (potem zmieniono tylko stopki commitów, drzewo identyczne). Od tamtej bazy na wip weszły D2-27 i D2-29, a D2-28 (spacja, Esc, N) jest w swojej rundzie 2; oba kolidują z tym tematem w runtime.rs i mod.rs. Start tej rundy: Obrona, potem Final Control.
Nowa baza: bad63c2bcef1484c0e1358c6fe8e204bce69f839 (przebazowany kod D2-28 na wip 17bc92f79b5288ea518e53235c79e4d1ef26f97c). Zakres tematu liczony jest względem tej bazy; allowlista bez zmian. Ten temat wejdzie na wip po D2-28.
Kryteria dodatkowe (PRAWDA/FAŁSZ):
9. Gałąź przebazowana (git rebase) na tę bazę; zostają zmiany obu stron: klawisze gry idą tylko do main (Gpu3dHandle::take z D2-28), każde inne wejście przechodzi przez rozwinięcie mouseRelease z tego tematu; w bitwie działa kamera bitwy (D2-29), a klik nic nie zmienia. Każdy konflikt i sposób rozwiązania opisany w raporcie.
10. Testy D2-4, D2-27, D2-28 i D2-29 zielone na nowej bazie; żaden test nie usunięty ani osłabiony.
11. Wszystkie bramki powtórzone na nowej bazie: gpu3d --lib bez filtra, clippy z cechą gpu3d i bez niej, fmt, node --test całego frontu, tsc, git diff --check.
