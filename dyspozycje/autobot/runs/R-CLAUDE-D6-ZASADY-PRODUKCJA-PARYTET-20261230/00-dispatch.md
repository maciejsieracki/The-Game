# DISPATCH R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: haiku/medium; rundy 6-10 sonnet/medium

## WYZWALACZ
Kolejka orkiestratora 2026-12-25 (75 → 17 → 47) i D6-75: badania gracza i AI mają wspólne źródło dochodu nauki city_economy_science (ai_turn_research.rs:414), które zwraca 0, więc w zwykłej grze badania stoją.

## GOAL
Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w wersji webowej (pin 07d2fbd72): w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania, a produkcja i wzrost zgadzają się z webem w teście tabelarycznym.

## NAJPIERW (web, git show 07d2fbd72:...)
Tabela z liniami: wartość → funkcja webu → wejścia → skutek na koniec tury, dla nauki, produkcji i wzrostu (gra/src/game/cities.ts, gra/src/main.ts koniec tury, computeView w panelu miasta, economy*). W porcie istnieją moduły turn_economy*, economy_yield, city_growth, economy_city_*: ustal, co już jest wołane przez advance_turn, i podłącz, nie pisz drugi raz.

## ZAKRES
(1) NAJPIERW city_economy_science: dochód nauki z miast właściciela w jednym miejscu dla człowieka i AI, jak web (premie trudności tylko tam, gdzie web je dolicza). (2) Test tabelaryczny produkcji i wzrostu miast wobec webu i poprawki wykazanych różnic. Pola miasta wymagane przez wzór, których PlayableCity nie ma (racje, okolica, podział handlu i pracy, magazyn żywności): wartość startowa webu (cities.ts:1348-1400) i jawna lista w raporcie; dodanie tych pól to poz. 47, nie tutaj.
Poza zakresem, tylko wypisać: pola i sejw miasta (poz. 47), komendy gracza dla miasta (poz. 80-84), bunt, DTO i ekrany (D3).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela webu kompletna z liniami.
K2. Wektory z generatora .mjs uruchamiającego kod pinu (tests/p6_produkcja_vectors/, bez ręcznej edycji) dla nauki, produkcji i wzrostu, co najmniej 3 różne miasta, trudności i tempa tam, gdzie wpływają.
K3. Test przez advance_turn na zwykłej nowej grze (PlayableGame::new, miasto założone komendą): pula nauki gracza rośnie o wartość z wektora i po odpowiedniej liczbie tur kończy badanie bez wstawiania czegokolwiek do stanu; AI też dostaje naukę ze swoich miast.
K4. Brak wartości zastępczych: nauka właściciela bez miast = jak web.
K5. Istniejące testy zielone bez łagodzenia; zmiana oczekiwań tylko z linią webu, która to uzasadnia.
K6. Sejw i dalsza tura dają ten sam stan co bez zapisu (z wyjątkiem pól, których web nie zapisuje).
K7. Lista luk wobec webu z plikiem i linią.

## ALLOWLISTA
rust-port/engine/src/domain/: ai_turn_research.rs, player_research.rs, playable.rs i jego podmoduły, turn_economy*.rs, economy_*.rs, city_growth.rs, city_panel.rs, city_view.rs; rust-port/engine/tests/p6_produkcja*.rs i p6_produkcja_vectors/**; tests/suites/** i blok w engine/Cargo.toml wyłącznie generatorem; istniejące testy tylko zgodnie z K5; dyspozycje/autobot/runs/R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230/**.
Zakaz: gra/, src-tauri/src/gpu3d (D2), render_frame i DTO (D3), mapgen (D4), renderer (D1).

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja, gałąź claude-wip/d6-produkcja, baza 6aa99e606d (stan po D6-75). CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Istnienie funkcji ekonomii w porcie nie dowodzi, że tura je woła: dowodem jest wynik advance_turn w teście. Liczby oczekiwane pochodzą z kodu pinu, nie z wyniku portu.

## CO JEST WADĄ
Niezgodność z webem, test omijający advance_turn w K3, wartość przyjęta po cichu, naruszenie allowlisty, czerwona bramka, brak raportu w commicie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi, limit 10 rund.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha. Bez `npm run build` i `npm run dev` w gra/.

## BRAMKI
Pełny cargo +1.100.1 test --locked --no-fail-fast (engine) raz w etapie Operatora; testy rust-port/client raz; clippy --all-targets -D warnings, fmt --check, git diff --check; python3 tests/suites/generate.py, --check, test_generate.py; node tools/bramki-przed-push.mjs --base 6aa99e606d. Raport każdego etapu w katalogu runs, zatwierdzony commitem.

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

## DOPISEK, RUNDA 2 (dział D6, to samo ID)
BLOCK z rundy 1 nie miał blokady zewnętrznej: rozmiar pracy nie jest powodem do BLOCK. Wykonaj ją w tej rundzie, commitując po kawałku.
Kolejność: (1) podłącz istniejącą ekonomię miast (turn_economy_wire.rs:234 run_economy_tick_for_game / _with_food, sum_economy_for_owner) do advance_turn tak, by nauka z miast trafiała do city_economy_science dla gracza i AI, w kolejności jak runWorldEndTurn w webie; zmapuj wejścia GameEconomyContext z PlayableState (wartości, których stan nie ma: startowe z webu, wypisane w raporcie). Sprawdź, jakie INNE skutki ma ten krok (żywność, złoto, produkcja): nie mogą dublować się z tym, co advance_turn już robi; skutki inne niż nauka włączaj tylko wtedy, gdy są zgodne z webem i pokryte testem. (2) K3 i K6. (3) Wektory produkcji i wzrostu (K2) i poprawki różnic. Jeśli czegoś nie da się skończyć, oddaj to, co działa i jest zielone, ze statusem PASS-WITH-NOTES i listą braków; oceni to Evaluator.

## DOPISEK, RUNDA 3 (rozstrzygnięcie działu D6, to samo ID)
Pytania do właściciela nie ma. Rejestr rozdziela pracę: stan i przeliczanie szlaków handlowych robi poz. 60 (SZLAKI-POLA-ROBOTNIKOW-STAN, część 1, po poz. 52), a ten temat robi resztę. Dlatego:
1. Trasy: przekaż do wejść ekonomii PUSTĄ listę tras w jednej nazwanej funkcji z komentarzem po angielsku, że stan tras dochodzi w poz. 60; dochód z tras jest jawną luką w K7. To nie jest naruszenie K4: luka jest nazwana i ma właściciela. Sprawdź w webie, kiedy lista tras jest pusta (technologia Wymiana, kontakt), i wpisz to do raportu. trade.rs zostaje poza allowlistą.
2. Pozostałe wejścia GameEconomyContext, których PlayableState nie ma (pending_manual_work_tax, racje, okolica, podziały, dostęp do złota, etykiety imperium): wartość startowa webu (cities.ts:1348-1400 i odpowiednie miejsca main.ts) wpisana jawnie, każda z linią webu w tabeli raportu. Brak pola nie jest powodem BLOCK.
3. Teraz napisz kod: wiązanie w advance_turn, K3, K6, potem K2. Commituj po każdym kroku. BLOCK wolno dać tylko przy błędzie środowiska; niedokończone elementy to PASS-WITH-NOTES z listą.

## DOPISEK, RUNDA 4 (dział D6, to samo ID): TYLKO JEDEN MAŁY KROK
Teza z rundy 3, że stan nie ma miast z budynkami, jest błędna: budynki są w PlayableState (playable.rs:1363, buildings_by_city), populacja w PlayableCity, a liczenie plonów miasta istnieje (economy_yield.rs:471, 726, 938). Ten dopisek ZASTĘPUJE zakres i kryteria K2, K3 (część o produkcji i wzroście), K6 i K7 dla tej rundy.
Zrób wyłącznie: city_economy_science(state, owner) = suma nauki z miast właściciela, policzona istniejącą funkcją plonów miasta (bez pełnego ticku ekonomii, bez tras, bez żywności, produkcji i wzrostu). Wejścia, których stan nie ma (racje, okolica, wybór pól, podział handlu), bierz jako wartości startowe nowo założonego miasta w webie (cities.ts:1348-1400 i sposób przydziału pól w computeView) i wypisz każdą z linią webu. Zacznij od przeczytania, jak web liczy nauka dla nowego miasta.
Test (rust-port/engine/tests/p6_produkcja_nauka.rs): nowa gra, miasto założone komendą, advance_turn; pula nauki gracza rośnie o liczbę równą wynikowi kodu webu dla takiego miasta; właściciel bez miast dostaje 0. Uruchom cargo +1.100.1 test dla nowego testu i testów badań, potem pełny test silnika, clippy, fmt, generator tests/suites. Commit.
Produkcja i wzrost miast: poza tym etapem, wpisz do raportu jako następny krok. Status PASS-WITH-NOTES, gdy krok jest zielony. BLOCK tylko przy błędzie środowiska.

## DOPISEK, RUNDA 5 (dział D6, to samo ID)
Odpowiedź na pytanie z rundy 4: wariant (a). Zgoda na adapter i generator nie była potrzebna: turn_economy_loop.rs (turn_economy*.rs) i tests/p6_produkcja_vectors/** są już w allowliście. Teraz etap A: (1) adapter PlayableState -> wejścia plonów miasta (publiczna funkcja w turn_economy_loop.rs albo nowy turn_economy_*.rs; mapa i tereny z sesji, jak robią to inne adaptery *_playable.rs); (2) generator .mjs z kodu pinu dla nauki nowego miasta (wzór: dyspozycje/autobot/runs/R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q4-Q1/gen-p6-adv-q4-vectors.mjs; esbuild: /tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js); (3) city_economy_science i test przez advance_turn; (4) bramki. Commituj po każdym punkcie, także częściową pracę. Kod w toku jest lepszy niż raport o tym, czego brakuje. Etap B (produkcja i wzrost) w następnej rundzie.

## DOPISEK, RUNDA 6 (dział D6, to samo ID; wg zasady właściciela rundy 6-10 robi Sonnet medium)
Podział A/B przyjęty: w tej rundzie cały etap A (adapter, generator wartości z pinu, city_economy_science, test przez advance_turn, bramki), commit po każdym kroku. Allowlista rozszerzona o player_production.rs (tylko udostępnienie albo przeniesienie build_map_of, bez zmiany działania). Zakres i kryteria jak w dopisku RUNDA 4 (bez produkcji i wzrostu; te są etapem B, osobna runda po PASS etapu A). Produkcja i wzrost nie są wtedy wadą etapu A.
