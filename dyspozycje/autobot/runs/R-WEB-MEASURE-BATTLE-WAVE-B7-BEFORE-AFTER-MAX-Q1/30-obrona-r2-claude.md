STATUS: BLOCK
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: odpowiedź na 7 zarzutów Evaluatora do raportu operatora r2 (2950f7121): każdy zarzut przyjęty albo odrzucony z dowodem; poprawki dokumentacji; jawne NIE ZMIERZONO tam, gdzie pomiaru nie ma.
ZMIANY/COMMIT: tylko dokumentacja: 30-obrona-claude.md (ten raport, wersja r2) i K1-harness.md (korekta speedMul 512 + sekcja „Korekta r2 (obrona)"). Zero zmian w gra/. Pliki pomiarów (pomiary/*.json, tabele S1–S4b) bez zmian.

ODPOWIEDZI NA ZARZUTY (r2):
(A) S5 zasadzka: PRZYJĘTE. Zarzut trafny: zdanie „odroczenie na osobną rundę" nie jest zakończeniem zadania r2. S5 NIE ZMIERZONO. Powód techniczny potwierdzony: sonda mode=battle (drv.cjs, battle-engagement-lock-run.cjs) nie ma parametru rozstawienia zasadzki; kopie /home/user/vb-bmeas-base i /home/user/vb-bmeas-cand nie istnieją w tej sesji, więc sondy nie da się rozszerzyć i uruchomić w tej rundzie.
(B) S7 bitwa ręczna: PRZYJĘTE. Ten sam powód (brak trybu ręcznego w sondzie, brak kopii). NIE ZMIERZONO.
(C) Łucznicy S3 bez instrumentacji: PRZYJĘTE jako wniosek z kodu, nie z pomiaru. Potwierdzone w gra/data/combat-params.json: ranged_damage_mult.lucznik_piesi = 2 (Typ Distance, nazwa „Lucznik…"). Formuła „max(1; 4−3) × 2 = 2 pkt przed rzutem na trafienie" jest hipotezą z kodu. Brak dowodu liczbowego na hitPct, obrażenia na strzał i HP celu; brak dowodu, że 0 zabójstw wynika z tej formuły. Wniosek o łucznikach oznaczony jako NIE ZMIERZONO (instrumentacja strzału, drugi skład).
(D) Niezmiennik S4b (ziarna 2, 4, 8): PRZYJĘTE i doprecyzowane. Zweryfikowane w cand-battles.json: violations = 1 w S4b dla ziaren 2, 4 i 8; we wszystkich innych wierszach kandydata violations = 0. Liczniki bazy są nieważne: w base-battles.json lockedStrikes = 0 w 40/40 zapytaniach, co wynika z shimu _liveEngagers → [] (K1-harness.md), a nie z zachowania bazy. Stąd nie wolno wnioskować, że baza nie miała zwarcia. Rozstrzygnięcie (regresja czy przedistniejące) wymaga poprawki sondy na kopii bazy: NIE ZMIERZONO. Zestawienia z regułami USTALEŃ Z1–Z10/D2 nie wykonano w tej rundzie: przyjęta luka.
(E) K1-harness.md, sprzeczność „speedMul 512" obok „speedMul 8": PRZYJĘTE i poprawione. Wartość 512 występuje tylko w starym measure-auto.cjs (pomiar bitwa-duza), który nie jest używany w K4. Obowiązuje speedMul 8. Zdanie „Stan po rundzie 2" o braku sprzeczności zastąpione opisem stanu rzeczywistego (sekcja „Korekta r2 (obrona)").
(F) Wniosek w języku gry niekompletny i zbyt mocny: PRZYJĘTE. Wniosek poniżej zawiera S5 i S7 jako NIE ZMIERZONO, usunięto zdanie „pogorszeń nie stwierdzono", a naruszenia S4b wpisano jako nierozstrzygnięte.
(G) Status PASS-WITH-NOTES zawyżony: PRZYJĘTE. Status zmieniony na BLOCK. Z 6 zadań r2 wykonane są korekty dokumentacji (zadania 3, 4 i 5 z dyspozycji częściowo); S5, S7, S6 i poprawka liczników bazy S4b nie zostały wykonane. Brak nowych pomiarów w tej rundzie.

TESTY:
- Brak nowych pomiarów w tej rundzie.
- Weryfikacja surowych plików (pomiary/): cand-battles.json — 40 zapytań, violations > 0 tylko w S4b (ziarna 2, 4, 8, po 1 przypadku). base-battles.json — lockedStrikes = 0 w 40/40 (skutek shimu).
- Źródło parametru: gra/data/combat-params.json, klucz ranged_damage_mult (slinger 3, lucznik_piesi 2).
- Bramki tsc/testy: NIE URUCHOMIONO (zmiany tylko w dyspozycjach).

WNIOSEK W JĘZYKU GRY (zastępuje wniosek r2 z 10-operator-claude.md):
- Piechota kontra piechota (S1): mediana bitwy 18,5 → 15 rund (zakres kandydata 11–17); straty zwycięzcy 5,75 → 2,57 żołnierza. Wynik zmierzony na 8 ziarnach, jeden przypadek nierozstrzygnięty w kandydacie.
- Hybrydy kontra piechota (S2): mediana 14 → 12,5 rundy; zwycięzca bez zmian (atakujący 8/8); straty zwycięzcy 2,25 → 1,00.
- Łucznicy kontra piechota (S3): mediana 6,5 → 6,5 rundy; zwycięzca bez zmian (obrońca 8/8); zero zabójstw w obu wersjach. Przyczyna: NIE ZMIERZONO (wniosek z kodu, patrz (C)).
- Konnica zwarciowa (S4a): 5 → 4,5 rundy; zwycięzca bez zmian (atakujący 8/8).
- Rydwany (S4b): 20,5 → 16 rundy; zwycięzca bez zmian (atakujący 8/8). Naruszenia niezmiennika celu w 3 ziarnach kandydata: NIEROZSTRZYGNIĘTE, baza nieporównywalna (shim).
- S5 zasadzka: NIE ZMIERZONO.
- S6 oblężenie: NIE ZMIERZONO.
- S7 bitwa ręczna: NIE ZMIERZONO.
- Zakres obowiązywania: tylko zmierzone składy S1–S4b, 8 ziaren, poziom maksymalny (speedMul 8, trudność ×1,05 symetrycznie — przybliżenie).

BLOKADY:
1. S5 zasadzka — wymaga rozszerzenia sondy o rozstawienie zasadzki (źródła: gra/tools/battle-ambush-*-test.cjs, ambushDeploy.ts) i odtworzenia kopii baza/kandydat.
2. S7 bitwa ręczna — wymaga trybu ręcznego w sondzie (źródła: gra/tools/battle-manual-*-entry.js) i kopii.
3. Niezmiennik S4b — wymaga bazy bez shimu liczników (wstrzyknięcie właściwego _liveEngagers/_engageMelee na kopii bazy) i zestawienia z USTALENIAMI Z1–Z10/D2.
4. S6 oblężenie — poza sondą mode=battle (brak murów i machin).
5. Łucznicy: instrumentacja strzału (hitPct, obrażenia, HP celu) i drugi skład — NIE ZMIERZONO.
6. Wariant asymetrycznej trudności (gracz ×1,00 vs AI ×1,05) — NIE ZMIERZONO.
Decyzja o fali bitewnej nie może zapaść na podstawie tej rundy: brakuje pomiaru dwóch zachowań zmienionych najmocniej (S5, S7).

RUNDY: 2/5 (obrona r2; bez zmian w liczniku rund operatora)
NASTĘPNY KROK: runda 3 (Operator): odtworzyć kopie baza (1a571aee1) i kandydat (ed46bfefe) poza repo; rozszerzyć sondę o S5 (rozstawienie zasadzki), S7 (tryb ręczny) i poprawkę liczników bazy S4b; zmierzyć na 8 ziarnach × 2 scenariusze na poziomie maksymalnym; następnie tabela S5/S7 i rozstrzygnięcie S4b.
DEPLOY/PUSH: NIE WYKONANO
