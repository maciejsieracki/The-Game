# R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 — Obrona, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: usunięcie zarzutów 1–3 Evaluatora r4 (komentarze po angielsku, markery i18n-allow, status raportu zgodny z dopiskiem rundy 4) oraz zamknięcie zawężenia K5 (GetFieldPower dla wszystkich 9 jednostek ze zmienioną Mocą pola) bez zmiany danych, wektorów i wzorów.

ZMIANY/COMMIT:
- Kod: commit 710fe795f (baza 15a60a7d6, gałąź claude-wip/d6-repin-jednostki). Pięć plików allowlisty:
  - rust-port/engine/src/domain/ai_turn_purchase.rs (tylko komentarz nagłówka `//!`),
  - rust-port/engine/tests/recruitment.rs (komentarz),
  - rust-port/engine/tests/data_units_combat.rs (komentarz),
  - rust-port/engine/tests/p6_tura_ai_d_purchase_gen.ts (komentarz),
  - rust-port/engine/tests/p6_repin_jednostki.rs (komentarze, markery i18n-allow, pętla GetFieldPower).
- Raport: ten plik, osobny commit po 710fe795f (SHA w polu commit wyniku).
- Nie zmieniano: rust-port/engine/data/units.json, data/derived/**, wektory (q3, q5, q6, empirefood, purchase-vectors, unit_price, web-vectors), tests/suites/**, gra/, WERSJE.md, ZADANIA-DZIALOW, wartości asercji i wzory.
- Plik untracked dyspozycje/.../23-evaluator-r4.md w worktree nie należy do tej rundy i nie został dodany do commitów.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — rust-port/engine/tests/recruitment.rs:28-30 przetłumaczone na angielski, bez zmiany liczb i odwołań do plików: „REPIN-DATA-JEDNOSTKI D6 (pin 07d2fbd72): `Konnica` is in the Iron era (x4, previously Bronze x2). Bronze stock 25 -> 100; ... Source: unit-stock-costs.json.” Asercje 100 / 100 / 20 (recruitment.rs:33-35) bez zmian. Dowód: `git show 710fe795f -- rust-port/engine/tests/recruitment.rs`. Checker: linia 28 zostaje z ostrzeżeniem wyłącznie na identyfikator tematu REPIN-DATA-JEDNOSTKI, który dispatch każe zachować.

2. PRZYJMUJĘ — markery i tłumaczenia:
   - rust-port/engine/tests/p6_repin_jednostki.rs: `// i18n-allow: game unit name` (lub game tech name / game era name) dopisany na liniach z polskimi nazwami w kodzie: 32 (Falanga), 33 (Procarz), 35 (Procarz (Huaracoc)), 56, 59, 61, 64, 66, 67 (Falanga i Sztuka wojenna w asercjach), 116 (Sztuka wojenna), 119 (Konnica). Falanga dodana ponad listę Evaluatora dla spójności z Procarz (ta sama klasa: polska nazwa jednostki bez diakrytyków, której checker nie zgłaszał).
   - Komentarze (markera nie da się w nich wyciszyć, więc przetłumaczone): `Jezdziec chinski` zastąpione przez `Jeździec chiński` w backtickach w ai_turn_purchase.rs:29, data_units_combat.rs:44, p6_tura_ai_d_purchase_gen.ts:14; nazwy Konnica, Falanga, Procarz w komentarzach nagłówka p6_repin_jednostki.rs:8-12 w backtickach.
   - Linie 48 i 98 (`r.jednostka`, `jednostka:`) dostały marker: klucz schematu units.json, nie nazwa gry. Checker traktuje je jako ostrzeżenie (markery nie wyciszają ostrzeżeń); zmiana nazwy pola wymagałaby src/data/units_combat.rs, poza zakresem.
   - Dowód: `node tools/i18n/check-new-code-en.mjs --mode error --base 97671f26c7706f0eb3f77bb3266debd499d751a7` → 0 hit(s), 7 warning(s), allowed 8; z `--base 582e412d8` → 0 hit(s), 7 warning(s). Ostrzeżenia: ai_turn_purchase.rs:28, p6_repin_jednostki.rs:1, recruitment.rs:28, suites/g09.rs:50-51 (identyfikatory tematu) oraz p6_repin_jednostki.rs:48, :98 (klucz schematu).

3. PRZYJMUJĘ — raport 22-operator-r4.md ma STATUS DECISION_REQUIRED i pozycję „zarzut 3 do decyzji człowieka”. Zgodnie z DOPISKIEM RUNDY 4 pkt 1 zarzut 3 jest rozstrzygnięty bez decyzji człowieka (wektory zostają na pinach z units.json z 07d2fbd72, pole pin pochodzi z generatora). Plik 22 nie został zmieniony (zapis historyczny Operatora). Korekta wchodzi tym raportem: STATUS = PASS-WITH-NOTES, BLOKADY bez pozycji „zarzut 3”.

4. PRZYJMUJĘ — zawężenie usunięte. pin_get_field_power_command_matches_pin_values iteruje teraz po FIELD_POWER_CHANGED (9 jednostek: Falanga, Procarz, Łucznik, Procarz (Huaracoc), Łucznik egipski, nubijski, sumeryjski, akadyjski, asyryjski). Jednostka gracza (id 1) jest ustawiana przez replace_unit_with_defs; production_replace_defs_with buduje definicje dla wszystkich rekordów units.json (rust-port/engine/src/domain/unit_replace_defs.rs:188-213), więc każdy typ jest osiągalny. Dowód: pin_* 5/5 zielone na 1.97.0 (przed commitem) i na 1.100.1 (po commicie). Czerwony na danych bazy dla tej wersji pętli nie był mierzony ponownie; Operator r4 mierzył czerwony dla wersji dwóch jednostek, a asercja Falangi (58.5 wobec 52.5 na bazie) jest pierwsza w pętli, więc pozostaje czerwona.

5. PRZYJMUJĘ (uwaga, bez zmiany kodu). Pola pin: q3 = 23dd158e; q5, q6, empirefood = 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e, zgodnie z DOPISKIEM RUNDY 4 pkt 1. Nie blokuje; D6-67 wygeneruje wektory ponownie.

6. PRZYJMUJĘ (uwaga, bez zmiany kodu). meta.zrodlo i meta.pin_web w unit-food, unit-gold-costs, unit-gold-states, unit-stock-costs zostają opisem ręcznym wskazującym pin 07d2fbd72, co wymaga K3 („aktualny opis źródła”). Etykiety edb8fb56 zapisuje generator jako stałą; jego zmiana leży poza allowlistą tematu. Pole pin w web-vectors.json = stała generatora. Zgłaszam do osobnego rozstrzygnięcia przy generatorze, nie w tym temacie.

7. PRZYJMUJĘ (uwaga, bez zmiany). Generatory purchase-vectors, unit_price i gen-p61d web-vectors nie były uruchomione w tej rundzie. Oparcie: pomiar Final Control r3 (21-final-control-r3.md, wiersz K4): purchase-vectors.json (gen-purchase-vectors.mjs, P6_WEB_ROOT = archiwum 07d2fbd72) cmp identyczne; unit_price.json (p6_tura_ai_d_purchase_gen.ts, UNITS_JSON z 07d2fbd72) cmp identyczne; web-vectors zweryfikowane jako wyjście na 07d2fbd72. Zmiana w p6_tura_ai_d_purchase_gen.ts w tej rundzie dotyczy wyłącznie komentarza.

TESTY (commit 710fe795f, worktree tematu; CARGO_TARGET_DIR w worktree usunięty po bramkach):
- `cargo test --locked --no-fail-fast` (rust-port/engine, toolchain domyślny 1.97.0, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debug wyłączone): EXIT 0; 52 binarki; passed 5760, failed 0, ignored 8. Log: /tmp/claude-0/s/681008379446/scratchpad/obrona-r4-full.test.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0.
- `cargo +1.100.1 test --locked --test suite_g09 p6_repin_jednostki::pin_`: 5 passed, 0 failed, EXIT 0.
- `cargo test --locked --test suite_g09 p6_repin_jednostki::pin_` (1.97.0, przed commitem, po rozszerzeniu pętli): 5 passed, 0 failed.
- `cargo fmt --all -- --check`: EXIT 0 (rustfmt zmienił tylko pliki tematu).
- `git diff --check 582e412d8 HEAD`: czysto.
- Checker i18n: patrz pkt 2 (0 blokad na obu bazach).
- Nie uruchomiono w tej rundzie pełnego `node tools/bramki-przed-push.mjs` (długie kroki, np. bridge-contract-engine ok. 423 s). Evaluator r4 uruchomił go na 582e412d8 z kodem 0. Czerwony git-diff-check z raportu Operatora r4 dotyczy bazy 97671f26c i końcówek linii w cudzym pliku dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223/10-operator-r1.md (commit 04feac2dc, spoza zakresu 582e412d8..HEAD). `git diff --check 582e412d8 HEAD` jest czysty.

BLOKADY:
- Brak blokad technicznych tego tematu.
- Otwarte, do decyzji orkiestratora (nie człowieka): dispatch (DOPISEK rundy 3 i 4) każe dołączyć wip przed końcem rundy. Tip rust-port-wip/civ3-claude-20261220 przesunął się: FETCH_HEAD = b4bb94000, 97 commitów poza 582e412d8 (155 plików), nie jest przodkiem HEAD. Nie dołączono go w tej obronie, bo zmieniłoby to bazę ocenioną przez Evaluatora r4 i wniosło cudze tematy bez przeglądu. Do wyboru: dołączyć przed Final Control (wtedy powtórka bramek) albo zaakceptować bazę 582e412d8.
- Siedem ostrzeżeń checkera (nie blokują): identyfikatory z ID tematu oraz klucz schematu `jednostka` w dwóch liniach.
- Uwaga z pkt 6 (etykiety generatora edb8fb56) jest poza tematem.

RUNDY: 4/5 (zużyte 4; ta obrona to runda 4, poprawki na 710fe795f).
NASTĘPNY KROK: Final Control r4 na 710fe795f oraz na commit tego raportu; decyzja w sprawie dołączenia wip b4bb94000 (pozycja BLOKADY).
DEPLOY/PUSH: NIE WYKONANO.
