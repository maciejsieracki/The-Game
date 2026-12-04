# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Final Control (runda 2/5)

STATUS: BLOCK
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnąć zmierzeniem, czy AI przestaje atakować po T3 mimo wojny (błąd AI), czy to artefakt scenografii.
ZMIANY/COMMIT: kandydat a88a3be39; baza af5a259028940fe63dfd60af5dbef1820ae5428a jest przodkiem (`git merge-base --is-ancestor` = OK). `git diff af5a259..a88a3be39`: 9 plików (raporty 10/30, 6x data/r2-*.json, gra/tools/ai-war-noattack-diag-live.cjs); 0 plików w gra/src, gra/data, patch-bundle.cjs. Allowlista zachowana.

## Weryfikacja własna
- Dane potwierdzone z surowych JSON: r2-scen-777-t7-stall-warn.json: stallEndTurnWarn=["[EndTurn] blocked: gameOver"], topups=2; r2-ctrl-4242-t12-stall.json: "oferta handlowa AI czeka na decyzję gracza", topups=1; r2-ctrl-777-t21.json: ok, topups=4.
- Bramki (tsc, 5 referencyjnych, testy tematu): NIE URUCHOMIONE — worktree bez gra/node_modules, a kandydat nie zmienia gra/src ani gra/data (kryterium zerowych zmian w grze spełnione); NIE ZMIERZONO.

## Ocena zarzutów (bez etykiet ról)
1. Brak werdyktu: SŁUSZNY, NAPRAW. Kryterium binarne tematu niespełnione.
2. Kontrola naturalna >=20 tur z wojną: SŁUSZNY, NAPRAW (777 T1–T21 bez wojny; 4242 tylko T1–T12, zatrzymanie ofertą handlową).
3. Scenariusz 777 kończy się gameOver w T6: SŁUSZNY, potwierdzone danymi; NAPRAW scenografię.
4. Mechanizm przejęcia pustej stolicy (4242) niezmierzony: SŁUSZNY, NAPRAW (sedno tematu).
5. Niespójność liczby ataków/etykiet tur: SŁUSZNY, skorygowane przez obronę; ODDAL jako uwaga (dodać pole liczby ataków do harnessu w rundzie 3).
6. Tabela 777 z pliku bez capOwner/meCities: SŁUSZNY, przyznane; ODDAL (oznaczyć źródło pól).
7. Deklaracja patch-bundle bez zmiany w diffie, esbuild poza repo, brak SHA/MD5 bundla: SŁUSZNY; ODDAL jako uwaga (korekta raportu 10, podać SHA/MD5 bundla).
8. Maksimum mapy/rywali niepotwierdzone: CZĘŚCIOWO SŁUSZNY; ODDAL (helper generals-max-level.cjs albo jawne założenie).
9. Doładowanie skarbca bez przebiegu porównawczego: SŁUSZNY, ale przyczyny stallów (gameOver, oferta handlowa) nie zależą od skarbca; ODDAL.
10. Brak bramek: nie uznaję za zarzut (brak zmian w kodzie gry); NIE ZMIERZONO.

## WERDYKT
BLOCK: zero zmian gry (dobrze), lecz cel diagnozy nie osiągnięty; kryterium „werdykt błąd AI vs artefakt” niespełnione. Wynik częściowy: zatrzymania T6/T12 to reguły gry (gameOver, oferta handlowa), nie błąd silnika; brak ataków w T4–T10 wyjaśniony brakiem celu/końcem gry; kandydat błędu gry (pusta stolica z jednostką AI bez przejęcia, 4242 T5) nierozstrzygnięty.

BLOKADY: brak werdyktu; mechanizm przejęcia pustej stolicy; auto-odpowiedź na ofertę handlową w harnessie i ctrl 4242 do T21; scenariusz 777 bez gameOver; brak SHA/MD5 bundla; maksimum mapy/rywali.
RUNDY: 2/5 (obrona zakończona; werdykt nieosiągnięty)
NASTĘPNY KROK: runda 3/5 tego samego ID: harness odrzuca ofertę handlową, ctrl 4242 do T21, diag move vs attack przy przejęciu pustej stolicy (SHA/MD5 bundla), scenariusz bez gameOver, korekta raportu 10 (patch-bundle).
DEPLOY/PUSH: NIE WYKONANO
