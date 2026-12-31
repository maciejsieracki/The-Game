STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Poprawiono raport operatora 10-operator-r1.md (sekcje TESTY, BLOKADY, ZMIANY), dodano 10c-pomiar-przypadki-PRZED-r2.txt (surowa tabela czasów per przypadek). Brak zmian w rust-port/, gra/ i allowliście testów (git diff ad37b028e5 HEAD -- rust-port: pusty). Commit: patrz pole commit. Plik 11-evaluator-r1.md nie jest częścią commita.
TESTY:
- K1 (zarzut 1): PRZYJMUJĘ. Dowód: 10-operator-r1.md, sekcja TESTY, lista „K1, czasy PRZED per przypadek” (16 przypadków: 168x120 x5, 108x74 x5, 76x52 x5 + p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size), format wall s / user s / sys s, pomiar pojedynczych przypadków --exact na binarkach z clean-build (log: zlote-work/build-pre-r2.log). Surowe dane: dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/10c-pomiar-przypadki-PRZED-r2.txt; wszystkie 16 przebiegów rc=0 z „1 passed” (logi zlote-work/case-pre-r2-*.log). Przykład: seed_17 168x120 = 71,80 s wall / 65,17 s user.
- K2: nie dotyczy (brak zmiany testów i asercji; mutacja nie była potrzebna, bo nie ma zmiany do sprawdzenia). Stan niezmieniony.
- K3 (zarzut 2): PRZYJMUJĘ. Dowód: `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w worktree na HEAD, exit 0, „Finished `dev` profile in 59.19s” (log zlote-work/clippy-r2.log). Wynik wpisany do TESTY w 10-operator-r1.md. Zgodnie z dispatchem nie zrobiono rebuildu PO kandydata.
- Zarzut 3 (BLOKADY pkt 1, zdanie „żadną zmianą w allowliście”): PRZYJMUJĘ, zawężono. Dowód: 10-operator-r1.md, sekcja BLOKADY pkt 1 — teraz: „Zmierzono jeden kandydat profilu testowego (civ-engine opt-level = 3 …). Nie zmierzono innych wariantów profilu dozwolonych allowlistą … Wniosek ogranicza się do zmierzonego kandydata.” Zdanie o niemożliwości skrócenia usunięte. Dodatkowe warianty NIE zmierzone w tej rundzie (koszt: rebuild i ~4 min na przebieg na 4 wspólnych rdzeniach); wybrano zawężenie zdania, nie pomiar.
- Zarzut 4 (provenans PRZED): PRZYJMUJĘ. Dowód: binarki PRZED odtworzono w tej rundzie na drzewie, gdzie `git diff --quiet HEAD -- rust-port/engine/Cargo.toml` zwraca zgodność, a `git diff --stat ad37b028e5 HEAD -- rust-port` jest pusty. Log budowy: zlote-work/build-pre-r2.log (kompilacja civ-engine, Finished in 3m 37s, exit 0). W 10-operator-r1.md, sekcja TESTY, wpis „Provenans PRZED” wyjaśnia, że build-pre.log i build-pre2.log nie są dowodem i nie są podstawą pomiaru.
- Zarzut 5 (zakres p6_d4_gen_progress.rs): PRZYJMUJĘ jako wykluczenie z uzasadnieniem (nie pomiar). Dowód: tests/p6_d4_gen_progress.rs, linie 1-7 — plik sprawdza sekwencje onProgress (key, pct, phaseNum, phaseTotal) względem p6_d4_gen_progress_vectors/, a linie 13-14 wskazują wektory p6_d4_gen_progress_vectors (nie p6_d4_golden_maps_vectors). Plik jest w suite_g05 (tests/suites/g05.rs:51-52). Wpis w 10-operator-r1.md, sekcja TESTY „Zakres listy”.
- Zarzut 6 (user-time w surowych logach): PRZYJMUJĘ. Dowód: suite-level kolumna user usunięta z 10-operator-r1.md (zostały wyłącznie wall z „finished in” w logach out-*/post-*). Kolumna user istnieje teraz tylko dla pomiarów per przypadek, które zostały zmierzone bash `time` i zapisane w 10c-pomiar-przypadki-PRZED-r2.txt (kolumna 2).
- Dodatkowe kontrole po poprawkach: git diff --check: exit 0 (przed commitem); cargo fmt pin 1.100.1 i suite_guard — bez zmian kodu, wyniki z rundy 1 (potwierdzone przez ewaluatora).
- Usunięto prywatny CARGO_TARGET_DIR (.target w worktree) po bramkach, zgodnie z dispatchem.
BLOKADY:
1. Nie zmierzono innych wariantów profilu w Cargo.toml (w allowliście). Wniosek ograniczony do jednego zmierzonego kandydata. Otwarte: czy badać dalej warianty profilu, czy zmienić zakres/próg testów (decyzja właściciela).
2. Cel skrócenia nie został osiągnięty dla zmierzonego kandydata (zysk ok. -5 % mediany, w granicach rozrzutu).
3. Zakres: p6_d4_gen_progress.rs wykluczony z uzasadnieniem, nie zmierzony.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje poprawki w 10-operator-r1.md i 10c-pomiar-przypadki-PRZED-r2.txt; następnie Final Control. Decyzja właściciela: czy badać pozostałe warianty profilu.
DEPLOY/PUSH: NIE WYKONANO
