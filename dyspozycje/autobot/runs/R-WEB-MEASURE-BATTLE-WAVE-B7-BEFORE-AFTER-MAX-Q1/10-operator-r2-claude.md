STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: liczbowo pokazać zmianę bitwy po fali (baza 1a571aee1 vs kandydat ed46bfefe), poziom maksymalny; runda 2: S5 zasadzka, S7 bitwa ręczna, łucznicy S3, niezmiennik S4b, K1, wniosek.
ZMIANY/COMMIT: tylko dokumentacja w dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1/ (10-operator-claude.md, K1-harness.md). Baza r2 = 9525eea52 (pliki pomiarów i tabele S1–S4b bez zmian).
TESTY:
- Brak nowych pomiarów w tej rundzie. Ponownie odczytane surowe pliki: S3 baza i kandydat, 8 ziaren (base-battles.json, cand-battles.json).
- S3 (łucznicy 14 vs piechota 14): baza i kandydat 8/8 ziaren: atakujący 0 żywych, obrońca 14 żywych; rundy baza 4–8, kandydat 5–7; strzały dystansowe 28 na bitwę w obu drzewach; zwarcie 27–52 akcji.
- Wniosek łuczników (z danych i kodu, NIE z osobnej instrumentacji): pojedynczy strzał = max(1; 4−3) × 2 (mnożnik łuczników pieszych, combat-params ranged_damage_mult.lucznik_piesi) = 2 pkt przed rzutem na trafienie; obrona celu 4, pancerz 3; obrażenia rozproszone na 14 obrońców → brak zabójstw. To wygląda na cechę gry, nie artefakt sondy; potwierdzenie na innym składzie NIE ZMIERZONO.
- S4b niezmiennik (3 naruszenia w kandydacie, ziarna 2, 4, 8): NIE ZMIERZONO w tej rundzie. Liczniki bazy są niewiarygodne (shimy sondy, K1-harness.md), więc porównanie wymaga poprawki sondy na kopii.
- S5 zasadzka (≥8 ziaren × 2): NIE ZMIERZONO. Sonda `mode=battle` nie ma rozstawienia zasadzki (źródło: gra/tools/battle-ambush-*-test, ambushDeploy.ts).
- S7 bitwa ręczna: NIE ZMIERZONO. Sonda nie ma trybu ręcznego (źródło: gra/tools/battle-manual-*-entry.js).
- Bramki tsc/testy: NIE URUCHOMIONO (diff tylko w dyspozycjach).
- K1-harness.md: sprzeczne zdania z r1 nie występują w tym pliku; dodano sekcję „Stan po rundzie 2” z listą NIE ZMIERZONO.
BLOKADY: S5, S7, S6 (oblężenie — odnośnik do SIEGESTALL), niezmiennik S4b, potwierdzenie wyniku łuczników na innym składzie: NIE ZMIERZONO w r2. Powód: rozszerzenie sondy i kopii wymaga osobnej rundy.
WNIOSEK W JĘZYKU GRY (S1–S4b z pomiarów r1; S3 z wyjaśnieniem r2):
- Piechota kontra piechota (S1): bitwy krótsze o około 2–3 rundy (mediana 18,5 → 15); zwycięzca bez zmian; straty zwycięzcy mniejsze (5,75 → 2,57 żołnierza).
- Hybrydy kontra piechota (S2): mediana 14 → 12,5 rundy; zwycięzca bez zmian; straty zwycięzcy 2,25 → 1,00.
- Łucznicy kontra piechota (S3): bez zmiany wyniku ani długości (6,5 → 6,5); łucznicy przegrywają w tym składzie, bo strzały zadają 2 pkt przy pancerzu 3, a tylko przez dwie salwy przed zwarciem.
- Konnica zwarciowa (S4a): 5 → 4,5 rundy; zwycięzca bez zmian.
- Rydwany (S4b): 20,5 → 16 rundy; zwycięzca bez zmian. Najbardziej zauważalna zmiana długości.
- Zgodne z zasadami (USTALENIA): zwycięzca nie zmienia się w zmierzonych składach. Pogorszeń w zmierzonych scenariuszach nie stwierdzono.
UWAGI DLA DECYZJI O FALI:
1. Przed decyzją potrzebne: S5 zasadzka i S7 bitwa ręczna — bez nich fala nie ma pomiaru dwóch zachowań, które zmieniono najmocniej.
2. Łucznicy: słabość w S3 wynika z liczb gry (pancerz, dwie salwy); czy to ma być zmienione, to decyzja o balansie, nie błąd harnessu.
3. Niezmiennik „cel nie jest pierwszym wiążącym” (3 przypadki w S4b kandydata): nierozstrzygnięte, do osobnego tematu.
RUNDY: 2/5
NASTĘPNY KROK: runda 3: sonda z zasadzką (S5) i trybem ręcznym (S7) na kopiach; poprawka liczników bazy dla niezmiennika S4b; następnie tabela S5/S7.
DEPLOY/PUSH: NIE WYKONANO
