# DISPATCH R-CLAUDE-D6-TURA-EKONOMIA-20261231
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: haiku/medium; rundy 6-10 sonnet/medium

## WYZWALACZ
Orkiestrator oddał D6 ekonomię i produkcję w turze (jego R-CLAUDE-P6-TURA-EKONOMIA-20261231: BLOCK bez kodu). Rozpoznanie: git show 6a02f8aa4 (dyspozycje/autobot/runs/R-CLAUDE-P6-TURA-EKONOMIA-20261231/10-operator-r1.md).

## GOAL
advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.

## ETAPY (commit po każdym kroku; każdy zielony etap jest wartościowym wynikiem)
A. GameEconomyContext z PlayableState na adapterze z poz. 17 etap A (turn_economy_loop.rs, city_science_by_city; nie pisz drugiego adaptera). Dane statyczne z pinu już obecne w porcie; czego stan nie ma, to wartość startowa nowej gry z webu (z linią) albo jawna luka.
B. run_economy_tick_for_game(_with_food) w fazie Economy advance_turn. Nauka i inne skutki nie mogą się dublować z tym, co tura już robi.
C. advance_production dla city_prod_by_city w tej samej fazie, w kolejności webu (main.ts:38130 runWorldEndTurn, :38356, :35057-35246, :36009, :39930 - potwierdź na pinie).
Gdy całość nie mieści się w rundzie: zrób A i B, C w następnej. Status PASS-WITH-NOTES z listą braków; BLOCK tylko przy błędzie środowiska. Rozmiar pracy nie jest powodem do BLOCK.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela web -> port z liniami webu i kolejnością faz.
K2. Wektory z generatora .mjs uruchamiającego kod pinu (tests/p6_ekonomia_vectors/, bez ręcznej edycji; wzór tests/p6_produkcja_vectors/gen-nauka.mjs).
K3. Test przez advance_turn na zwykłej nowej grze (PlayableGame::new, miasto założone komendą): po N turach ludność, skarbiec i kolejka budowy jak w wektorach.
K4. Sejw i dalsza tura dają ten sam stan co bez zapisu.
K5. Istniejące testy zielone bez łagodzenia; zmiana oczekiwań tylko z linią webu.
K6. Lista luk wobec webu z plikiem i linią.

## ALLOWLISTA
rust-port/engine/src/domain/: playable.rs i podmoduły, turn_economy*.rs, economy_*.rs, city_growth.rs, production_queue.rs, player_production.rs, ai_turn_research.rs, player_research.rs; rust-port/engine/tests/p6_ekonomia*.rs i p6_ekonomia_vectors/**; tests/suites/** i blok w engine/Cargo.toml wyłącznie generatorem; istniejące testy tylko zgodnie z K5; dyspozycje/autobot/runs/R-CLAUDE-D6-TURA-EKONOMIA-20261231/**.
Zakaz: gra/, src-tauri/src/gpu3d, render_frame i DTO, mapgen, renderer.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ekonomia, gałąź claude-wip/d6-tura-ekonomia, baza bad21376af (poz. 17 etap A + wip). CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Istnienie funkcji ekonomii w porcie nie dowodzi, że tura je woła: dowodem jest wynik advance_turn w teście. Liczby oczekiwane pochodzą z kodu pinu.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha. Bez npm run build i npm run dev w gra/.

## BRAMKI
cargo +1.100.1 test --locked --no-fail-fast (engine) i testy rust-port/client raz w etapie Operatora; clippy --all-targets -D warnings, fmt --check, git diff --check; generate.py, --check, test_generate.py; node tools/bramki-przed-push.mjs --base bad21376af. Raport każdego etapu w katalogu runs, commit.
esbuild dla generatora: /tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js.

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

## Dopisek działu D6 przed rundą 5 (rozstrzygnięcia wg weba, pin 07d2fbd72 — nie pytaj o to ponownie)

- L12 (skarbiec AI bez wpisu): jak web `main.ts:38958` (`?? 0`). Oczekiwania testów portu (np. p6_kapitulacja), które przypinają inne zachowanie, popraw z odnośnikiem do linii webu.
- 9 czerwonych testów (K5): każdy napraw — albo błąd w porcie, albo oczekiwanie przypinające starą lukę (brak ekonomii w turze). Zmiana oczekiwania tylko z wyrocznią z pinu (generator, nie ręcznie) albo linią webu w komentarzu; żadnych #[ignore] i osłabiania asercji. Zmiany w tych plikach testów są w allowliście.
- Kolejność: B2 i C w fazie Economy → K2 generator i wektory → K3 test N tur → naprawa testów → pełne bramki. Commit po każdym kroku; co niezrobione, wypisz do następnej rundy.
- Trailer commita: Co-Authored-By zgodnie ze zleceniem etapu.

## Dopisek D6 po rundzie 6 (decyzja działu)
Allowlista rozszerzona o jeden wiersz zależności `serde_json` w `rust-port/engine/Cargo.toml` (`features = ["float_roundtrip"]`).
Powód: web (JSON.parse) odtwarza liczby dokładnie, więc zapis/wczytanie musi być bajt w bajt. To część zakresu D6-44 wykonana tutaj.
Tolerancję 1e-9 w teście K4 można zastąpić porównaniem dokładnym.
