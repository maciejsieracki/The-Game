STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-PM-DISPLAYNAME-A-20261221
GOAL: nazwa PM/AI w stanie sesji/DTO jak web
ZMIANY/COMMIT: 05d4a0ebc; diff = 4 pliki (mod.rs, playable.rs +9, playable_owner_labels.rs, tests/p6_pm_displayname_a.rs) - w allowliscie, bez ai_turn*/gra/front.
TESTY: p6_pm_displayname_a 7/7 OK (wlasny worktree); fmt OK; clippy +1.100.1 -D warnings OK; diff --check OK. Pelny cargo test nie powtarzany (zaufano pomiarowi operatora: 4662 pass, 1 pre-existing bridge_contract).
USTALENIE (defenseNeeded): owner_labels to cache odswiezany tylko przy starcie/load/found_first_city. AI zaklada miasta w ai_turn_exec.rs:548 (advance_turn) oraz miasta zmieniaja wlasciciela przy podboju - etykieta zostaje stara ("<cywilizacja> · miasto-panstwo" zamiast "<miasto> · <cywilizacja> · miasto-panstwo"), web liczy ownerDiploLabel przy kazdym odczycie. Poprawka: wywolac refresh_owner_labels() na koncu PlayableGame::advance_turn (playable.rs:2127, poza ai_turn*) i po sciezkach podboju/zmiany wlasciciela miasta albo liczyc przy budowie DTO; dodac test (po advance_turn z zalozeniem miasta przez AI etykieta zawiera nazwe miasta).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Obrona -> ponowny Evaluator
DEPLOY/PUSH: NIE WYKONANO
