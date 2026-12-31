STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (poz. 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72; Falangite atakujący Spearman dostaje w walce silnika mnożnik 1.30 jak w webie, bez podwójnej premii.
ZMIANY/COMMIT: Final Control r4 na a8188e73dbbbf1cea6ccfdd3d8a801223d58b577 (gałąź claude-wip/d6-repin-counters). Baza diffu tematu: f579ecb185^ (pierwszy commit D6-63). Zakres D6 poza katalogiem runs (allowlista, 11 plików): rust-port/engine/data/counters.json; rust-port/engine/data/derived/counter-multipliers.json; rust-port/engine/src/data/units_combat.rs; rust-port/engine/tests/data_units_combat.rs; rust-port/engine/tests/p6_repin_counter_derived_adapter.mjs; rust-port/engine/tests/p6_repin_counters.rs; rust-port/engine/tests/suites/README.md; rust-port/engine/tests/suites/g09.rs, g10.rs, g11.rs, g12.rs. Wszystkie w allowlisty (dispatch, sekcja ALLOWLISTA). Poza allowlistą: brak (gra/, derived.rs, generator, DTO, mapgen, gpu3d nietknięte). Uwaga: `git diff --name-only 05d11581d HEAD` pokazuje ~310 plików, bo gałąź zawiera wcześniej scalone wip innych tematów; zakres tematu mierzono po commitach D6-63. FC nie zmieniał kodu, nie commitował; worktree FC usunięty.

TESTY (pomiar FC, wykonany w tej rundzie na a8188e73):
  - `cargo +1.100.1 test --locked --no-fail-fast` w rust-port/engine, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR poza repo (usunięty po pomiarze): EXIT 0; 53 bloki „test result”; suma passed=5836, failed=0, ignored=8; brak FAILED/panicked.
  - Testy celowane z tego przebiegu: p6_repin_counters 8/8 ok; counter_multipliers 5 ok; p6_counter_falangita 4 ok.
  - `cargo +1.100.1 fmt --check` (rust-port/engine): EXIT 0.
  - `git diff --check 05d11581d HEAD -- rust-port`: EXIT 0.
  - `python3 rust-port/engine/tests/suites/generate.py --check`: OK.
  - Nie zmierzono przez FC: clippy --all-targets -D warnings (kod Rust nie zmienił się od r3, Operator r3 podaje EXIT 0); cargo +1.88.0 check (Operator r3, EXIT 0); klienty i pełna bramka tematu (patrz K-bramka).
  - Log FC: /tmp/claude-0/s/681008379446/scratchpad/fc-r4-fulltest.log (usunięty z worktree; plik pozostaje poza repo).

BLOKADY: brak blokad technicznych dla tego etapu. Bramka tematu `node tools/bramki-przed-push.mjs --base 05d11581d` NIEPEŁNA (EXIT 2 w R3; 19 kroków CI-only/długich nie uruchomionych). FC jej nie uruchamiał ponownie w całości. Nie przedstawiać jako zielonej.

RUNDY: 4/10. Ostatni werdykt FC: PASS-WITH-NOTES (21-final-control-r3.md) z ustaleniami 1-4 do naprawy przed integracją. Ta runda: rozstrzygnięcie zarzutów r4 i pomiar K1-K5 na a8188e73.
NASTĘPNY KROK: integracja wyłącznie przez orkiestrator po READY_FOR_DEPLOY-warunkach z ustaleń poniżej (pełna bramka tematu zielona w --pelne albo w CI; uzgodnienie zapisów Operatora). Deploy/push: osobna autoryzacja.
DEPLOY/PUSH: NIE WYKONANO

## 1. TABELA KRYTERIÓW KOŃCA (K1-K5 z dispatchu i z dopisków rund), pomiar na a8188e73

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: counters.json równy pinowi bajt w bajt | `git show 07d2fbd72:gra/data/counters.json \| cmp - rust-port/engine/data/counters.json` → równe; sha256 ebb07f4e554ae416f2b5a9a8be8cc00876e94ec1a34eb94eb245205ac094d129 | spełnione |
| K1: diff starego pliku | `git show 05d11581d:rust-port/engine/data/counters.json \| diff - <(git show 07d2fbd72:...)` → jeden hunk: dopisana reguła {Falangite, Spearman, +30%, Atak, potwierdzone}; liczba reguł 17 → 18 (`python3` na pliku: 18 wpisów) | spełnione |
| K2: tabela ścieżek walki portu (szturm, bitwa automatyczna, atak AI, podgląd siły) → źródło przewag → wynik Falangite→Spearman przed/po wobec webu | Szturm (sesja oblężenia): siege_battle_session.rs:995-1013 counter_matrix / counter_multiplier_pin na data.counters z counters.json (norm_counters(COUNTERS_JSON)); test siege_path_gives_falangite_spearman_1_30 zielony (1.0 → 1.30; web battleScene.ts:8956 = counters.json = 1.30). Bitwa automatyczna (instant resolver, web computeInstantResult → resolveCombat combat.ts:988-989 z counters): port siege_tactics_instant / ta sama sesja, źródło counters.json, 1.0 → 1.30 wg kodu; pomiar end-to-end NIEZMIERZONE. Atak AI: FC grep w pinie: auto-battle-power.ts i unit-power.ts bez tokenu „counter”; port ai_turn_attack.rs używa field_power bez tabeli → 1.0 przed i po, zgodnie z webem (statycznie). Podgląd siły: port unit_power::field_power bez parametru przewag; web armyFieldPower/hpWeightedFieldPower bez „counter” → 1.0 przed i po (statycznie). | spełnione dla szturmu (zmierzone testem i kodem); bitwa automatyczna, atak AI i podgląd siły spełnione tylko statycznie, oznaczone jako NIEZMIERZONE end-to-end (patrz pkt 3 niżej) |
| K2: źródło dla combat::resolve (derived) | effective_strength → counter_multiplier → counter_multiplier_value (derived 1.30); grep FC: brak produkcyjnego wywołania resolve/resolve_combat/effective_strength poza combat.rs (plik playable.rs:1512 sam to potwierdza) | spełnione jako fakt strukturalny; ścieżka nieużywana w produkcji |
| K3: test czerwony na starym pliku i zielony na nowym: 18 reguł i mnożnik 1.30 przez ścieżkę czytającą plik | Nowy plik: 8/8 zielone w pełnym przebiegu. Stary plik: Operator r2 (log obrony r2) 4/4 FAILED (got 1, expected 1.30) na 8806a6b28. FC nie powtórzył pomiaru na starym pliku; logicznie counters_file_has_18_rules (18 vs 17) i siege_path_gives_falangite_spearman_1_30 (brak wiersza → 1.0) muszą być czerwone na starym pliku. | spełnione (pomiar r2 + wynik logiczny; pomiar FC na starym pliku nie wykonany) |
| K3: żadna ścieżka nie liczy premii podwójnie | Testy explicit_unit_bonus_is_used_once_not_multiplied_by_table, falangite_strength_with_unit_bonus_is_not_stacked, several_opposing_types_take_the_largest_factor_not_a_sum: zielone, także na starym pliku (nie czytają counters.json). Dowód strukturalny: grep produkcji (pkt 2 w tabeli K2) i fold(max) w combat.rs effective_strength. | spełnione jako dowód strukturalny; testy są testami strażnika (pkt 3 niżej) |
| K4: wszystkie wektory i dane pochodne zależne od counters.json wygenerowane ponownie ich generatorem z pinu, bez ręcznej edycji | (a) derived: git archive 07d2fbd72 gra/src gra/data → gen-counter-web.mjs (--experimental-transform-types, gen-loader-register.mjs) → pary=64, typy=8 → p6_repin_counter_derived_adapter.mjs ... 07d2fbd72 → `cmp` z committed counter-multipliers.json: BYTE-EQUAL. (b) `node rust-port/engine/tests/p6_counter_falangita_gen.mjs` → `git status` czysty (BYTE-EQUAL). (c) `node rust-port/engine/tests/p6_k5loop_adapter_gen.mjs` → czysty. (d) `node rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs` (EXIT 0) → czysty. (e) suites/generate.py --check OK. | spełnione |
| K4: lista plików z powodem; dla niezmienionych dowód, że nie zależą od reguły | Dowód dla pozostałych plików (r3d_bitwa_dto_gen, p6_siege_tactics_*, p6_combat_melee, p4_1i3_actions, p6_k5loop_tags_rest): wg obrony r3 generatory używają ctrOf/hasza lub counters: [], nie czytają counters.json; FC grep: pliki czytające counters.json w rust-port/engine/tests to te z pkt (b)-(d) oraz r3d_bitwa_dto_gen.mjs (tylko patch ładowania). | spełnione |
| K5: komentarze i asercje z liczbą 17 poprawione | `grep` po units_combat.rs, data_units_combat.rs, combat.rs, siege_battle_adapter_unit.rs, siege_battle_session.rs, data_compliance.rs, p6_* i combat.rs (testy) pod kątem 17 w kontekście reguł/counter: 0 trafień; units_combat.rs i data_units_combat.rs mówią 18 | spełnione |
| Dopisek: KOD-EN | `node tools/i18n/check-new-code-en.mjs --base 05d11581d --head HEAD --mode error` → new-code-en 0 hit, 0 warning | spełnione |
| Dopisek: bramka tematu zielona | Gate EXIT 2 w R3, 23 kroki zielone, 19 CI-only/długich niewykonanych; FC nie uruchomił ponownie | niespełnione (gate nie zielony; nie może być tak przedstawiony) |

Kryteria niemierzalne w tej rundzie, wymienione osobno:
- Skutek w grze (end-to-end) dla bitwy automatycznej, ataku AI i podglądu siły: wymaga uruchomienia sceny/gry, czego dispatch nie wymaga w tej rundzie; nie wykonano (natywna aplikacja Tauri nie była uruchamiana).
- Pełna bramka tematu (19 kroków CI-only): wymaga --pelne albo CI, poza zakresem FC.
- Stary plik w K3 (czerwony przebieg): nie powtórzony przez FC; podstawa: log r2 i wynik logiczny.

## 2. ROZSTRZYGNIĘCIE ZARZUTÓW (numer = numer zarzutu)

1. NAPRAW (zmierzone przez FC). Zarzut słuszny: pełny przebieg w R3 (5836) poprzedzał rustfmt i zmianę meta w counter-multipliers.json (zapis 18-operator-r3.md, TESTY). Obrona r4 wykonała pełny przebieg po ostatniej zmianie; FC powtórzył go niezależnie na a8188e73: 5836 passed, 0 failed, EXIT 0, fmt --check EXIT 0. Ustalenie: stary zapis z R3 jest nieaktualny. Do zachowania w zapisach: wpis z R3 należy oznaczyć jako zastąpiony (patrz pkt 2 niżej).
2. ODDAL. Nazwy zmiennych w adapterze zostały przemianowane (gen→generated) i komentarze są po angielsku; checker KOD-EN daje 0 trafień. Polskie klucze JSON (typy, pary, mnoznik, atakujacy, zrodlo_web, wygenerowano) są schematem derived (deny_unknown_fields) i generatora; zmiana wymagałaby zmiany schematu poza tematem. Każdy taki klucz ma dopisek i18n-allow. Uwaga nit: komentarz w linii 13 adaptera wymienia polskie klucze bez dopisku; checker tego nie zgłasza, nie jest to blokada.
3. NAPRAW (już wykonane). Trzy testy bez podwójnej premii są zielone na starym pliku, bo nie czytają counters.json. Nagłówek p6_repin_counters.rs (linie 7-9) mówi, że brak stackingu jest dowodem strukturalnym, a nie testem. Dowód strukturalny zweryfikowany przez FC grepem produkcji.
4. ODDAL. Dispatch dopuszcza wiersze „niezmierzone z powodem”, a kryterium K2 wymaga tabeli, nie pomiaru end-to-end. FC zweryfikował statycznie wiersze atak AI i podgląd siły (brak „counter” w web auto-battle-power.ts i unit-power.ts; port field_power bez tabeli). Warunek: w każdym podsumowaniu te trzy wiersze muszą być opisane jako niezmierzone w grze, nie jako zmierzone.
5. ODDAL jako wada kodu; WARUNEK przed integracją. Bramka jest NIEPEŁNA i nie może być przedstawiana jako zielona. To nie jest wada zmiany (23 kroki zielone, EXIT 2 z powodu 19 kroków CI-only). Przed READY_FOR_DEPLOY wymagane: pełny zestaw (`node tools/bramki-przed-push.mjs --pelne --base 05d11581d`) albo zielony CI na commicie.

## 3. USTALENIA (pkt 1-6 do odnotowania przy integracji; bez wymogu kolejnej rundy)

1. Bramka tematu NIEPEŁNA (EXIT 2, 19 kroków CI-only). Przed READY_FOR_DEPLOY: pełny zestaw albo zielony CI na commicie. Do tego czasu nie przedstawiać jako zielonej.
2. Zapisy Operatora są ze sobą niespójne: 18-operator-r3.md (TESTY) podaje 5836 przed rustfmt i przed zmianą meta (nieaktualne); 22-operator-r4.md mówi „Nie uruchamiano cargo”, a 24-obrona-r4.md podaje pełny przebieg w r4 (potwierdzone przez FC). Zalecenie: w raporcie etapu wpisać wynik r4 i oznaczyć wynik R3 jako zastąpiony.
3. K2: trzy wiersze (bitwa automatyczna end-to-end, atak AI, podgląd siły) są statyczne. W każdym podsumowaniu opisać jako niezmierzone w grze.
4. Obserwacja (poza zakresem zarzutów): combat::resolve i derived counter_multiplier_value nie mają produkcyjnego wywołania (grep FC). Repin wpływa na produkcję tylko przez ścieżkę sesji oblężenia (counters.json). Nie blokuje tematu, warto to mieć w pamięci przy kolejnych tematach walki.
5. Obserwacja: port ranged_shot_damage_f64 (unit_power.rs:84) przyjmuje counter_mult, ale grep FC nie wykazał produkcyjnego wywołania (tylko testy). Nie zmienia wyniku tego tematu; odnotowane, bo dotyczy mnożnika przewag w strzale.
6. K3 czerwony przebieg na starym pliku nie został powtórzony przez FC; opiera się na logu r2 i wyniku logicznym.

## 4. WERDYKT

PASS-WITH-NOTES. defenseNeeded=false. Zmiana spełnia K1-K5 na a8188e73 w zakresie, który da się zmierzyć. Pełna bramka tematu pozostaje warunkiem przed READY_FOR_DEPLOY (nie przed tym etapem), a zapisy Operatora wymagają uzgodnienia (pkt 3.2). Deploy/push nie wykonano.
