STATUS: BLOCK (INFRA: brak miejsca na dysku podczas pelnego cargo test; zmiana i nowe testy gotowe)
DOMAIN: GAME
TEMAT: R-CLAUDE-USTAW-JAKOSC-A-20261220
GOAL: mapQuality/renderQuality/mapDetailQuality przyjmowane, przechowywane w sesji i sejwie, zdjete z unsupported_features.
ZMIANY/COMMIT: 74b18e8c0e9dd1920f07c369d7fcbbc03f088b0c (claude-wip/ustaw-jakosc-a)
 - rust-port/engine/src/domain/playable.rs: usuniete 3 wpisy NOT_IMPLEMENTED, komentarz "prezentacyjne - silnik przechowuje".
 - rust-port/engine/tests/ustaw_jakosc_a_save.rs (nowy): round-trip save_json/load_json dla 3 pol (+etykiety) wartosci nie-domyslnych; brak 3 kluczy w unsupported_features (default i wlasne); round-trip JSON StartGameParams.
 Pomiar PRZED: pola istnialy w StartGameParams i trafialy do sejwu w ciele `playable` (state.params), ale byly oznaczone NOT_IMPLEMENTED. Zapis kluczy top-level jak web (main.ts:37473-37475) NIE dodany: wartosci zyja w state.params w ciele sesji (round-trip dziala); dodanie top-level to opcja dla Evaluatora/rundy 2.
TESTY: nowy plik 3/3 ok; rustfmt --check na zmienionych plikach czysty; git diff --check czysty.
 Pelne `cargo test --no-fail-fast` w engine NIE ZMIERZONE: pad "No space left on device" (dysk 100%, civ3-target 47G wspoldzielony; usunalem tylko wlasny plik testowy). Porownanie z baza 24 FAILED niemozliwe.
 Poprzednie testy asercji "advanced:NOT_IMPLEMENTED" nie dotyczyly usunietych wpisow (grep: tylko advanced).
BLOKADY: dysk pelny - wymaga zwolnienia miejsca (sprzatanie civ3-target / worktree) przez orkiestratora, potem pelny cargo test.
RUNDY: 1/5
NASTEPNY KROK: zwolnic dysk, uruchomic pelny cargo test --no-fail-fast i porownac z 24 znanymi FAILED; Evaluator.
DEPLOY/PUSH: NIE WYKONANO
