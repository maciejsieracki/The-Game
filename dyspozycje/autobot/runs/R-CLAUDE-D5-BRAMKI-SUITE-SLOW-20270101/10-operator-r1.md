STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101
GOAL: Poz. 201: tools/bramki-przed-push przy zmianach silnika pokazuje i uruchamia cele wolne (suite_slow, p6_d4_relief_seeds) jako osobne, jawnie oznaczone dlugie bramki zgodne z jobem linux-slow w rust-engine.yml, z czasem, i ma strażnika K2 na rozjazd z CI.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-slow, galaz claude-wip/d5-slow, baza f28b2ee05c. Allowlista tools/**, katalog runu. Pliki: tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101/10-operator-r1.md. Commit: SHA w polu commit raportu StructuredOutput (commit tematu po dodaniu tego raportu). Brak push, merge, PR, zmian w gra/. Bez cargo (brak uruchomienia celow wolnych, K3).

Dane wejsciowe PRZED (K1):
- Zmiana rust-port/engine/src/lib.rs (mutacja plikowa, cofnieta kopia): plan wybiera engine-clippy i engine-testy (obie szybka: false, NIE URUCHOMIONO), a takze client-testy, client-clippy, src-tauri-clippy, gpu3d-lokalnie, bridge-contract-cjs jako dlugie (przez Cargo path=).
- Cele wolne byly UKRYTE wewnatrz tych dwoch zbiorczych bramek: engine-clippy mial 3. polecenie `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings`, engine-testy mial 2. polecenie `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast`. Plan i --bez-dlugich nie nazywaly celow wolnych, nie podawaly czasu i nie dawaly osobnego statusu POMINIETE.
- Uwaga do zalozenia zadania: PRZED cele wolne NIE byly nieobecne w planie; byly w bramkach zbiorczych. Problem to brak ich jako osobnych, nazwanych bramek z czasem.
- Test: node --test dla bramki-przed-push i bramki-dlugie: 95/95 zielone (PRZED).

Zmiany (PO):
- tools/bramki-przed-push.map.json: z engine-clippy i engine-testy usunieto polecenia celow wolnych (fmt, clippy --all-targets i cargo test --all-targets zostaja). Dodano bramki engine-slow-clippy (clippy -D warnings suite_slow + p6_d4_relief_seeds) i engine-slow-testy (cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast), obie szybka: false, katalog rust-port/engine, cargo: true. Opis engine-slow-testy: dluga, szacunek ok. 50 min wg zadania, NIE zmierzone w tym biegu. Dopisano je do crate rust-port/engine, do workflowy rust-engine.yml (lokalne) i do reguly rust-engine.yml dla zmian i18n. Polecenia sa identyczne z krokami CI linux-slow (Slow engine targets i Clippy (slow targets)).
- tools/bramki-przed-push.test.mjs: dodano 2 testy K2 slow (D5-201): (a) kazdy check joba linux-slow rust-engine.yml ma dlugą bramke engine-slow-* rust-port/engine o tym samym argv, szybka: false, (b) mutacja w pamieci: usuniecie engine-slow-testy z mapy albo engine-slow-clippy z crate zostawia krok CI bez pokrycia (test sprawdza, ze luka jest wykryta).

Dane PO (K1):
- Zmiana rust-port/engine/src (ta sama mutacja, cofnieta): Dlugie bramki: engine-clippy NIE URUCHOMIONO, engine-testy NIE URUCHOMIONO, engine-slow-clippy NIE URUCHOMIONO (dluga; zrobi CI albo --pelne), engine-slow-testy NIE URUCHOMIONO (dluga; zrobi CI albo --pelne).
- --wszystkie --bez-dlugich --plan: engine-slow-clippy POMINIETE (--bez-dlugich), engine-slow-testy POMINIETE (--bez-dlugich) — jawnie, nie zielone.
- tools/bramki-dlugie.mjs --lista: engine-slow-clippy i engine-slow-testy wypisane z poleceniem i opisem; engine-clippy i engine-testy bez celow wolnych.
- Szybkie bramki dla zmian w tym tematu (node tools/bramki-przed-push.mjs, bez --pelne): bramki-testy ZIELONA (real 2.2 s, user 1.8 s, sys 0.7 s), git-diff-check ZIELONA, i18n-kod-en ZIELONA (real 0.5 s). Wynik: wszystkie wybrane bramki zielone.
- git diff --check f28b2ee05c: czysto.
- Wszystkie 27 plikow tools/**/*.test.mjs (find tools -name '*.test.mjs'): 27/27 zielone, 0 failing. Pliki testow bramki-przed-push: 86 testow zielonych po zmianie (PRZED 95 lacznie z bramki-dlugie).

TESTY: 
- node --test tools/bramki-przed-push.test.mjs: 86/86 pass (w tym 2 nowe testy K2 slow).
- Pelna petla tools/**/*.test.mjs: 27 plikow, 0 failing.
- Mutacja K2: in-memory (kopia mapy, usuniecie engine-slow-testy lub wpisu crate engine-slow-clippy) -> test wykrywa luke. Plik mapy na dysku nie byl mutowany w tym kroku.
- Cele wolne (suite_slow, p6_d4_relief_seeds) NIE uruchomione lokalnie (brak cargo, K3 dopuszcza). Ich czas nie jest zmierzony: 50 min to szacunek z zadania.
- Nie uruchomiono npm (brak node_modules frontendu; bramki frontendu nie byly wybrane przez zmiany).
- Cargo target: nie powstal (brak .target w worktree).

BLOKADY: brak. Uwaga: czas ok. 50 min pozostaje niezmierzony; CI linux-slow nie zostal odtworzony lokalnie (wymaga kompilacji i czasu, poza zakresem K3).

RUNDY: 1/10
NASTEPNY KROK: Evaluator weryfikuje diff tools/** (map i test), potwierdza K1 PRZED/PO i K2 (mutacja w pamieci); Final Control ocenia zgodnosc z K3. Brak integracji, push i PR w tym etapie.
DEPLOY/PUSH: NIE WYKONANO
