# 11-evaluator-r1 — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223
GOAL: Oba testy (p6_8i_pick, p6_k5loop_wiring_a_pin) wykonują się wyraźnie krócej, z tym samym pokryciem, bez #[ignore]; p6_8i_pick poniżej 60 s i co najmniej 2× szybciej niż PRZED; p6_k5loop bez zmiany kodu z dowodem pomiarowym (K2', dopisek orkiestratora z dc0badfc4).

ZMIANY/COMMIT:
- Oceniany commit: dc0badfc465b6668f444cac5638d658b4c00f47d (claude-wip/d5-ci-testy-wolne). Kod testu: 3189505d5. Baza: d2d838efc.
- Diff względem bazy (cały przeczytany): rust-port/engine/tests/p6_8i_pick.rs (+check_scenario, pętla scenariuszy na std::thread::scope), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/00-dispatch.md i 10-operator-r1.md. Wszystko w allowliście.
- Poza zakresem: brak zmian w rust-port/engine/src/**, Cargo.toml, p6_k5loop_wiring_a_pin.rs i wektorach (sprawdzone git diff --stat).
- git diff --check d2d838efc dc0badfc4: OK.
- Ewaluator nie commitował i nie zmieniał kodu. Worktree ewaluacyjne (commit i baza) usunięte, prywatny CARGO_TARGET_DIR usunięty. Logi pomiarów: /tmp/claude-0/s/978716030049/scratchpad/eval-r1-*.log.

TESTY (pomiary własne, świeże worktree na dc0badfc4 i d2d838efc, CARGO_INCREMENTAL=0, wspólne 4 rdzenie z innymi tematami, load 3–6):

K1 PRZED (baza d2d838efc, p6_8i_pick): wall 83.64 s (CPU 82.8), 83.45 s (CPU 82.5), 85.28 s (harness), 80.88 s (harness, osobny przebieg). Potwierdzone.

K2' PO (dc0badfc4, p6_8i_pick, 4 CPU): wall 48.85 s (CPU 99.1), 30.38 s (CPU 83.4), 42.58 s (CPU 90.3), 34.91 s (CPU 87.1), 24.01 s (harness, osobny przebieg). Mediana PO 34.9 s vs mediana PRZED 83.5 s = 2.39×. Najgorszy przebieg PO 48.9 s vs PRZED 83.6 s = 1.71×. Wartość 2× spełniona w 4 z 5 przebiegów PO, poniżej 60 s we wszystkich. CPU bez istotnej zmiany (82–83 s PRZED, 83–99 s PO), czyli zysk z równoległości, nie z mniejszej pracy.
K2' 2 rdzenie (taskset 0,1): PO 58.69 s, 5 passed. Nie szkodzi (PRZED jest jednowątkowy, ok. 83 s). Wynik jest blisko progu 60 s.
K2' p6_k5loop_wiring_a_pin (kod nietknięty, 19 passed): PRZED wall 67.29 s (CPU 155.0) i 71.51 s (CPU 142.2); PO 59.22 s (CPU 143.3) i 68.40 s (CPU 140.4). Różnice to szum. Najdłuższy pojedynczy test predkosc_bitwy_wektory_pinu_bajt_w_bajt uruchomiony sam: 37.86 s (load ok. 3.8; operator podał 47 s przy wyższym obciążeniu). Treść testu (p6_k5loop_wiring_a_pin.rs:1317–1427) to pętle step/finish silnika, więc czas jest w silniku.

K3 (pokrycie): spełnione. #[test] 5 przed i 5 po; linie assert 30 i 30; #[ignore] 0. Programowo: P6_8I_DUMP= (wszystkie scenariusze) daje 5128 linii DUMP w obu drzewach, po posortowaniu identyczne (nazwa, got, want); 3570 scenariuszy z niepustymi oczekiwanymi pikami. Filtry shard/names/only przeniesione bez zmian, tylko zebranie indeksów jest przed pętlą wątków.

K4 (nietautologiczność): częściowo, patrz finding 3.
- M1 (JEDEN_NA_ILU_OBYWATELI 10→11) i M2 (AUTO_ULEPSZENIA_PRACA_RESERVE 30→31), oba w src/domain/auto_improvements.rs:113 i :119: w obu drzewach czerwony jest tylko helper_constants_match_web. Test pick_auto_improvements_matches_pinned_web_vectors zostaje zielony. Dowodzą więc tylko, że target jest czerwony, a nie że zmieniony test wykrywa mutację.
- M3 (logika, src/domain/auto_improvements/fort_claim.rs:228 `gain < FORT_CLAIM_MIN_NEW_HEXES` → `<=`): pick_auto_improvements_matches_pinned_web_vectors czerwony PRZED (84 s, 3 niezgodne, pierwszy fort-146) i PO (30 s, 3 niezgodne, ten sam pierwszy wpis). Zgodne. Źródła przywrócone, git diff czysty.

K5 (bramki zmienionego targetu): spełnione. rustfmt --check --edition 2021 tests/p6_8i_pick.rs: rc 0. cargo clippy --locked --test p6_8i_pick -- -D warnings: rc 0. Testy zielone (p6_8i_pick 5 passed; p6_k5loop_wiring_a_pin 19 passed).

Dodatkowe wymagania z dopisku orkiestratora:
- Panika: zrobiony próbny wstrzyknięty panic w check_scenario (tylko w pliku testu, w worktree ewaluacyjnym, potem przywrócony). Test FAILED, komunikat PROBE-PANIC-MARK z nazwą scenariusza jest w wyjściu ze wszystkich wątków. Panika nie ginie w wątku roboczym.
- Komunikat z numerem scenariusza: oryginał nie miał numeru, tylko nazwę scenariusza, i ta nazwa zostaje w komunikatach niezgodności.
- Współbieżność: nie znaleziono współdzielonego stanu mutowalnego w ścieżce pick (RefCell/Rc tworzone w run_scenario i w pick.rs:125 na wywołanie; OnceLock w improvement_build i data/derived są bezpieczne). Wyniki składane po indeksie (sort_by_key), więc kolejność komunikatów jest deterministyczna.

BLOKADY:
- Brak blokady technicznej w commicie.
- Raport 10-operator-r1.md jest nieaktualny względem K2' (patrz finding 1). Nie blokuje kodu, ale Final Control nie powinien czytać go jako DECISION_REQUIRED.

RUNDY: 1/5 (werdykt: PASS-WITH-NOTES; wymagana poprawka raportu przez Obronę).

NASTĘPNY KROK: Obrona naprawia raport (findings 1–4), bez zmian w kodzie. Potem Final Control. Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO

--- Uwagi bez wymogu poprawki
- P6_8I_DUMP (diagnostyka) wypisuje z kilku wątków, więc kolejność linii jest niedeterministyczna. Operator porównuje posortowane, więc to nie szkodzi.
- Przy 2 rdzeniach p6_8i_pick trwa 58.7 s, czyli na granicy 60 s. Na runnerze z 2 rdzeniami warunek K2' <60 s nie jest gwarantowany.

FINDINGS (do Obrony; wszystkie w raporcie, nie w kodzie)

1. dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/10-operator-r1.md, sekcja K2 i BLOKADY. Raport nadal stawia K2 dla p6_k5loop_wiring_a_pin jako NIESPEŁNIONE i DECISION_REQUIRED. To już rozstrzygnął dopisek orkiestratora (K2', dc0badfc4): bez zmiany kodu, z dowodem pomiarowym. Oczekiwana poprawka: przepisać ten punkt jako "bez zmiany kodu + dowód pomiarowy" z liczbami z tego raportu. Dodatkowo poprawić "dolna granica 41–45 s": to nie jest prawidłowe oszacowanie. Dolną granicą wall jest najdłuższy pojedynczy test (predkosc_bitwy_wektory_pinu_bajt_w_bajt, 37.9 s zmierzone, 47 s w raporcie operatora), a nie CPU/4. Wniosek (2× jest nieosiągalne bez dzielenia tego testu lub zmiany silnika) zostaje. Uzupełnić dowód, że czas k5 to czas silnika: raport mierzy tylko parsowanie vectors() (0.012 s), a resztę wnioskuje z sumy CPU. Napisać wprost, że to wniosek z treści testu (p6_k5loop_wiring_a_pin.rs:1317–1427) i sumy CPU, albo dodać pomiar czasu silnika per test.

2. 10-operator-r1.md, sekcja K2 dla p6_8i_pick. Raport podaje SPEŁNIONE na podstawie dwóch przebiegów (2.2–2.4×). Pięć przebiegów PO pokazuje mediana 2.39×, ale jeden przebieg (48.9 s) daje 1.71× względem PRZED 83.6 s przy load ok. 3.3. Oczekiwana poprawka: podać wszystkie przebiegi PO i PRZED (wall i CPU), medianę i najgorszy przypadek, zaznaczyć, że 2× nie jest stabilne przy obciążeniu innych tematów, oraz odnotować wynik 2 rdzeni (58.7 s).

3. 10-operator-r1.md, sekcja K4. M1 i M2 (JEDEN_NA_ILU_OBYWATELI, AUTO_ULEPSZENIA_PRACA_RESERVE) są czerwone tylko w helper_constants_match_web, a zmieniony test pick_auto_improvements_matches_pinned_web_vectors zostaje zielony. Raport nazywa to "test CZERWONY" bez wskazania testu. Oczekiwana poprawka: wskazać test, który wykrywa mutację, i dodać mutację logiki, np. M3 w src/domain/auto_improvements/fort_claim.rs:228 (`gain < FORT_CLAIM_MIN_NEW_HEXES` → `<=`), która jest czerwona PRZED i PO z 3 niezgodnymi scenariuszami (wynik ewaluatora). Mutację cofnąć przez kopię pliku, git diff src pusty.

4. 10-operator-r1.md, sekcja ZMIANY/COMMIT. Brak SHA: "patrz sekcja końcowa (SHA w wyniku StructuredOutput)". Oczekiwana poprawka: wpisać 3189505d5 (kod testu) i dc0badfc4 (dopisek K2).
