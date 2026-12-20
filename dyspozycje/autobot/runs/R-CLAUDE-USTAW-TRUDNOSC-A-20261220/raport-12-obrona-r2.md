STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-USTAW-TRUDNOSC-A-20261220
GOAL: trudnosc z kreatora trafia do kontekstow wojny i religii
ZMIANY/COMMIT: rust-port/engine/src/domain/turn_war_inputs.rs (tylko doc-komentarze: game_difficulty_of wydzielona z doc religion_unity_for_owner, usunieto "trudnosc = Normal"); commit 7c59fd840a6803ab192fc9ea89f9953ed6cc8580
TESTY: NIE_ZMIERZONO (zmiana wylacznie komentarzy; bramki cargo test/clippy do powtorzenia przez FC po zwolnieniu dysku)
BLOKADY: brak (nota: nieznana etykieta trudnosci daje blad w build_war_inputs/dipl_steps_inputs, zgodnie z precedensem replace_difficulty_of)
RUNDY: 2/5
NASTEPNY KROK: Evaluator/FC; FC powtarza cargo test + clippy
DEPLOY/PUSH: NIE WYKONANO
