# DISPATCH R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: haiku/medium; rundy 6-10 sonnet/medium

## WYZWALACZ
Pozycja 77 rejestru D6 (wolne miejsce w puli trzech tematów).

## GOAL
Gracz rozwiązuje własną jednostkę komendą mostu, a ludzie i 100% surowców werbunku wracają do puli państwa, bez zwrotu Pieniądza, jak web (gra/src/main.ts:7327-7345, 25671, pin 07d2fbd72). Stan portu: brak komendy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela webu: wszystkie skutki rozwiązania jednostki (co wraca, co znika, warunki odmowy, wpływ na stos/armię) z liniami; każdy odwzorowany albo jawna luka.
K2. Test przez komendę mostu: rozwiązanie zmienia stan jak web; cudza lub nieistniejąca jednostka = odmowa z kodem, stan bez zmian.
K3. Zapis i odczyt po rozwiązaniu daje ten sam stan.
K4. bridge_contract i typy frontu zgodne.

## ALLOWLISTA
rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/: nowy mały moduł (mod.rs), playable.rs (tylko wywołania); rust-port/engine/tests/p6_rozwiazanie*.rs; tests/suites/** i Cargo.toml wyłącznie generatorem; rust-port/client/src/** i src-tauri/frontend-v2/src/controller/bridgeTypes* tylko gdy wymaga tego nowa komenda; dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/**.
Zakaz: gra/, src-tauri/src/gpu3d, render_frame i DTO klatki, mapgen, renderer. Przycisk w UI nie należy do tematu.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-rozwiazanie, gałąź claude-wip/d6-rozwiazanie, baza 1e338101cb. CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0; target usuwany po etapie (mało dysku).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test musi iść przez komendę mostu; nie ustawiaj oczekiwanego stanu ręcznie. Wartości zwrotu bierz z danych jednostek, nie zgaduj.

## BRAMKI
Pełny cargo +1.100.1 test --locked --no-fail-fast engine RAZ w etapie Operatora (CARGO_BUILD_JOBS=2), pozostałe role testy tematu i bridge_contract; clippy -D warnings, fmt --check, git diff --check, testy klienta, generate.py --check, node tools/bramki-przed-push.mjs --base 1e338101cb. Raport każdego etapu w katalogu runs, commit.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha.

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

## Dopisek działu D6 po rundzie 1 (rozstrzygnięcie zarzutów 1, 4, 5 — nie jest to decyzja właściciela)

1. GOAL w tym temacie jest CZĘŚCIOWY co do surowców: zwrot 100% surowców werbunku (web `disbandStockRefundCredit`) wymaga zapisu `stockPaid` przy werbunku, którego port nie ma. To jawna luka (K1). Nie jest jeszcze zapisana w rejestrze repo: `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` poz. 107 to inny wpis (BRAMKI-OPISY-NIEAKTUALNE). Wpis tej luki (zależność od D6-29) zapisuje orkiestrator, bo plik jest poza allowlistą tematu. Zasady webu się nie zmienia.
2. Guard `ensure_no_siege_battle` zostaje jako udokumentowane ograniczenie portu (test odmowy).
4. Ostrzeżenia i18n z pełnego ID tematu — przyjęte.
5. `domain/mod.rs`, `tests/bridge_contract.rs` i guard+wywołanie w `playable.rs` — dopisane do allowlisty.

## Dopisek działu D6 przed FC rundy 2 (rozstrzygnięcia wg zasady właściciela „najpierw web”, nie nowa decyzja właściciela)

- Luka stockPaid: wpis ISTNIEJE w rejestrze D6 na gałęzi rust-port-wip/civ3-claude-20261220 jako „107. ROZWIAZANIE-ZWROT-SUROWCOW” (sekcja D6, ok. linii 617; numer 107 w sekcji innego działu to inny temat). Sprawdź: `git show origin/rust-port-wip/civ3-claude-20261220:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`. Zwrot surowców robi poz. 107 po D6-29; ten temat oddaje część: ludzie, usunięcie, oblężenie, odmowy, sejw. Kierunek jest wg weba (100%), więc nie ma pytania do właściciela.
- Guard bitwy oblężenia: przyjęty przez dział jako ograniczenie portu (usunięcie jednostki w środku aktywnej bitwy zostawiłoby bitwę z nieistniejącą jednostką); udokumentowany i przetestowany.
- domain/mod.rs, bridge_contract.rs: w allowliście. Unia TS 27 vs 40: dług sprzed tematu, należy do D3 (most/front), dział zgłosi orkiestratorowi.
