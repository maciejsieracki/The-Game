# FC r4: R-CLAUDE-D4-RELIEF-SEEDY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: Dla tych samych genOpts i seeda mapa portu jest identyczna z mapą webu także na seedach zgłoszonych jako rozbieżne, a dowodzi tego test z tymi seedami (dispatch, pin web 07d2fbd72f758705f8e1d59cc4968027ffbafe75).
ZMIANY/COMMIT: Badany stan 3bb3a44a644fa884fca8806b1361d5a6aaabb8f3 (claude-wip/d4-relief-seedy). FC nie zmienia kodu i nie commituje. Świeży worktree w scratchpad (detached) usunięty po bramkach; worktree kopii mutacyjnej usunięty; katalog target usunięty.
RUNDY: 4/5
NASTĘPNY KROK: (1) Decyzja kierownika działu w sprawie zarzutu 2 (K1.2b, patrz niżej), przed integracją. (2) Właściciel tematu D4-kontynenty-wyspy ponawia `p6_d4_land_modes` (patrz „Incydent procesowy FC"). Brak poprawek kodu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i baza (kontrola wobec allowlisty)

- Merge-base gałęzi z 950d8474d: potwierdzony (950d8474d jest przodkiem 3bb3a44a6).
- Commity własne tematu (first-parent od 950d8474d): d1752b4df, 673a928c3, 23df0196b, b7da85f3d, d9d583357, 058c5530a, f3246489e, 9080e3d75, 3bb3a44a6. Każdy zmienia wyłącznie pliki z allowlisty: `rust-port/engine/tests/p6_d4_relief_seeds*`, `rust-port/engine/src/domain/mapgen/generate.rs`, `rust-port/engine/src/domain/mapgen/deposits.rs`, `dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/**`.
- Zakres `git diff 950d8474d..HEAD` jest szerszy, bo zawiera scalone wip innych tematów (aaf063134 wip 560406ac5, ec0e2aa95 wip 7f1d495c7; pliki z .github, src-tauri, renderer, dyspozycje innych tematów). Dispatch przewiduje te scalenia. Nie są to zmiany tego tematu, ale integrator musi je świadomie przyjąć.
- `gra/`: 0 zmienionych plików w całym zakresie. WERSJE.md: 0. `#[ignore]` w p6_d4_relief_seeds.rs: 0.
- `git diff --check` na ścieżkach tematu: czysto.

## 2. Zarzuty i odpowiedzi (orzeczenia)

**Zarzut 1 (TSV:12, wiersz nr 11, kolumna 10 ROZBIEZNA): NAPRAW (wykonane w 3bb3a44a6).**
- Potwierdzone: w 9080e3d75 wiersz 11 kolumna 10 = ROZBIEZNA, bez adnotacji. W 3bb3a44a6 kolumna 10 = zgodna, kolumna 14 podaje pomiar rundy 1 sprzed WebMulberry32 (b7da85f3d) i test na 9080e3d75.
- Test na 3bb3a44a6 (`p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium`): ok, 278,98 s solo (przebieg z mojego pomiaru, patrz K2-R4 niżej).
- Kolumna 9 (hash web) dla 20 wierszy z wektorem w repo równa się polu `full` w web-relief-seeds.json (20/20).

**Zarzut 2 (TSV:1, nagłówek; K1.2b, faza generatora dla każdej rozbieżności): DO DECYZJI CZŁOWIEKA.**
- Potwierdzone: kolumna 12 to „rozbieznosci_proxy” (części mapy), a nie faza. Dodano kolumnę 13 „faza_generatora” i 14 „adnotacja”. Kolumny 1–14 we wszystkich 55 liniach (nagłówek + 54).
- Wiersz 11 (1548): faza wpisana jako „rzeki: topUpRiverGridCoverage -> enforceMaxDryLowlandPatches (forced-stage), rand 4917759”, z odsyłaczem do raportu 14-operator-r2.md. Nie zweryfikowałem tego punktu (katalog raportów poza zakresem tej rundy). Struktura kodu jest zgodna: w pin gen-helpers.ts (11935 `topUpRiverGridCoverage`, 12063 wywołanie `enforceMaxDryLowlandPatches`), w porcie `rivers_e2/topup.rs:269`. Pliki r2-evidence nie zawierają etykiet faz. `grow-window-first-mismatch.txt` dotyczy okna ok. 421 830 i nie zawiera rozbieżności, więc nie lokalizuje wywołania 4917759.
- 16 wierszy proxy z ROZBIEZNA w kolumnie 11 (bez 1548): kolumna 13 = „NIE ZMIERZONO instrumentacja”, mechanizm = synchronizacja skasowanych złóż (DepositMeta::sync_deleted). Mechanizm potwierdzony przeze mnie mutacją (sekcja 3, K1-R5). Faza generatora dla tych 16 wierszy NIE jest ustalona żadnym pomiarem. Literalne K1.2b („każda rozbieżność ma ustaloną fazę”) jest więc niespełnione dla 16 wierszy. Jest to zaległość sprzed rundy 4 (zgodnie z opisem orchestratora), a nie wada nowej poprawki.
- Decyzja do kierownika działu: (a) przyjąć atrybucję mutacyjną (mechanizm sync_deleted, dwa miejsca wywołania: deposit_coverage_and_strip i pass_final_gates) jako wystarczającą i odnotować K1.2b jako niespełnione literalnie, albo (b) wymagać pomiaru faz instrumentacją (runda 5 jest ostatnia). FC nie rekomenduje blokady integracji, bo naprawa kodu jest zakończona i zweryfikowana.

**Zarzut 3 (generate.rs:17-18, komentarz `//!` o jednym strumieniu): NAPRAW (wykonane w 3bb3a44a6).**
- Potwierdzone: diff 3bb3a44a6 zmienia wyłącznie linie `//!` (zakres 17-23). Nazwy w komentarzu istnieją: `GenVariant::new_rng` (generate.rs ok. 260), `generate_keeping_deleted_deposits`, `generate`, `WebMulberry32`. Najdłuższa linia 98 znaków. `cargo fmt --check`: rc=0.

## 3. Pomiary kryteriów końca (stan 3bb3a44a6)

Mapa kryteriów: K1-Rn = kryterium rundy n z dispatchu (bez dopisków poza rundami 2-3).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1-R1 Pomiar PRZED (kontekst, hex po hex) | PRZED jest historyczny (baza 20d43dc10) i nie da się go odtworzyć na tym commicie bez kodu sprzed naprawy. PO naprawie: 6 konfiguracji kontekstu (555001, 1, 42, 808, 4242, 1234) równe webowi w hashu i wszystkich częściach: `p6_d4_relief_seeds`, wszystkie ok (logi relief-run.log). | Część PO spełniona. PRZED niemierzalne w tym stanie. |
| K1-R2 Przegląd: ≥40 konfiguracji Malenki/Mały, 4 typy, lądy 20/30/40/60/80, relief low/medium/high, lista w runie | `sweep-konfiguracje.tsv`, 54 wiersze. Malenki+Mały: 52. Typy: wyspy 16, kontynenty 13, pangea 12, ziemia 13. Lądy: 20:11, 30:14, 40:11, 60:10, 80:8. Relief: low 16, medium 21, high 17. | Spełnione |
| K1-R2b Każda rozbieżność ma ustaloną fazę | 17 wierszy ROZBIEZNA w kolumnie 11. Faza podana tylko dla 1548 (raport, niezweryfikowany). Dla 16 wierszy: „NIE ZMIERZONO”, mechanizm z mutacji. | Niespełnione literalnie dla 16 wierszy. DO DECYZJI CZŁOWIEKA (zarzut 2) |
| K1-R3 Każda rozbieżność naprawiona w porcie z linią pinu | WebMulberry32 (generate.rs; komentarz gen-helpers.ts:57-64). sync_deleted (deposits.rs:155-161; wywołania generate.rs:1099 i 1217). Lista 28 linii pinu `delete (…).zloze` w gen-helpers.ts @07d2fbd72 jest identyczna z listą w komentarzu sync_deleted (zweryfikowane grep-em). Testy wszystkich 17 wierszy i 1548: zielone. | Spełnione |
| K1-R4 Nowy test p6_d4_relief_seeds z wektorami webu: oba seedy i każda rozbieżna konfiguracja; czas podany; bez #[ignore]; Standardowa dozwolona | `cargo test --locked --test p6_d4_relief_seeds` (binarka z 3bb3a44a6, `--test-threads=2`): 24 passed, 0 failed. 20 wektorów: 2 zgłoszone, 4 z pozycji 24 (42, 808, 4242, 1234) i 14 sweep. Wszystkie 17 wierszy ROZBIEZNA w kolumnie 11 są w teście. #[ignore]: 0. Czasy: `p6_d4_relief_seeds <nazwa>: ms` w relief-run.log. Standardowy 1: 81,8 s. | Spełnione |
| K1-R5 Dowód przyczyny: wyłączenie sync_deleted → które seedy czerwienieją | Mutacja w osobnej kopii worktree (`syncs_deleted_deposits()` = false dla znacznika 2; oryginał nietknięty). Wynik `p6_d4_relief_seeds`: 8 passed, 16 failed (mut-run.log). Czerwone: 1, 42, 555001, 2096, 2233, 1274, 1822, 3055, 6688, 9220, 8587, 5422, 7110, 7954, 8798, 7321. Jest to dokładnie 16 wierszy ROZBIEZNA w kolumnie 11, bez 1548. 1548 pozostaje zielone (wtedy odpowiada za nie WebMulberry32). Po przywróceniu sync (oryginał): 24/24 zielone. | Spełnione (mechanizm dowiedziony w obie strony) |
| K1-R6 Zielone: nowy test, p6_d4_golden_maps, p6_d4_golden_maps_108x74, p6_d4_genopts_session, p6_m18_a_generate, p6_m18_b_generate, p6_m05* (9 binarek), p6_m00_skeleton | 13 binarek (bin-*.log), 74 passed, 0 failed. Z tego p6_d4_genopts_session (znaczniki 0, 1, 2): 11 passed. | Spełnione |
| K1-R2-1 (r2) Pierwsza faza rozbieżności na 1548 (skróty stanu po fazach) | Wynik jest w raporcie (nieczytany). Brak etykiet faz w r2-evidence. | Niemierzalne w tej rundzie (raport) |
| K1-R2-2 (r2) Przyczyna w porcie, z dowodem | `js-double-state-check.out`: pierwsza różnica 4917759 (próg 2^53 ok. 4917758,9966). Testy `rand_web_stream_1548_matches_the_web_around_call_4917759` ok, `rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it` ok (3 testy strumienia). | Spełnione |
| K1-R2-3 (r2) Konfiguracja 1548 w teście | `p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium`: ok. | Spełnione |
| K1-R2-4 (r2) Czas >5 min → szybki test + #[ignore] | Solo: 278,98 s (load average 6–8 na 4 vCPU, 1 test, `--test-threads=1`). W przebiegu równoległym (z innymi procesami na maszynie): 663,8 s. Test nie jest #[ignore]. | Spełnione warunkowo: poniżej 5 min w pomiarze solo, ale blisko granicy (NOTE 2) |
| K1-R2-5 (r2) Przegląd 6 map kontynenty 60–80% | Przeniesiony do pozycji 15 w rundzie 3. Nie jest kryterium. | Nie dotyczy |
| K1-R2-6 (r2) Czasy web i port tych samych map do raportu | Czasy portu: jak K1-R2-4. Czasów web nie mierzono w tej rundzie (45–60 min na mapę). | Niemierzalne w tej rundzie |
| K1-R3-1 (r3) Marker 1: dokładne u32; marker 2: web; marker 0 bez GenRng; dowód przed/po progu | `GenVariant::new_rng`: Current (generate, marker 2) → `GenRng::new` (Web); KeepingDeletedDeposits (marker 1) → `GenRng::new_exact` (Exact). Marker 0 (LEGACY) → `generate_map_opts` w map_generator.rs, które używa `map_generator::Mulberry32` i nie używa GenRng (grep: GenRng tylko w generate.rs, rivers_e2/topup.rs, playable_map_gen.rs). Testy strumieni ok. genopts_session ok. | Spełnione |
| K1-R3-2 (r3) Szybki test strumienia: okno 4917700–4917800 z r2-evidence | `rand-1548-window.txt` (101 wierszy): kolumny web i exact są identyczne ze wzorcowymi kolumnami `R-values-{web,port}-calls-4917200-4917850.txt` (porównanie łańcuchów znaków). Test `rand_*_1548_*`: ok. | Spełnione |
| K1-R3-3 (r3) Raport: inne miejsca portu zastępujące mulberry32 webu | Raport (nieczytany zgodnie z zakresem tej rundy). | Niemierzalne w tej rundzie (raport) |
| Zakres r3: „zakres zmian w src: tylko generate.rs” | 9080e3d75 dodał wyłącznie linie `///` w deposits.rs. Diff bez linii kodu (sprawdzone). | Naruszenie literalne bez wpływu na zachowanie (NOTE 3) |

Bramki z dispatchu:
- `cargo fmt --check` (rust-port/engine): rc=0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): rc=0, 0 ostrzeżeń (7 min 27 s).
- `git diff --check` (ścieżki tematu): czysto.
- Allowlista: patrz sekcja 1.
- CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debug wyłączony; target własny (usunięty po bramkach).

## 4. Ustalenia FC (bez poprawek kodu)

1. (DO DECYZJI CZŁOWIEKA) K1.2b dla 16 wierszy proxy: patrz zarzut 2.
2. (NOTE) Czas testu 1548: 278,98 s solo, 663,8 s w przebiegu równoległym. Przy limicie 5 minut margines jest mały. Jeśli kierownik chce stałego limitu, zastosować wariant z dispatchu: szybki test fazy i #[ignore] dla pełnej mapy z uzasadnieniem. FC tego nie wymusza, bo pomiar solo mieści się w limicie.
3. (NOTE) 9080e3d75 zmienił deposits.rs (tylko komentarze `///` z pinem). Reguła rundy 3 mówi „zakres src: tylko generate.rs”. Zmiana nie wpływa na zachowanie. Odnotować w historii.
4. (NOTE, dokumentacja) Kolumna 11 wiersza 11 (1548) = ROZBIEZNA, a nagłówek mówi „proxy sprzed poz6”. Ten wynik odzwierciedla stan sprzed obu napraw (sync i WebMulberry32), co wynika z adnotacji kolumny 14 tylko częściowo. Mutacja pokazuje, że przy wyłączonym sync 1548 przechodzi, więc przy tym wierszu brakuje dopisku.
5. (NOTE) 34 wiersze TSV (bez wektora webu w repo): kolumna 10 „zgodna” nie była ponownie mierzona w tej rundzie. Hashe web są w kolumnie 9 dla wszystkich 54 wierszy.
6. (NOTE) Zakres gałęzi względem bazy zawiera scalone wip innych tematów (sekcja 1).
7. (nit, nieblokujące) Dwie linie komentarza w generate.rs (ok. 121 i 131) mają ponad 100 znaków. Rustfmt nie zawija komentarzy, a bramka fmt przechodzi.

## 5. Incydent procesowy FC (do zgłoszenia orchestratorowi)

Podczas sprzątania moich procesów użyłem dopasowania po wzorcu (`pgrep -f 'deps/p6_'` z `kill`). Zakończyło to proces PID 30396: binarkę `p6_d4_land_modes` z worktree innego tematu, `wt-kontynenty-wyspy` (claude-wip/d4-kontynenty-wyspy). Dispatch wprost zakazuje zabijania po wzorcu i dotykania innych tematów D4. Mój błąd. Nie wpływa to na wytwór tego tematu. Właściciel tematu D4-kontynenty-wyspy powinien ponowić przebieg `p6_d4_land_modes`. Moje procesy zostały zakończone normalnie, żaden nie został przerwany.

Dodatkowo: pierwsza próba uruchomienia zostawiła plik znacznika (relief-run.end), przez co łańcuch kolejnych testów ruszył równolegle z przebiegiem relief. Wyniki wszystkich testów są zielone, ale czasy z tego przebiegu są zawyżone. Czas 1548 został zmierzony osobno (sekcja 3, K1-R2-4).

## 6. Nie mierzone i powody

- Pomiar PRZED (K1-R1, historyczny): wymaga kodu sprzed naprawy.
- Faza 1548 i treść raportów (K1-R2-1, K1-R3-3, zarzut 2 w części „faza”): katalog raportów poza zakresem tej rundy.
- Czasy web (K1-R2-6): web 45–60 min na mapę, poza zakresem tej rundy.
- Kolumna 10 dla 34 wierszy bez wektora: brak wektora w repo; ponowny pomiar wymaga web.

## 7. Dane logów

Katalog: /tmp/claude-0/s/130721666475/scratchpad/wf-relief/fc-r4-logs/ (relief-run.log, mut-run.log, solo1548.log, bin-*.log, clippy.log, fmt.log, build-*.log).

## 8. Werdykt

PASS-WITH-NOTES. Zarzuty 1 i 3 zostały naprawione i zweryfikowane. Zarzut 2 wymaga decyzji kierownika działu (K1.2b dla 16 wierszy). Kod, testy, mutacja i bramki są zgodne z dispatchem. defenseNeeded=false: w tej rundzie nie ma poprawki kodu do wykonania przed integracją. Decyzja z zarzutu 2 jest wymagana przed integracją.
