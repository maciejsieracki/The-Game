STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (poz. 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72; Falangite atakujący Spearman dostaje w walce silnika mnożnik 1.30 jak w webie.
ZMIANY/COMMIT: Stan oceniany: d32de10610 (gałąź claude-wip/d6-repin-counters). Zakres własnych commitów tematu względem dołączonego wip 8806a6b28: 12 plików, wszystkie w allowliście (counters.json; src/data/units_combat.rs; tests/data_units_combat.rs; tests/p6_repin_counters.rs; tests/suites/README.md, g09.rs, g10.rs, g11.rs, g12.rs; runs/R-CLAUDE-D6-...). Diff względem bazy 05d11581d (298 plików) zawiera wip dołączony w f4c0746c3f i nie jest zakresem tematu. Brak zmian w gra/, .github/, src-tauri/, locales/. git diff --check 8806a6b28..HEAD: czysto. Worktree Final Control usunięty po ocenie.
TESTY: (patrz tabela K1-K5 w sekcji raportu; zmierzone w tej rundzie)
  - cargo +1.100.1 test --locked --test suite_g09 p6_repin_counters: 4 passed (stan d32de106).
  - Ten sam test na 05d11581d (tymczasowy worktree, test dołożony tylko tam): 4 failed; "left: 17 right: 18"; "siege path Falangite -> Spearman: got 1, expected 1.30".
  - cargo +1.100.1 test --locked --test suite_g01 data_units_combat: 6 passed.
  - cargo +1.100.1 test --locked --test suite_g04 p6_counter_falangita: 4 passed.
  - python3 rust-port/engine/tests/suites/generate.py --check: OK.
  - cargo +1.100.1 fmt --check (plik p6_repin_counters.rs): rc 0.
  - Liczba reguł: counters.json 05d11581d = 17, d32de106 = 18; diff = jeden obiekt Falangite/Spearman/+30%/Atak/potwierdzone.
  - Polskie znaki w dodanych liniach kodu Rust/tools: brak (skan diffu 8806a6b28..HEAD); jedyne trafienia to wartość klucza JSON "Typ atakujący" (dane gry) i nagłówek wygenerowanego README.
  - bramki-przed-push --base 05d11581d: NIE powtórzone przez FC (koszt). Odpowiedź Obrony: 23 kroki zielone, actionlint NIE SPRAWDZONO (brak narzędzia). Patrz zarzut 3.
BLOKADY: (1) Generator r3d_bitwa_dto_gen.mjs nie zakończył się w tej rundzie: EXIT 124 przy limicie 400 s i ponownie przy 1500 s (przebieg częściowo równoległy z kompilacją cargo). Dowodu z 12-obrona-r1.md nie da się odtworzyć tutaj. (2) Dane pochodne rust-port/engine/data/derived/counter-multipliers.json zależą od counters.json, a ich generatorem jest dyspozycje/.../R-RUSTPORT-P3-23-FLATTEN-STAGE3-Q1/gen-counter-web.mjs. Nie jest on na liście 12 generatorów z Obrony. Ponowny przebieg na eksporcie pinu daje te same wartości (64/64 par, 0 różnic), ale nagłówek pliku (klucze "meta"/"typy"/"pary") różni się od wyjścia obecnego generatora (klucze "zrodlo"/"typy"/"liczba_wierszy_counters"/"pary"). Plik nie został wygenerowany ponownie tym generatorem. (3) actionlint: brak narzędzia w środowisku; krok globalny dla .github/workflows; temat nie zmienia .github.
RUNDY: 1/5. Ten werdykt nie zużywa rundy wykonawczej; wymaga jednej poprawki dowodowej (K4) przed integracją.
NASTĘPNY KROK: Obrona (ten sam TEMAT, ta sama gałąź): uzupełnić K4 zgodnie z ustaleniami 1-2 poniżej; następnie ponowna ocena FC. Integracja orkiestratora dopiero po tym, a także po decyzji człowieka w sprawie zarzutu 3.
DEPLOY/PUSH: NIE WYKONANO

=== ORZECZENIA PER ZARZUT ===

Zarzut 1 (K4: generatory zależne od counters.json): NAPRAW
  Zmierzone w tej rundzie (worktree d32de106, po każdym przebiegu git status tracked = 0):
  - EXIT 0, czysto: p6_counter_falangita_gen.mjs, p6_k5loop_adapter_gen.mjs, p6_k5loop_tags_rest_gen.mjs, p6_siege_tactics_blow_gen.mjs, p6_siege_tactics_blow_env_gen.mjs, p6_siege_tactics_blow_full_gen.mjs, p6_siege_tactics_loop_body_gen.mjs, p4_1i3_actions_gen.mjs.
  - p6_k5loop_wiring_a_gen.mjs: EXIT 124 przy 400 s, EXIT 0 przy 1500 s, czysto (dowód dla przypadku z zarzutu).
  - p6_tower_target_wiring_gen.mjs <WEB_ROOT=eksport gra/src 07d2fbd72>: wyjście bajt w bajt = p6_tower_target_wiring_vectors/vectors.json.
  - p6_wire_war_diplo_gen.mjs <esbuild 0.24.2 z npm do katalogu scratch> <brake.ts = git show 07d2fbd72:gra/src/game/diplomacy-tick-war-brake.ts> <work> <out>: primitives.json i phase.json bajt w bajt z repo.
  - r3d_bitwa_dto_gen.mjs: EXIT 124 przy 400 s i przy 1500 s. NIE ZMIERZONO. Do NAPRAWY: pełny przebieg na nieobciążonej maszynie z zapisanym EXIT i cmp, albo jawne uzasadnienie braku, z dowodem, że wynik nie zależy od reguły Falangite.
  - gen-counter-web.mjs (trzynasty kandydat, nieobjęty listą Obrony): patrz ustalenie 2.
  Ustalenia do naprawy:
  1. r3d_bitwa_dto_gen.mjs: dowód pełnego przebiegu (EXIT 0, cmp) albo uzasadnienie braku; Obrona nie może wpisać "wszystkie EXIT 0" bez tego.
  2. counter-multipliers.json: wygenerować ponownie generatorem gen-counter-web.mjs (eksport pinu 07d2fbd72 jako KORZEŃ, loader gen-loader-register.mjs z tego samego katalogu) i zastąpić plik albo udokumentować, dlaczego nagłówek pozostaje w starym formacie; w raporcie wpisać wynik porównania wartości (64/64).

Zarzut 2 (K2: ścieżki walki i brak adaptera): NAPRAW (wykonane w d32de106, zweryfikowane)
  Odwołania plik:linia sprawdzone w kodzie:
  - szturm: playable.rs:2378 (siege_battle_apply::prepare_storm) — OK.
  - siege_battle_apply.rs:1246-1252 (start_payload: session_data, SiegeBattleSession::prepare) — OK.
  - siege_battle_session.rs:1178 (play), :1241 (skip), :523 (compose), :617 (compose_tower) — OK.
  - counter_matrix z data.counters (norm_counters) i counter_multiplier_pin: siege_battle_session.rs:235, :1013 — OK.
  - siege_battle_adapter_unit.rs:1086 (counter_multiplier_pin) — OK.
  - atak AI na oblężenie: ai_auto_siege.rs:52-54 to tylko import z siege_battle_apply; wywołania są w siege_battle_apply.rs:754 i :778 — odwołanie ai_auto_siege poprawne, ale słabe jako dowód wywołania (nit).
  - podgląd siły: combat.rs:269 (effective_strength), :300, :190-205 (counter_multiplier -> derived). Ta ścieżka nie ma produkcyjnego wywołania: combat::resolve (combat.rs:321) nie jest wywoływana w produkcji (komentarz playable.rs:1512; grep bez trafień poza testami i dokumentacją).
  - bitwa automatyczna polowa: ai_turn_attack.rs — 0 odwołań do counter (zweryfikowane). Poprawne, że nie czyta przewag.
  Zauważenie (nit, nie blokuje): dodać przy ai_auto_siege wskazanie na faktyczne wywołanie w siege_battle_apply.rs:754.

Zarzut 3 (bramki-przed-push, EXIT 2, actionlint nie sprawdzony): DO DECYZJI CZŁOWIEKA
  Fakty: po npm ci Obrona podaje 23 kroki zielone, actionlint niesprawdzony (brak narzędzia; instalacja zablokowana przez uprawnienia). Krok actionlint w tools/bramki-przed-push.map.json:42-47 sprawdza wszystkie .github/workflows, nie zależy od diffu. Temat nie zmienia .github, src-tauri/, locales/ (0 plików od 8806a6b28). FC nie powtórzył pełnej bramki (koszt rzędu minut kompilacji i npm), więc wynik 23/23 jest niezweryfikowany przez FC.
  Rekomendacja FC: przyjąć, że ryzyko actionlint dla tej zmiany jest pomijalne (nie zmieniono workflow), ale status bramki w raporcie pozostaje NIEPELNY (EXIT 2). Decyzja, czy READY_FOR_DEPLOY może pójść z niepełną bramką, należy do człowieka.

Zarzut 4 (pozytywne ustalenia): zweryfikowane, bez zmian
  - counters.json == pin: git show 07d2fbd72:gra/data/counters.json | cmp - rust-port/engine/data/counters.json: identyczne.
  - Różnica względem 05d11581d: jeden obiekt Falangite/Spearman/+30%.
  - p6_repin_counters 4/4 zielone na pinie i 4/4 czerwone na 05d11581d (left 17, right 18).
  - suite_g04 p6_counter_falangita 4/4; suite_g01 data_units_combat 6/6; generate.py --check OK.
  - Brak podwójnej premii: ścieżka oblężnicza czyta plik (counter_matrix / counter_multiplier_pin); ścieżka z tabelą derived (combat::resolve) nie ma produkcyjnego wywołania. Dowód strukturalny, nie testowy.
  Ustalenie 3 (nit testu): test falangite_spearman_is_one_lookup_per_source_not_stacked sprawdza tylko zgodność dwóch źródeł na 1.30, nie brak sumowania w ścieżce walki. Nazwa obiecuje więcej, niż test dowodzi. Naprawa opcjonalna: przenieść ten dowód do tekstu raportu (już jest) albo zmienić nazwę testu. Nie blokuje.

=== TABELA KRYTERIÓW KOŃCA (K1-K5) ===
Kryterium | Pomiar (polecenie i wynik) | Wynik
K1 counters.json równy pinowi bajt w bajt; diff starego pliku | git show 07d2fbd72:gra/data/counters.json | cmp - rust-port/engine/data/counters.json: identyczne. diff 05d11581d -> d32de106: +7 linii, jeden obiekt Falangite/Spearman/+30%/Atak/potwierdzone; liczba reguł 17 -> 18 | SPEŁNIONE
K2 tabela ścieżek walki (szturm, bitwa automatyczna, atak AI, podgląd siły) -> źródło przewag -> wynik Falangite->Spearman przed i po | Odwołania plik:linia sprawdzone (zarzut 2). Przed (05d11581d): siege path got 1, expected 1.30 (fc-r1-old). Po: 1.30. Podgląd siły (combat.rs) bez produkcyjnego wywołania. | SPEŁNIONE (z zastrzeżeniem: podgląd siły poza produkcją; ai_auto_siege.rs:52-54 to import)
K3 test czerwony na starym pliku, zielony na nowym; liczba reguł 18 i mnożnik 1.30 przez ścieżkę czytającą plik; brak podwójnej premii | Nowy: suite_g09 p6_repin_counters 4 passed. Stary (05d11581d): 4 failed, left 17 right 18, got 1 expected 1.30. Brak podwójnej premii: dowód strukturalny (zarzut 4), test nazwany "not stacked" sprawdza tylko zgodność dwóch źródeł (nit) | SPEŁNIONE
K4 wszystkie wektory i dane pochodne zależne od counters.json wygenerowane ponownie ich generatorem; lista plików z powodem | Zmierzone: 8 generatorów EXIT 0 czysto; k5loop_wiring_a EXIT 0 (1500 s); tower i diplo bajt w bajt. NIE zmierzone: r3d_bitwa_dto_gen (EXIT 124 przy 1500 s). Częściowe: counter-multipliers.json (gen-counter-web, wartości 64/64, nagłówek inny, nie wygenerowany ponownie) | NIESPEŁNIONE (częściowo; ustalenia 1-2)
K5 komentarze i asercje z liczbą 17 poprawione | grep -nE '\b17\b' na src/data/units_combat.rs, src/domain/combat.rs, src/domain/siege_battle_adapter_unit.rs, tests/data_units_combat.rs, tests/data_compliance.rs, tests/counter_multipliers.rs, tests/p6_counter_falangita.rs, tests/combat.rs: brak trafień dotyczących przewag. units_combat.rs:348 komentarz = 18; data_units_combat.rs:132 asercja = 18 | SPEŁNIONE

Kryteria niemierzalne osobno: brak. Pozycja K4 dla r3d i gen-counter-web jest mierzalna, ale nie została zmierzona w tej rundzie (opisana wyżej).

=== UZASADNIENIE WERDYKTU ===
PASS-WITH-NOTES, defenseNeeded=true: wada nie zmienia zachowania (counters.json, testy i wartości derived są poprawne), ale K4 nie jest spełnione w całości i wymaga jednej rundy dowodowej Obrony (ustalenia 1-2). Zarzut 3 wymaga decyzji człowieka. Nie ma fałszywej tezy co do treści danych; jest nieuzasadniona teza "wszystkie EXIT 0" dla r3d.

Uwaga o środowisku: przebiegi r3d i k5loop_wiring_a częściowo nakładały się z kompilacją cargo na tej samej maszynie, co mogło wydłużyć czas; to nie zwalnia z dowodu.
