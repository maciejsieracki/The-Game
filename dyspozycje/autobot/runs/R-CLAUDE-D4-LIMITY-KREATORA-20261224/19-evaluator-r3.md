STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.
ZMIANY/COMMIT: Ocenany commit b9b94acf1 (claude-wip/d4-limity-kreatora, runda 3). Baza diffu: 037c0e9ee (wip z dopisku rundy 2; baza b2ef3f45 z dispatchu zawiera 223 commity innych tematów, więc nie nadaje się do porównania allowlisty). Diff względem 037c0e9ee: 34 pliki, 0 plików poza allowlistą (allowlista dispatchu + rozszerzenia rundy 2: main.ts, main.newgame-limits.test.mjs, verify-repin-ui3-copies.test.mjs). Nietknięte: gra/, WERSJE.md, ui-params.json, locales/, playable*, expected-newgame-diffs.json. tests/suites/** to wynik generate.py (po uruchomieniu generatora drzewo czyste). git diff --check: czysty. Pliki nieśledzone 15-evaluator-r2.md i 17-final-control-r2.md w worktree Operatora to nie moje pliki.
TESTY:
- Ocena w świeżym worktree /tmp/claude-0/s/130721666475/scratchpad/wf-limity/eval-LIMITY-KREATORA-20261224-r3 (detached b9b94acf1), CARGO_BUILD_JOBS=2, RUSTUP_TOOLCHAIN=1.100.1, prywatny CARGO_TARGET_DIR.
- Testy silnika (w dispatchu wymienione jako targety; w repo są modułami suite_gNN): suite_g04 p6_d4_new_game_limits 8/8 passed; suite_g04 p6_d4_genopts_session 11/11; suite_g06 p6_m02_new_game 11/11; bridge_contract 67/67; suite_guard 7/7.
- cargo fmt --check: exit 0. cargo clippy --locked --all-targets -- -D warnings: exit 0.
- python3 rust-port/engine/tests/p6_d4_new_game_limits_data/generate.py --check: exit 0 (JSON aktualny względem CSV). python3 rust-port/engine/tests/suites/generate.py: 0 zmian (drzewo czyste).
- src-tauri/frontend-v2 (npm ci): npm run typecheck exit 0; npm run check exit 0 (w tym verify-repin-ui3-copies niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0).
- Wszystkie 81 plików *.test.mjs (src i tools): każdy RC=0.
- KOD-EN (komenda z dispatchu, z korzenia worktree): new-code-en: 0 hit(s), 28 warning(s) nieblokujących (w większości „miast” w identyfikatorach zgodnych z webem). Uwaga: bramka nie wykrywa polskich komentarzy – patrz ustalenie 1.
- Harness Chromium run-newgame-current.mjs (domyślny pin 86d510c66): exit 0, oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0 (zgodnie z raportem Operatora). Uwaga: z flagą --no-png wynik to oczekiwane=133, bo flaga pomija 4 wpisy PIX_DERIVED – to nie błąd.
- Harness Chromium NEWGAME_PIN=07d2fbd72: head 106/6/52/33 (exit 1) i baza 037c0e9ee 106/6/52/33 (exit 1) – identyczne. Różnice 52/33 istniały przed tematem; temat nie dokłada nowych różnic pod żadnym z dwóch pinów.
- Harness rust-path (run-newgame-rust-path.mjs, --pin-dir z git archive 07d2fbd72 gra/src gra/data): exit 0, przypadków 33, niespełnionych 0. Scenariusz Malenki/wyspy/20% wykonuje asercje: civ [2,3], domyślna 3, miasta-państwa przy 3 cywilizacjach [3,4], udział lądu 20%.
- Mutacje (każda przywrócona; po przywróceniu git status czysty):
  a) silnik SHARE_THRESHOLD 0,90 → 0,50: 2 czerwone (d4_limits_every_offered_pair_has_margin, d4_limits_table_matches_generator).
  b) silnik: pair_fits(..., civ_types_count, c) → pair_fits(..., 2, c) (pominięta zależność miast-państw od liczby cywilizacji): 3 czerwone (every_offered_pair_has_margin, value_over_cap_lowers_to_highest_allowed, table_matches_generator).
  c) main.ts baseKey bez landFractionPercent (klucz pamięci podręcznej): 1 czerwony (main.newgame-limits test 2: zmiana udziału lądu nie odświeża katalogu).
  d) newGameFlow.ts syncCivTypesOptions bez obniżenia wartości z preferencji: 5 czerwonych (testy 1, 2, 3, 4, 6).
  e) newGameFlow.ts buildParams bez Math.min z wizardLimits (civTypesEffective, cityStatesEffective): 0 czerwonych (patrz ustalenie 2).
  Operator podał tylko mutację fixture (cap miast-państw liczony z civ 2 zamiast z wybranej liczby: 6 z 7 czerwonych) – zweryfikowany wynik zgodny z opisem nie był powtarzany.

OCENA KRYTERIÓW DISPATCHU:
- K1 tabela ze skryptu z CSV, test porównuje z CSV i czerwieni się przy rozjeździe: SPEŁNIONE (generate.py --check; testy d4_limits_json_measurement_matches_csv i d4_limits_table_matches_generator).
- K2 silnik liczy regułę, most addytywny: SPEŁNIONE (bridge.rs: new_game_limits opcjonalne, limits pomijane bez pola; bridge_contract 67/67 w tym new_game_limits_request_is_additive_and_lowers_measured_menus). Frontend tylko pyta i stosuje civTypesEffective/cityStatesEffective (newGameCatalog.ts, newGameFlow.ts).
- K3 każda oferowana para ma share >= 0,90 (2 rozmiary × 2 typy × 7 udziałów lądu 20–80): SPEŁNIONE (d4_limits_every_offered_pair_has_margin; d4_limits_smallest_pair_always_has_margin).
- K4 Standardowy i większe oraz Pangea/Ziemia bez zmian: SPEŁNIONE (d4_limits_outside_measurement_menu_unchanged, tablica NO_LIMIT_MENUS).
- K5 test frontendu na prawdziwym newGameFlow.ts i main.ts: SPEŁNIONE (main.newgame-limits.test.mjs 7/7; przypadki: zmiana rozmiaru, typu świata, lądu, liczby cywilizacji, preferencje ponad limit, buildParams wysyła wartość obniżoną przez UI; patrz ustalenie 2).
- K6 kreator w działającym harnessie, wyspy 20% skrócone menu: SPEŁNIONE (run-newgame-rust-path.mjs, sekcja 6; jsdom, nie Chromium – dispatch r2 dopuszcza ten harness).
- K7 harness web vs port: zero nowych różnic, brak wpisów do bazy poprawny: SPEŁNIONE (head = baza pod pinem 07d2fbd72; nieoczekiwane=0 pod 86d510c66; expected-newgame-diffs.json niezmieniony). Raport mówi to w sekcji TESTY/BLOKADY.
- K8 co najmniej 3 mutacje czerwienią testy: SPEŁNIONE (a: 2 czerwone, b: 3, c: 1, d: 5; e nie czerwieni – patrz ustalenie 2).
- Wymóg rundy 2 pkt 4 (komentarze po angielsku): NIESPEŁNIONE w 8 miejscach – patrz ustalenie 1.

BLOKADY: Brak blokad technicznych. Ustalenia poniżej (jedno do naprawy przed FC, reszta notatki).
RUNDY: 3/5 (Evaluator). Kolejna runda po naprawie ustalenia 1: runda 4/5 Obrony/Operatora, z tym samym ID.
NASTĘPNY KROK: Obrona na ustaleniu 1 (wyłącznie tłumaczenie komentarzy, bez zmiany kodu), potem ponowna kontrola kompilacji i formatowania (cargo fmt --check, cargo clippy -D warnings, p6_d4_new_game_limits), następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA:
1. (wada w zakresie tematu, tylko komentarze) Polskie komentarze w nowym kodzie, sprzeczne z dispatchem rundy 2 pkt 4 („komentarze … po angielsku”). Miejsca: rust-port/engine/src/bridge.rs:656 („Najwieksza dozwolona liczba cywilizacji”), bridge.rs:662 („Liczba cywilizacji po obnizeniu do limitu”), bridge.rs:823 („Wartosci liczbowe opcji menu … niepoprawna opcja nie wystepuje”); rust-port/engine/src/domain/mapgen/params.rs:1220–1221 (highest_allowed), :1237–1238 (value_under_cap), :1246–1247 (menu_bundle_from_triple_capped), :1346 (civ_types_menu_for_map_label_capped); rust-port/engine/tests/bridge_contract.rs:2338 („Standardowy: poza pomiarem, bez limitu, menu jak dzis”). Bramka KOD-EN tych nie wykrywa (0 trafień), więc CI przechodzi. Oczekiwana poprawka: przetłumaczyć te komentarze na angielski (bez zmiany kodu i identyfikatorów); potem cargo fmt --check i cargo clippy --locked --all-targets -- -D warnings.
2. (nieblokujące, pokrycie testami) src-tauri/frontend-v2/src/ui/newGameFlow.ts:2353–2358 (buildParams: Math.min z wizardLimits?.civTypesEffective i wizardLimits?.cityStatesEffective). Usunięcie obu nie czerwieni żadnego z 7 testów main.newgame-limits (mutacja e). Warstwa jest obroną w głąb: UI już klamruje wartości przez syncCivTypesOptions/syncMiastaPanstwaOptions i renderGenStep działa po zsynchronizowanej migawce. Oczekiwana decyzja: zaakceptować w Final Control jako świadomą obronę w głąb (tak zrobił Operator) albo dodać test omijający stan UI. Bez zmiany kodu.
3. (nieblokujące, decyzja właściciela) Konflikt pinów: dispatch podaje web 07d2fbd72; run-newgame-current.mjs domyślnie 86d510c66 (run-newgame-current.mjs:23); verify-pin-copies raportuje pin=edb8fb56; nagłówek run-newgame-rust-path.mjs podaje edb8fb56. Wynik tematu nie zależy od wyboru pinu (zob. TESTY). Zgłoszone już przez Operatora.
4. (nieblokujące, niezmierzone) Minimalna wersja Rust 1.88 nie została zmierzona – w środowisku są tylko 1.100.1 i stable. Użyte API Option::is_none_or (stabilne od 1.82) jest zgodne z 1.88 wg dokumentacji, ale nie potwierdzone kompilacją.
5. (nieblokujące, notatka projektowa) rust-port/engine/src/bridge.rs (for_map_size_menu_label): gdy newGameLimits podano bez civ_types_count, city_states_max = None (brak limitu miast-państw). Front zawsze wysyła civTypesCount (currentQueryInput: parseInt z fallbackiem '0'), więc w obecnym kodzie nieosiągalne; warto wpisać do rejestru jako zachowanie kontraktu.
6. (nieblokujące, dług testowy) src-tauri/frontend-v2/src/newGameWizard.fixture.mjs (limitsRule, linie ok. 40–80) ponownie implementuje w JS regułę bramkowania menu. To stand-in testowy: czyta tabelę z new-game-limits.json, a produkcyjny frontend nie liczy reguły. Ryzyko rozjazdu z silnikiem łapią testy tabeli (d4_limits_table_matches_generator), nie bezpośrednio fixture.
