# DISPATCH R-CLAUDE-D6-BADANIA-GRACZA-20261224
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Uwaga 4 Final Control D6-29a i polecenie orkiestratora 2026-12-24 (wysoki priorytet): port prowadzi badania tylko dla AI. Człowiek nie ma puli nauki, celu, planu badań ani komend, a jego zbiór w stores.researched_techs_by_owner uzupełnia dziś tylko zdobycie miasta. Gracz nie zleci więc budynku ani ulepszenia wymagającego technologii.

## GOAL
Gracz przez komendy silnika wybiera cel badań i układa plan, a koniec tury prowadzi jego badania tak jak web (pin 07d2fbd72): zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia oraz przetrwa zapis i odczyt.

## NAJPIERW (web, git show 07d2fbd72:...)
Tabela z liniami: akcja → funkcja → skutki uboczne. Punkty startowe:
- gra/src/game/playerState.ts: stan 89-165, researchStep 375-480, setPlayerResearchTarget 509, getResearchState 536, plan 587-670.
- gra/src/main.ts: wybór celu 8578, dodanie do planu 8630, usunięcie 8642, zmiana kolejności 8660 (wyczyść i odbuduj cały plan), bramka 4013, technologie wcześniejszych epok na starcie 44932-44940 (grantTechEpokWczesniejszych), dopisanie nauki każdemu ludzkiemu fotelowi 38896-38900, researchStep człowieka 39013, zapis 37214-37228, odczyt 46412-46421, ownerResearchedTechs 34979.
Rust: domain/player.rs (PlayerState 285, PlayerRules: research_step 604, set_player_research_target 727, get_research_state 748, enqueue_research_target 797, dequeue 251, plan 273, PlayerStateByHuman 830) ma już wzory: podłączyć, nie pisać drugi raz. ai_turn_research.rs: empire_gate_for_owner 281, ai_city_economy_science 414 (dziś zawsze 0), run_ai_research_selection 523. playable.rs: PlayableEconomy ok. 918, researched_techs_by_owner 1348, human_player_state 2193, advance_turn 2805, researched_techs_for_build. Komendy: bridge.rs. Wzór tematu: domain/player_production.rs (D6-29a).

## ZAKRES
W zakresie: (1) stan badań na każdy ludzki fotel: pula nauki, badana, cel, kolejka planu; zbiór zbadanych pozostaje JEDEN, w stores.researched_techs_by_owner (bez drugiej kopii); (2) technologie na starcie nowej gry jak web; (3) komendy: ustaw cel, dodaj do planu, usuń z planu, zmień kolejność, oraz odczyt stanu badań (pula, cel, koszt, postęp, tury do końca, plan, lista technologii z tym, co jest dostępne); (4) krok badań człowieka na koniec tury, po badaniach AI, z bramkami budynku i ulepszenia; (5) sejw.
Poza zakresem, tylko wypisać: awans epoki (D6-36), wpis tech-done (D6-50), handel technologiami, wioski (D6-31), koszty i drzewo (D6-18), ekrany i DTO klatki (D3).

## DOCHÓD NAUKI (ustalone, nie rozstrzygać ponownie)
Port nie liczy jeszcze nauki z miast dla nikogo (D6-17). Dopisywanie dochodu człowieka ma iść przez jedno wspólne źródło z AI (dziś zwraca 0; przy potrzebie zmień nazwę funkcji na neutralną), więc D6-17 włączy je w jednym miejscu. Nie wstawiaj liczby zastępczej ani premii: web premii trudności do nauki dolicza tylko AI (sprawdź). W raporcie napisz wprost, że w zwykłej grze badania gracza ruszą dopiero po D6-17. „Tury do końca” przy dochodzie 0 = brak wartości, jak web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela webu kompletna dla czterech akcji, startu gry, końca tury, zapisu i odczytu, z liniami.
K2. Komendy mostu działają na zwykłej nowej grze (PlayableGame::new i found_first_city(None)); istniejące komendy mają niezmieniony JSON; bridge_contract zielony, nowe komendy dopisane na końcu listy.
K3. Wektory z generatora .mjs uruchamiającego kod pinu (tests/p6_badania_gracza_vectors/, bez ręcznej edycji): stan po każdej akcji i po ciągach akcji, w tym: pełny plan, duplikat, pozycja z niespełnionym warunkiem pomijana przy awansie w planie, usunięcie aktywnego celu, zmiana kolejności, kilka technologii w jednym kroku, brak celu (pierwsza dostępna), wszystkie trzy tempa gry i trudności.
K4. Odmowy bez zmiany stanu: nieznana technologia, już zbadana, niespełniony warunek lub bramka przy ustawianiu celu, plan pełny, zły indeks. Klient podaje tylko id, nigdy kosztu.
K5. Test przez advance_turn: przy puli wstawionej w teście do stanu (jawnie opisanej jako wstawiona) tura kończy badanie, odejmuje dokładny koszt, zapisuje technologię i wybiera następną z planu; zaraz potem gracz zleca komendą budynek ORAZ ulepszenie, których przed badaniem komenda odmawiała.
K6. Sejw: zapis, odczyt i dalsza tura dają identyczny stan jak bez zapisu, z dokładnością do pól, których web nie zapisuje (web nie zapisuje jawnego celu playerResearchTargetId: sprawdź i odwzoruj skutek). Stary sejw bez nowych pól czyta się z wartościami startowymi.
K7. Niedokończona tura (kolejka faz niekompletna) cofa też badania człowieka, wzorem istniejących migawek w advance_turn. Badania AI bez zmian: istniejące testy zielone bez łagodzenia.
K8. Blokady w trakcie bitwy takie jak w D6-29a (ensure_no_siege_battle).
K9. Lista luk wobec webu dla osób z D3 i tematów 17, 36, 50, z plikiem i linią.

## ALLOWLISTA
rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/: nowy player_research.rs (rejestracja w mod.rs), playable.rs i jego podmoduły, player.rs (tylko błąd wobec webu wykazany wektorem), ai_turn_research.rs (tylko wspólne źródło dochodu), save_load.rs (tylko jeśli potrzebne); rust-port/engine/tests/p6_badania_gracza*.rs i p6_badania_gracza_vectors/**; tests/bridge_contract.rs dla nowych komend; tests/suites/** i blok w engine/Cargo.toml wyłącznie generatorem; rust-port/client/src/** i src-tauri/frontend-v2/src/controller/bridgeTypes* tylko gdy wymaga tego nowy wariant komendy; istniejące testy z pełnym literałem stanu tylko o nowe pole; dyspozycje/autobot/runs/R-CLAUDE-D6-BADANIA-GRACZA-20261224/**.
Zakaz: gra/, src-tauri/src/gpu3d (D2), render_frame i DTO (D3), mapgen (D4), renderer (D1).
Równolegle inne tematy zmieniają bridge.rs i playable.rs: logika w nowym module, w plikach wspólnych tylko krótkie wywołania.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-badania, gałąź claude-wip/d6-badania-gracza, baza f27e30ae6. CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wpis wprost do researched_techs_by_owner niczego nie dowodzi: technologia w teście końcowym ma pochodzić z advance_turn. Nie twierdź, że gracz bada w zwykłej grze, dopóki dochód nauki wynosi 0.

## CO JEST WADĄ
Blokuje: niezgodność z webem, test omijający komendy, druga kopia zbioru zbadanych, przyjęta po cichu wartość domyślna, naruszenie allowlisty, czerwona bramka, brak raportu w commicie. Styl i przesunięte numery linii to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha. Bez `npm run build` i `npm run dev` w gra/.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w etapie Operatora, CARGO_BUILD_JOBS=2; pozostałe role: testy tematu, bridge_contract, testy badań AI i zapisu; clippy --all-targets -D warnings, fmt --check, git diff --check. Rust 1.97.0 i 1.100.1 oraz cargo +1.88.0 check biblioteki silnika, client i src-tauri (niemożliwe w kontenerze: opisz powód). Po zmianie zestawu testów: python3 tests/suites/generate.py, --check, test_generate.py. Na końcu node tools/bramki-przed-push.mjs --base f27e30ae6. Raport każdego etapu zapisz w katalogu runs i zatwierdź commitem.

## REGUŁY STAŁE D6 (wklejane do każdego dispatchu)
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim jakakolwiek rola zapisze DECISION_REQUIRED, „do decyzji człowieka” albo pytanie, sprawdza kod webu na pinie (git show 07d2fbd72:..., git grep ... 07d2fbd72 -- gra/src). Jeśli web rozstrzyga, rób dokładnie jak web i zapisz to w raporcie z plikiem i linią. Pytanie wolno zadać tylko, gdy widać konflikt, nierozwiązany problem albo coś, czego web nie przedstawia, lub gdy dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko); wtedy raport podaje, czego szukano w webie i gdzie. Pytanie „czy zrobić jak w webie” jest zakazane.
- PROCESY: maszynę dzielą trzy tematy naraz. Zatrzymuj wyłącznie własne procesy, po PID zapisanym przy starcie. Zakaz `pkill`, `killall` i `kill` po nazwie programu lub wzorcu („cargo test”, „cargo clippy”, „bramki-przed-push”): 2026-12-24 takie polecenie przerwało testy innego tematu.
- KOD PO ANGIELSKU (od wip 25752064e, CI code-language.yml blokuje): w nowych i zmienionych liniach kodu (rust-port, src-tauri, tools, .github) komentarze, nazwy testów i identyfikatory po angielsku, bez polskich słów i liter. Polskie dane gry w kodzie: dopisek `i18n-allow: <powód>` w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (wolno go dopisać, należy do allowlisty). Raporty, dispatch i opisy commitów zostają po polsku. Dotyczy wszystkich linii dodanych w commitach tematu, także w poprzednich rundach: przetłumacz je bez zmiany działania. Sprawdzenie (po dołączeniu wip z tą regułą): `node tools/bramki-przed-push.mjs`, krok i18n-kod-en ma być zielony, na zatwierdzonym commicie.
- TOOLCHAIN: wywołuj wersję jawnie (`cargo +1.100.1 ...`, jak CI); nie zmieniaj `rustup default`, bo maszynę dzielą trzy tematy.
- LAS JAKO NAKŁADKA (zapowiedź D4-7 TERENY-8): wariant `PlayableTerrain::Forest` zniknie, las będzie polem `forest` kafla. W nowym kodzie nie opieraj się na Forest jako terenie: teren i las czytaj przez istniejące funkcje przyjmujące kafel, a gdy takiej nie ma, zamknij odczyt w jednej małej funkcji. Istniejących użyć nie przerabiaj; po wejściu D4-7 na wip dział przebazuje temat.

- BRAMKI FRONTU (od wip f054416f0): przy zmianie src-tauri/frontend-v2 lub locales `node tools/bramki-przed-push.mjs` uruchamia też typecheck, harness i18n, mutacje i harness kreatora (ok. 2-3 min). Wymaga `npm ci` w src-tauri/frontend-v2 własnego worktree i pinów weba; wynik NIE SPRAWDZONO podaje polecenie do wykonania, nie jest zielony. Testy node frontu tylko z --pelne: przy zmianie frontu uruchom je.
- PINY WEBA (od wip 36fc9e5e6): nowy pin weba użyty w teście lub narzędziu frontu wymaga wiersza w .github/scripts/web-pins.tsv oraz wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS (frontend-v2); inaczej CI jest czerwone.
- CI (od wip 3a3faac48): nowy krok `cargo test` po fmt/Clippy w tym samym jobie musi mieć taki sam warunek `if:` jak pozostałe (strażnik tools/rust-testy-po-lint.mjs).
- TESTY KLIENTA (od wip efeaf1f8a): zmiana w rust-port/engine uruchamia w CI testy client (ok. 12 min) i view-model. Przed końcem etapu Operatora uruchom raz `cargo +1.100.1 test --locked` w rust-port/client; bramki-przed-push robią to tylko z --pelne.

## DOPISEK, RUNDA 2 (to samo ID)
Runda 1 zostawiła rdzeń i niedokończone kryteria. BLOCK nie miał blokady zewnętrznej: niedokończona praca to zadanie tej rundy, nie powód do zatrzymania.
1. K3: generator .mjs uruchamiający kod pinu (playerState.ts, research.ts i zależności; esbuild: /tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js, bez kopiowania do repo) i wektory w tests/p6_badania_gracza_vectors/, zakres jak w K3. Oczekiwania pisane ręcznie zostają tylko tam, gdzie web nie ma czystej funkcji (z linią webu).
2. K2: komenda odczytu get_human_research w moście, na końcu listy: pula, cel, koszt, postęp, tury do końca, plan, technologie ze stanem (zbadana, dostępna, w planie, niedostępna). Bez tekstów po polsku; tylko odczyt, bez zmiany stanu.
3. K5: po turze gracz zleca komendą budynek ORAZ ulepszenie, których przed badaniem komenda odmawiała z powodu technologii.
4. K6: zapis, odczyt i dalsza tura dają ten sam stan co bez zapisu, z wyjątkiem jawnego celu (web go nie zapisuje).
5. K7 i K8: testy cofnięcia badań przy niekompletnej kolejce faz oraz odmowy komend badań w trakcie bitwy oblężniczej.
6. Kolejność względem badań AI (luka 6 z raportu): przyjęta, bo pule i zbiory są rozłączne. Dodaj jeden test, że zamiana kolejności nie zmienia wyniku tury, albo wskaż miejsce, w którym zmienia.
7. Pomiar PRZED: wystarczy lista testów, które na bazie nie istnieją lub są czerwone; pełny przebieg bazy nie jest wymagany.
8. Dołącz świeży wip (git fetch i git merge FETCH_HEAD w tym worktree; tests/suites tylko generatorem), potem jeden pełny test silnika, clippy, fmt, testy klienta i node tools/bramki-przed-push.mjs --base <SHA dołączonego wip>. Rust 1.97.0 nie jest wymagany; obowiązują 1.100.1 i check na 1.88.0.

## WZNOWIENIE 2026-12-30 (po limicie użycia; to samo ID i ta sama runda)
Dołączony wip e5fad4d3f; to jest baza bramek: `node tools/bramki-przed-push.mjs --base e5fad4d3f`. Logów testów nie commituj (streszczenie w raporcie wystarcza).
Rozstrzygnięcia działu do ustaleń Evaluatora r2:
1. Kolejność (ustalenie 1): zrób jak web, main.ts:38990 → 39013 → akcje AI: badania AI, krok człowieka, akcje AI, z tym samym cofaniem. Zastępuje punkt 6 dopisku RUNDA 2.
2. Fotele (ustalenie 2): port ma dziś jednego człowieka (turn_war_inputs.rs:82), a web prowadzi krok badań tylko dla głównego fotela (komentarz main.ts:39005-39011). Mapa per fotel w stanie wystarcza; komendy dla wielu foteli robi poz. 33 HOT-SEAT. Wpisz to jako jawne ograniczenie; nie jest to powód do FAIL.

## ROZSTRZYGNIĘCIE PO FINAL CONTROL R2 (2026-12-30, dział D6)

F1: allowlista rozszerzona o `rust-port/engine/src/domain/ai_turn_exec.rs`, tylko w zakresie podziału fazy AI wokół kroku badań człowieka (kolejność jak web, pin 07d2fbd72). To sprawa techniczna działu, nie decyzja właściciela. F2 i F3 do poprawy w rundzie 3.
