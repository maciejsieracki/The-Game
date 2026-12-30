# DISPATCH R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (pozycja 63 D6)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/medium (zasada od 2026-12-30)

## WYZWALACZ
Pomiar D3-38: silnik ma 17 reguł przewag, web na pinie 18. Brakuje dokładnie jednego wiersza: Falangite → Spearman, +30%, Atak, potwierdzone. Priorytet 1 repinów (orkiestrator).

## GOAL
rust-port/engine/data/counters.json jest bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72, a Falangite atakujący Spearman dostaje w walce silnika ten sam mnożnik co w webie.

## NAJPIERW
Web (git show 07d2fbd72:...): gra/data/counters.json; gra/src/game/combat.ts:520-600 (odczyt premii i counterMultiplier), 893, 988-989; gra/src/battle/battleScene.ts:1329-1352 (normCounters), 8956, 8987.
Port: src/data/units_combat.rs:18, 348, 366 (plik i komentarz o 17 regułach); src/domain/combat.rs ok. 186 (przewagi wpisane w kod, komentarz o pinie); src/domain/siege_battle_adapter_unit.rs:972-1079 (norm_counters, counter_multiplier_pin); siege_battle_session.rs:176; testy data_compliance.rs:355, 850, 934, data_units_combat.rs:127, combat.rs:63, p6_counter_falangita.rs, p6_k5loop_wiring_a_pin.rs (pin_data.json).
Ustal, skąd każda ścieżka walki portu bierze przewagi: z pliku czy z kodu. Jeśli reguła Falangite już działa z kodu, zapisz to wprost: repin nie może dać premii dwa razy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. counters.json równy pinowi bajt w bajt (cmp); w raporcie diff starego pliku.
K2. Tabela: ścieżka walki portu (szturm, bitwa automatyczna, atak AI, podgląd siły) → źródło przewag → wynik Falangite → Spearman przed i po, wobec webu.
K3. Test czerwony na starym pliku i zielony na nowym: liczba reguł 18 oraz mnożnik 1.30 przez ścieżkę czytającą plik. Test, że żadna ścieżka nie liczy premii podwójnie.
K4. Wszystkie wektory i dane pochodne zależne od counters.json wygenerowane ponownie ich własnym generatorem z kodu pinu, bez ręcznej edycji; lista plików z powodem, a dla niezmienionych dowód, że nie zależą od tej reguły.
K5. Komentarze i asercje z liczbą 17 poprawione.

## POZA ZAKRESEM
combat-params.json (poz. 64), inne pliki danych, zasady walki poza przewagami (poz. 16).

## ALLOWLISTA
rust-port/engine/data/counters.json i dane pochodne zależne od niego; src/data/units_combat.rs i src/domain/combat.rs, siege_battle_adapter_unit.rs (komentarze; kod tylko przy wykazanej różnicy wobec webu); rust-port/engine/tests/** (nowy p6_repin_counters.rs, testy przypinające 17, wektory z generatorów); tests/suites/** i blok w engine/Cargo.toml wyłącznie generatorem; tools/i18n/kod-en-dopuszczenia.tsv; dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225/**.
Zakaz: gra/, render, DTO, mapgen, gpu3d.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-counters, gałąź claude-wip/d6-repin-counters, baza 05d11581d. CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielone testy po podmianie pliku nie dowodzą skutku w walce: pokaż mnożnik na ścieżce, która czyta plik. Skutku w grze, którego nie zmierzono, nie zgłaszaj.

## CO JEST WADĄ
Blokuje: różnica wobec pinu, podwójna premia, wektor zmieniony ręcznie, naruszenie allowlisty, czerwona bramka, brak raportu w commicie. Styl i przesunięte numery linii to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha.

## BRAMKI
Pełny cargo +1.100.1 test --locked --no-fail-fast silnika RAZ po ostatniej zmianie w etapie Operatora, CARGO_BUILD_JOBS=2; pozostałe role: testy tematu i walki. clippy --all-targets -D warnings, fmt --check, git diff --check; cargo +1.88.0 check biblioteki. tests/suites/generate.py --check. node tools/bramki-przed-push.mjs --base 05d11581d. Raport etapu zapisz w katalogu runs i zatwierdź commitem.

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

## WZNOWIENIE 2026-12-30
Dołączony wip 8806a6b28. Toolchain jawnie cargo +1.100.1. Reguła KOD-EN obowiązuje.

## ROZSTRZYGNIĘCIE DZIAŁU D6 (po obronie r2): K4 i counter-multipliers.json
To sprawa techniczna działu, nie decyzja o grze (web nie ma takiego pliku pochodnego), więc nie idzie do właściciela. Przyjęty wariant (a): rust-port/engine/data/derived/counter-multipliers.json zostaje bez regeneracji. Warunek zmierzony w obronie r2: typy identyczne i pary 64/64 równe wyjściu generatora na pinie 07d2fbd72; surowe wyjście generatora nie parsuje się (derived.rs, deny_unknown_fields, brak meta). K4 dla tego jednego pliku uznaje się za spełnione z tym wyjątkiem; stare meta.pin_web trafia do raportu jako uwaga. Nie zmieniać derived.rs ani generatora.
