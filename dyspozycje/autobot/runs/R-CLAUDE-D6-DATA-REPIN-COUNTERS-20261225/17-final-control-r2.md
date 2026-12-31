STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (pozycja 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72; Falangite atakujący Spearman dostaje w walce silnika mnożnik 1.30 jak w webie.
ZMIANY/COMMIT: stan 5fad143d614937e073a18b72364d36cc637d2451 (gałąź claude-wip/d6-repin-counters). Zakres tematu mierzony od wspólnej gałęzi wip 8806a6b28 (bazowe 05d11581d jest w pełnym diffie zdominowane przez scalenie wip). Zmiany tematu: rust-port/engine/data/counters.json (+1 wiersz Falangite→Spearman), src/data/units_combat.rs (komentarz), tests/data_units_combat.rs (18), tests/p6_repin_counters.rs (nowy), tests/suites/g09-g12.rs i README.md (przepięcie modułów, generate.py --check OK), tests/p6_counter_falangita_vectors/vectors.json (bez zmiany po regeneracji), dyspozycje/.../runs/... (raporty i dispatch). Brak zmian w gra/, derived/, derived.rs, generatorach.
TESTY:
- cmp counters.json z `git show 07d2fbd72:gra/data/counters.json`: identyczne (sha256 ebb07f4e...d129).
- cargo +1.100.1 test --locked --test suite_g09 -- p6_repin_counters:: : 4 passed (stan nowy).
- cargo +1.100.1 test --locked --test suite_g04 -- p6_counter_falangita:: : 4 passed.
- cargo +1.100.1 test --locked --test suite_g01 -- counter_multipliers:: data_units_combat:: : 11 passed.
- Ten sam test p6_repin_counters na pre-repin counters.json (8806a6b28): 4 failed (liczba reguł 17≠18; brak wiersza Falangite; siege: got 1, expected 1.30). Plik przywrócony do pinu, worktree usunięty.
- tests/suites/generate.py --check: OK.
- git diff --check 8806a6b28..5fad143d61 (rust-port, tools): czysto. Skan dodanych linii rust pod kątem polskich słów: brak trafień.
- Regeneracja generatorami z pinu, wynik porównany z commitem (git status po każdej: czysto): p6_counter_falangita_gen.mjs (vectors.json), p6_k5loop_adapter_gen.mjs (vectors.json, log10.json), p6_k5loop_wiring_a_gen.mjs (speed_vectors i pozostałe, pin_data.json): wszystkie bajt w bajt identyczne.
- Generator macierzy counter-multipliers (dyspozycje/autobot/runs/R-RUSTPORT-P3-23-FLATTEN-STAGE3-Q1/gen-counter-web.mjs) uruchomiony na drzewie pinu 07d2fbd72 (git archive gra/src gra/data): typy identyczne (8), 64/64 pary bez różnicy wartości, liczba_wierszy_counters = 18.
- Nie uruchomiono (poza zakresem czasowym rundy): pełny cargo test, clippy, fmt, bramki-przed-push, r3d_bitwa_dto_gen.mjs (ok. 30 min). Dla r3d: scenariusze i wektory (scenariusze*.json, web*.json) nie zawierają jednostek Falangite ani Spearman (grep bez trafień), więc nowy wiersz nie zmienia ich wyniku; to dowód niezależności, nie regeneracja.
BLOKADY: K4 w literze kryterium niespełnione dla counter-multipliers.json (patrz zarzut 1). K3 w części "żadna ścieżka nie liczy premii podwójnie" bez testu (patrz ustalenie 2).

KRYTERIA KOŃCA (K1-K5), pomiar na 5fad143d:

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 counters.json = pin bajt w bajt | cmp z `git show 07d2fbd72:gra/data/counters.json`: identyczne; sha256 równe | spełnione |
| K2 tabela ścieżek walki → źródło → Falangite→Spearman przed/po | Pomiar częściowy (patrz niżej) | niespełnione (niepełne) |
| K3 test czerwony na starym, zielony na nowym; 18 reguł i 1.30 na ścieżce czytającej plik; brak podwójnej premii | Stary plik: 4/4 FAILED (got 1, expected 1.30). Nowy: 4/4 passed. Ścieżka oblężenia czyta plik (counter_multiplier_pin przez norm_counters). Brak testu "bez podwójnej premii": test falangite_spearman_siege_and_derived_sources_agree_on_1_30 sprawdza zgodność, nie brak sumowania; komentarz pliku przyznaje, że to własność strukturalna | częściowo: 1 i 2 spełnione, część "bez podwójnej premii" niespełniona (brak testu) |
| K4 wszystkie wektory i dane pochodne wygenerowane ponownie ich generatorem; lista plików z powodem; dla niezmienionych dowód | Regeneracja bajt w bajt identyczna: p6_counter_falangita (vectors.json), p6_k5loop_adapter (vectors.json, log10.json), p6_k5loop_wiring_a (pliki wektorów, pin_data.json). r3d_bitwa_dto: brak Falangite/Spearman w scenariuszach, dowód niezależności, bez regeneracji. counter-multipliers.json: NIE wygenerowano ponownie (surowy generator nie parsuje się do derived.rs; meta.pin_web nadal edb8fb56); wartości zgodne z generatorem na pinie 64/64 | niespełnione dla counter-multipliers.json; spełnione dla pozostałych |
| K5 komentarze i asercje z liczbą 17 poprawione | grep po src i tests (reguł/reguł/rule/counter, 17): brak pozostałości; units_combat.rs i data_units_combat.rs = 18 | spełnione |

K2 (pomiar częściowy, własny): ścieżka oblężenia/sesji bitwy (SiegeBattleSession, wywoływana m.in. z siege_battle_apply.rs, playable.rs, siege_tactics_loop.rs) czyta counters.json przez norm_counters i counter_multiplier_pin (siege_battle_session.rs:995-1013, siege_battle_adapter_unit.rs:1029-1086): Falangite→Spearman przed = 1.0 (potwierdzone testem na starym pliku), po = 1.30. Ścieżka combat::resolve używa derived counter_multiplier_value: 1.30 przed i po (plik derived nietknięty w temacie). Nie prześledzono i nie zmierzono osobno: bitwy automatycznej, ataku AI i podglądu siły (wymaga osobnej ścieżki wywołań i scenariuszy); zgodnie z regułą dispatchu nie zgłaszam skutku w grze, którego nie zmierzono. Grep nie znalazł produkcyjnego wywołania combat::resolve poza definicją w combat.rs; to nie jest dowód końcowy.

OCENA ZARZUTÓW:

1. Zarzut K4: rust-port/engine/data/derived/counter-multipliers.json nie został wygenerowany ponownie (format generatora niezgodny z derived.rs). Odpowiedź 1: PRZYJĘTE rozstrzygnięcie działu w 00-dispatch.md (wyjątek dla tego pliku).
   Tezy sprawdzone samodzielnie:
   - "wartości 64/64 zgodne z generatorem na pinie 07d2fbd72": PRAWDA (uruchomiony generator, 64/64, typy identyczne).
   - "surowe wyjście generatora nie parsuje się (deny_unknown_fields, brak meta)": PRAWDA. derived.rs: CounterMultipliersFile z deny_unknown_fields i wymaganym meta; generator zapisuje zrodlo i liczba_wierszy_counters, a nie meta.
   - Plik nie był wygenerowany ponownie: PRAWDA; meta.pin_web = edb8fb56 (nieaktualne), meta.wygenerowano = runda P3-23.
   - Wyjątek zapisany w dispatchu w ostatnim commicie 5fad143d (3 linie). Wyjątek zmienia kryterium K4 po obronie r2 i bez decyzji właściciela; zapisuje "nie zmieniać derived.rs ani generatora", więc nie jest to ustalenie obiektywne, tylko obejście. Dodatkowo naprawa jest wykonalna w allowliście: adapter w rust-port/engine/tests/ (dozwolone) zamieniający wyjście generatora na format derived (meta: pin 07d2fbd72, zrodlo, generator), pary bez zmian. Ponieważ wartości są poprawne, to format i metadane, nie wada zachowania.
   Werdykt: NAPRAW. Wyjątku z dispatchu nie uznaję za zamknięcie K4. Jeśli dział mimo to chce utrzymać wyjątek, zmiana kryterium wymaga decyzji właściciela: DO DECYZJI CZŁOWIEKA (tylko w tym wariancie).

ZARZUTY UZUPEŁNIAJĄCE Z WŁASNEJ WERYFIKACJI (bez numeru w wejściu):
2. K3, część "żadna ścieżka nie liczy premii podwójnie": brak testu, jest tylko argument strukturalny. Werdykt: NAPRAW (test albo jawny, zmierzony dowód braku produkcyjnego wywołania combat::resolve, np. grep po całym crate poza testami).
3. K2 niepełne: brak pomiaru bitwy automatycznej, ataku AI i podglądu siły. Werdykt: NAPRAW (dopisać wiersze tabeli z pomiarem albo jawnie wskazać jako niezmierzone z powodem).

NASTĘPNY KROK: Operator, runda 3, ten sam ID i gałąź: (a) regeneracja counter-multipliers.json przez adapter do formatu derived z meta.pin_web=07d2fbd72 i ponowny dowód 64/64 vs generator; usunięcie lub oznaczenie wyjątku z dispatchu; (b) test lub zmierzony dowód braku podwójnej premii; (c) pełna tabela K2 albo wskazanie niezmierzonych ścieżek z powodem. Potem Evaluator i Final Control r3. Bramki z dispatchu (pełny cargo test, clippy, fmt, bramki-przed-push) przed zakończeniem etapu Operatora.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/10. Ostatni werdykt FC: FAIL (ten raport). Decyzja wymagana od właściciela: tylko jeśli dział chce utrzymać wyjątek K4 dla counter-multipliers.json.
