STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (poz. 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72; Falangite atakujący Spearman dostaje w walce silnika mnożnik 1.30 jak w webie.
ZMIANY/COMMIT: commit tej rundy (SHA w komunikacie po wykonaniu `git log -1`, gałąź claude-wip/d6-repin-counters). Pliki: rust-port/engine/tests/p6_repin_counters.rs (zmiana nazwy testu i komentarza nagłówka) oraz ten raport. Allowlista zachowana. Dane (counters.json, derived/counter-multipliers.json), generatory, tests/suites/** i wektory NIE zmienione w tej rundzie. gra/ nietknięte. Brak commitów poza tematem.
TESTY (pomiary tej rundy, po ostatniej zmianie kodu):
  - cargo +1.100.1 test --locked --test suite_g09 p6_repin_counters: 4 passed, 0 failed.
  - cargo +1.100.1 test --locked --no-fail-fast (rust-port/engine, pełny): 5832 passed, 0 failed (suma wszystkich test result, EXIT 0).
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: EXIT 0.
  - cargo +1.100.1 fmt --check: EXIT 0.
  - git diff --check: czysto. python3 rust-port/engine/tests/suites/generate.py --check: OK.
  - Skan dodanych linii diffu pod kątem polskich liter: 0 trafień (reguła KOD-EN).
  - Nie powtórzono w tej rundzie: cargo +1.88.0 check (MSRV) i bramki-przed-push (kod biblioteki i frontend nie zmienione od R1; w R1: MSRV EXIT 0, bramki 23 zielone, actionlint nie sprawdzony). Zmiana R2 dotyczy wyłącznie kodu testowego.
  - Zmierzone w R1 przez Evaluatora (bez zmian): p6_repin_counters na 05d11581d: 4 failed, left 17 right 18, got 1 expected 1.30.

ODPOWIEDZI NA USTALENIA FINAL CONTROL (runda 1):

1. K4 / generator r3d_bitwa_dto_gen.mjs — NAPRAWIONE. Pełny przebieg bez timeoutu: `node rust-port/engine/tests/r3d_bitwa_dto_gen.mjs` (PID 16450, start 2026-12-30 ok. 17:00 UTC, czas 1794 s), log: /tmp/claude-0/s/681008379446/scratchpad/d6-counters-work/r3d-run.log, ostatnia linia `EXIT 0`. Maszyna obciążona (load 7-14 na 4 rdzeniach, równolegle testy cargo), wynik nie zależy od obciążenia. Dowód niezmienności: `git status --short` po przebiegu nie pokazuje zmian w śledzonych plikach (`git diff --stat` pusty dla rust-port/engine/tests/r3d_bitwa_dto_vectors/web.json i web_ramki.json). Oba pliki wyjściowe mają bajt w bajt tę samą treść co w commicie R1. Pozostałe generatory z listy R1: bez zmian (EXIT 0 w R1 wg 12-obrona-r1.md, nie powtarzano). p6_k5loop_wiring_a_gen.mjs: w tym przebiegu wykonany wewnątrz r3d (oba wywołania), EXIT 0, bez dryfu.

2. K4 / counter-multipliers.json (generator gen-counter-web.mjs) — UZASADNIONO FORMAT, WARTOŚCI ZWERYFIKOWANE. Wykonano: eksport pinu `git archive 07d2fbd72 gra/src gra/data` do scratchpad/d6-counters-work/pin, następnie `node --experimental-transform-types --import .../gen-loader-register.mjs .../gen-counter-web.mjs <pin> <wyjście>` (EXIT 0), wyjście: /tmp/claude-0/s/681008379446/scratchpad/d6-counters-work/cm-gen.json. Porównanie 64/64 par (atakujacy, cel, mnoznik) z plikiem w repo: 0 różnic; typy identyczne; Falangite>Spearman = 1.3 w obu. Generator zapisuje `liczba_wierszy_counters: 18` (pin ma 18 reguł).
   Format NIE jest identyczny i NIE zostanie podmieniony, bo: (a) struktura konsumenta `CounterMultipliersFile` (rust-port/engine/src/data/derived.rs:~655) ma `#[serde(deny_unknown_fields)]` i wymaga pola `meta`; wyjście generatora (klucze zrodlo/typy/liczba_wierszy_counters/pary) nie przejdzie parsowania, więc podmiana wymagałaby zmiany src/data/derived.rs, a ten plik jest poza allowlistą tematu; (b) nagłówek `meta` (status P3-23, pin_web edb8fb56, opis zrodlo_web) jest dokumentacją rundy P3-23, a nie wyjściem tego generatora. Dane (pary) pochodzą z generatora, bez ręcznej edycji wartości.
   Nit (nie blokuje, poza zakresem): meta.pin_web = edb8fb56 jest historyczny (runda P3-23); aktualna zgodność wartości z pinem 07d2fbd72 wynika z punktu wyżej. Zmiana meta wymagałaby ręcznej edycji nagłówka — nie wykonano.

3. Zarzut 3 (bramki-przed-push, EXIT 2, actionlint nie sprawdzony) — DO DECYZJI CZŁOWIEKA. Bez zmian względem R1: 23 kroki zielone (wg 12-obrona-r1.md), actionlint nie uruchomiony (brak narzędzia; temat nie zmienia .github, src-tauri, locales). Status bramki w tym raporcie pozostaje NIEPEŁNY (EXIT 2). Decyzja o READY_FOR_DEPLOY należy do człowieka i orkiestratora; Operator jej nie wystawia.

4. Nit (wskazanie wywołania AI) — POPRAWIONE, a przy okazji korekta K2. Sprawdzone w kodzie:
   - domain/ai_auto_siege.rs:52-53 to import; :358 wywołuje session_data() tylko po `unit_rows` (roster obrońców), nie po przewagi.
   - Atak AI na miasto z murem: domain/ai_auto_siege.rs:582 i :641 → silent_storm (:332) → apply_storm_capture (domain/city_capture_apply.rs:1461). To NIE jest bitwa: brak SiegeBattleSession, brak odczytu counters. Gdy miasto ma obrońców, silent_storm zwraca None i stan to StormDeferred (ai_auto_siege.rs:582-583).
   - KOREKTA względem 12-obrona-r1.md (wiersz „Atak AI na oblężenie: 1.0 → 1.30” i zdanie o SiegeBattleSession::start przez siege_battle_apply.rs:754): ta ścieżka NIE czyta przewag, więc wiersz jest „n/d” (brak odczytu), nie 1.30. Wcześniejsze odwołania do siege_battle_apply.rs:754/778 dotyczą wyłącznie sesji startowanej przez ActiveSiegeBattle::rebuild (siege_battle_apply.rs:698, 752), nie przez atak AI.

5. Nit (nazwa testu) — NAPRAWIONE. falangite_spearman_is_one_lookup_per_source_not_stacked przemianowany na falangite_spearman_siege_and_derived_sources_agree_on_1_30 (rust-port/engine/tests/p6_repin_counters.rs). Nagłówek modułu doprecyzowany: testy sprawdzają zgodność obu źródeł na 1.30; brak sumowania jest dowodem strukturalnym (combat::resolve nie ma produkcyjnego wywołania: domain/combat.rs:381-382, komentarz w siege_tactics_instant.rs:22).

TABELA K1-K5 (stan po R2):
K1 counters.json == pin: SPEŁNIONE (bez zmian; R1 cmp identyczne; 18 reguł).
K2 ścieżki walki → źródło → Falangite->Spearman przed/po/web:
   | Ścieżka | Źródło przewag | Przed | Po | Web |
   |---|---|---|---|---|
   | Szturm gracza (playable.rs:2378 -> siege_battle_apply.rs:1246-1252 -> siege_battle_session.rs:824/995-996) | counters.json przez norm_counters (siege_battle_session.rs:235) | 1.0 | 1.30 | 1.30 |
   | Bitwa oblężnicza sesji (siege_battle_session.rs:1013 counter_multiplier_pin, play :1178, skip :1241, ciosy compose :523 / compose_tower :617) | jak wyżej | 1.0 | 1.30 | 1.30 |
   | Adapter jednostek (siege_battle_adapter_unit.rs:1086 w counter_matrix :1076; definicja counter_multiplier_pin :1029) | counters.json przez norm_counters | 1.0 | 1.30 | 1.30 |
   | Atak AI na miasto z murem (ai_auto_siege.rs:582/641 -> silent_storm -> city_capture_apply.rs:1461) | BRAK odczytu przewag (bez bitwy) | n/d | n/d | n/d |
   | Bitwa automatyczna polowa (ai_turn_attack.rs:177, :501) | BRAK odczytu przewag (0 odwołań do counter) | n/d | n/d | n/d |
   | Podgląd siły / walka uproszczona (combat.rs:269 effective_strength, :300, :190-205; derived/counter-multipliers.json) | jawny bonus, potem tabela derived | 1.30 | 1.30 | 1.30 |
   Podwójna premia: nie występuje — każda ścieżka czytająca przewagi wykonuje jedno wyszukanie (counter_multiplier_pin zwraca pierwszy pasujący wiersz; counter_multiplier zwraca bonus albo wartość tabeli). Podgląd siły nie ma produkcyjnego wywołania combat::resolve_combat (combat.rs:321) poza wrapperem resolve (:381). Dowód strukturalny, nie testowy.
   Status: SPEŁNIONE, z korektą wiersza Atak AI (patrz punkt 4).
K3 test czerwony/zielony: SPEŁNIONE (R1 Evaluator: 4 failed na 05d11581d, 4 passed na pinie; R2: 4 passed po zmianie nazwy). Liczba reguł 18, mnożnik 1.30 przez ścieżkę siege.
K4 wektory i dane pochodne: SPEŁNIONE z uzasadnieniem. Wektory: 12 generatorów z R1 (EXIT 0 / cmp) + r3d_bitwa_dto_gen.mjs (R2, EXIT 0, bez dryfu). counter-multipliers.json: wartości 64/64 identyczne z generatorem na pinie, format zachowany z uzasadnieniem (punkt 2). Lista plików, które zależą od counters.json i ich generatorów: zob. R1 12-obrona-r1.md, tabela.
K5 komentarze i asercje z 17: SPEŁNIONE (bez zmian: units_combat.rs:348 i data_units_combat.rs:132 = 18).

BLOKADY:
- actionlint: nie sprawdzony (brak narzędzia). Bramka niepełna (EXIT 2). Decyzja człowieka (zarzut 3).
- Ścieżka AI siege: nie czyta przewag (korekta, punkt 4); nie jest to blokada, lecz zmiana wiersza tabeli K2.
- Format counter-multipliers.json różni się od wyjścia generatora (uzasadnienie w punkcie 2, decyzja poza zakresem: wymaga zmiany src/data/derived.rs).

RUNDY: 2/5
NASTĘPNY KROK: Final Control (runda 2) na commicie tej rundy: sprawdzić punkty 1, 2, 4, 5 i korektę K2. Potem decyzja człowieka w sprawie actionlint przed READY_FOR_DEPLOY. Integracja i READY_FOR_DEPLOY dopiero przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
