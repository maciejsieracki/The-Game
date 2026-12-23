STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223
GOAL: kamera 3D podczas i po ruchu jednostki zachowuje się dokładnie tak jak w web.
ZMIANY/COMMIT: oceniany a7c2848f09fe55cddf47402be2acf250aba27b2a; bez zmian w kodzie ze strony Evaluatora.

KRYTERIA (własny worktree, web z git show 07d2fbd72)
1. PRAWDA. Tabela obejmuje wszystkie rodzaje ruchu z dispatchu. Sprawdzone w kodzie: 7108-7112, 7133, 7308-7323,
   31213-31296, 31541-31542, 31684-31706, 32679-32710, 43715-43720, 43792, 44073-44203, camera.ts update/focusAt.
   Web skacze raz na heks startu, przed startAnimatedMove; gałąź animacji w renderLoop kamery nie śledzi.
2. PRAWDA. Porównanie z portem zgodne z kodem.
3a. PRAWDA. Różnica poprawiona. MoveUnit w silniku wymaga zaznaczonej jednostki i nie otwiera bitwy, więc warunek
   "ta sama jednostka, sesja i tura" obejmuje też marsz z atakiem. 5 mutacji powtórzonych na końcowym commicie: 5/5 czerwone.
4. PRAWDA. "Brak źródła w porcie" wypisane, bez kodu.
5. PRAWDA (niżej).
Zakres: 3 pliki, wszystkie w allowliście; move_anim.rs, World::reload i tick_move nietknięte.

TESTY
- cargo test --features gpu3d --lib: 97 passed / 0 failed / 1 ignored.
- clippy --lib --tests -D warnings: tylko znany incompatible_msrv bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check: 0. git diff --check: 0. Stanu PRZED (95) nie mierzyłem ponownie.

UWAGI (nie wymagają Obrony)
1. Okno poznaje rozkaz po różnicy dwóch klatek. Gdy kilka komend trafi w jedno przeładowanie (wolna mapa, okno
   zminimalizowane): zaznaczenie+ruch nie da skoku, dwa ruchy dadzą skok na pierwszy start, a szturm od startu do zdobycia
   miasta może dać skok, którego web nie ma. Wniosek z kodu, nieodtworzony. To samo ograniczenie ma animacja ruchu.
2. Skok do następnej armii po wyczerpaniu ruchu (web 44203) pozostaje niezrobiony; wymaga osobnego tematu z wyborem jednostki.
3. onMarchStep z D2-1 nie powinien być podłączany do pozycji po ruchu (podwójny lub błędny skok); dotyczy D2-21.
4. Próbne scalenie (merge-tree) z wip, claude-d2-focushex-fc i claude-r3d-ruchsciezka-fc: każde osobno bez konfliktów;
   bramek na scalonych drzewach nie mierzyłem. RUCH-SCIEZKA dodaje last_player_move z numerem seq: po scaleniu kamera
   mogłaby z niego korzystać zamiast porównywać klatki, co usuwa uwagę 1.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
