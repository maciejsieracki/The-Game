STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223
GOAL: kamera 3D podczas i po ruchu jednostki zachowuje się dokładnie tak jak w web.
ZMIANY/COMMIT: oceniany a7c2848f09fe55cddf47402be2acf250aba27b2a; FC nic nie zmieniał ani nie commitował.

ZAKRES
- merge-base z wip = 2d23881733763a480a47a9224efc1162ada15627, zgodny z dispatchem. Ponad bazą 2 commity: dispatch i praca.
- Pliki pracy: gpu3d/camera.rs, gpu3d/runtime.rs, tabela-kamera-ruch.md. Wszystkie w allowliście; move_anim.rs,
  World::reload i tick_move nietknięte, gra/ nietknięte.

KRYTERIA (web z git show 07d2fbd72)
1. PRAWDA. Sprawdzone w kodzie: 7108-7112, 7133, 7308-7323, 15000, 26120, 31213-31295, 31541-31542, 31573-31678,
   31684-31706, 32037, 32679-32710, 39870, 43337, 43367, 43718-43720, 43792, 44073-44225, 44285 oraz camera.ts.
   Wywołań camCtrl.focusAt w main.ts jest 21 i wszystkie są w tabeli; beginMoveSelectedUnitTo nie ma wywołującego.
   Gałąź animacji rusza kamerę tylko przez 44203 (następna armia).
2. PRAWDA. Porównanie z portem zgodne z kodem.
3a. PRAWDA. Skok na heks startu, odległość zachowana; 5/5 mutacji Operatora powtórzonych na końcowym commicie czerwone.
4. PRAWDA. "Brak źródła w porcie" wypisane, bez kodu.
5. PRAWDA (niżej).

TESTY (własny świeży worktree)
- cargo test --features gpu3d --lib: 97 passed / 0 failed / 1 ignored.
- cargo fmt --check: 0. git diff --check: 0.
- clippy --lib --tests -D warnings: tylko znany incompatible_msrv bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- Dodatkowo scalenie z bieżącym wip 1ca8bc36b (zawiera już RUCH-SCIEZKA): bez konfliktów; na scalonym drzewie
  gpu3d --lib 98 passed / 0 failed / 1 ignored. Clippy i fmt na scalonym drzewie nie mierzone.
- Stanu PRZED (95) nie mierzyłem ponownie. Natywnej aplikacji nie uruchamiano (zakaz).

UWAGI (nie wymagają Obrony)
1. Skutku nie widać jeszcze w grze: frontend-v2 nie wysyła move_unit (jest tylko w typach).
2. Okno poznaje rozkaz po różnicy dwóch klatek, więc kilka komend w jednym przeładowaniu może dać brak skoku albo skok
   zbędny (uwaga Evaluatora, wniosek z kodu). W wip jest już last_player_move z numerem seq: warto w osobnym temacie
   oprzeć na nim kamerę.
3. Skok do następnej armii po wyczerpaniu ruchu (44203) nadal nie istnieje w porcie; GOAL jest spełniony dla ruchów,
   które okno obsługuje. Potrzebny osobny temat.
4. onMarchStep z D2-1 nie podłączać do pozycji po ruchu (D2-21).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-kamera-podazanie-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
