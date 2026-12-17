STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: wariant B właściciela (Mało = baza b8e312917; Normalnie > Mało; Dużo > Normalnie; ściśle, margines >= 3%; Normalnie ma dostać WIĘCEJ rzek).
ZMIANY/COMMIT: oceniony kandydat 7fde83c24 (kod 6c653d809). Allowlista (git diff --name-only 8441e68..7fde83c): tylko gra/src/map/gen-helpers.ts + pliki w dyspozycje/autobot/runs/<ID>/ — OK. Testów nie osłabiono (w r2 nie zmieniono żadnego testu). Uwaga: „baza" z dispatchu (8441e68) to kandydat r1, nie origin/main (b8e312917).
TESTY (własne, surowe logi): tsc EXIT 0; river-always-created 15/0; river-best-effort 22/0; river-sea-buffer 9/0; river-mouth-gap-enforce 4/0; river-tree-proportion --quick 56/0; river-interior-coverage 99/0; medium-river 29/0; river-level-density 226/0. river-path-adjacency, hash-identity, world-detail, map-gen-regression, grid-coverage: nie powtarzano (R1b; ufam logom operatora 17326/0; hash 14 FAIL zamierzone, REF_HASHES poza allowlistą).
MUTACJA WŁASNA: przywrócenie starego budżetu „Normalnie" (1 / 6 / 8) w riverTreeTierBudget -> river-level-density 223 pass / 3 fail (D1 pangea z7: 2041 < 1979 < 2597; D2 pangea z7 Normalnie/Mało 0,970; D2 kontynenty 168x120 z7 1,008). Test poziomów jest więc dowodowy. Plik przywrócony (git checkout).
Zgodność liczb: tabela przed->po operatora zgodna z baza z r1/pomiary/przed-*.jsonl (np. kontynenty 84 z42 Normalnie 824, Mało 787) i z moim wynikiem testu.
BLOKADY: zarzuty niżej.
RUNDY: 2/5 (ocena r2)
NASTĘPNY KROK: decyzja właściciela (czas Pangea / „Normalnie" maleje) -> Obrona -> Final Control.
DEPLOY/PUSH: NIE WYKONANO

ZARZUTY
1. Cel B niespełniony: „Normalnie dostaje WIĘCEJ rzek" — w tabeli r2 „Normalnie" MALEJE względem bazy na 6 z 12 map nie-Ziemia: Kontynenty 84x60 (z42 -1,3%, z7 -6,7%, z777 -2,7%), Pangea z42 (-3,6%), Wyspy z42 (-0,3%), Wyspy z777 (-3,1%); na Ziemi 0% (zgodnie z ograniczeniem Q2=A). Wzrost tylko na 6 mapach. Dowód: r2/pomiary/tabela-pola-rzek-r2.md. Operator to ujawnił, ale to realne niespełnienie decyzji właściciela (widoczne zmniejszenie domyślnej mapy na małych kontynentach).
2. Limit czasu przekroczony: dispatch dopuszcza max +15% czasu generowania; Pangea 168x120 „Normalnie" +35% (z7: 47,6 -> 63,5 s w r2/pomiary/30-...; operator podaje +19..+35%). Wg dodatku: STOP -> DECISION_REQUIRED; operator słusznie zatrzymał, ale kandydat jako dostawa łamie limit.
3. Dużo na Ziemi i niektórych mapach nie rośnie (Pangea z42 +0,0%, z7 +1,1%, z777 +0,9% vs baza) — dopuszczalne (cel to kolejność, nie wzrost), ale marginesy Dużo/Normalnie na Pangei 1,070-1,22 są bliskie progu 1,03 dla z777 po stronie Normalnie/Mało (1,033 na kontynentach 84x60 z42) — niski zapas, ryzyko kruchości przy zmianach generatora (uwaga, nie blokada).
4. Brak uruchomionych długich bramek (map-gen-regression, river-grid-coverage, world-detail-coast-river) oraz hash-identity czerwone (14/20) bez odświeżenia REF_HASHES — pass->fail względem bazy do czasu decyzji i odświeżenia poza allowlistą (zamierzone, ale bramka niezielona).
5. Sprawdzian „Mało = baza" udokumentowany tylko ręcznym md5 na 3 mapach (30-czas-i-hash-mało.txt); nie ma testu w repo pilnującego tej bit-identyczności (poza hash-identity, które dla Mało nie zostało pokazane jako zielone w logu). Nie powtórzyłem md5 (NIE_ZMIERZONO); liczby pól Mało na 15 mapach zgodne z bazą (zweryfikowano z przed-*.jsonl).
