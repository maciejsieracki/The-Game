STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: salwa hybryd (ruch -> wszystkie oszczepy -> cios, zasieg 1) bez regresji walki wzgledem bazy
ZMIANY/COMMIT: kandydat e35a2b8ac; baza a02c5970644d358a99fbc68846f3956b7cd96a86 jest przodkiem kandydata (merge-base --is-ancestor: tak). Diff: 9 plikow, +332/-110 (gra/data/units.json, gra/src/battle/battleScene.ts +2, 5 plikow gra/tools, 2 raporty runs/). Zmiany w allowliscie tematu; brak sladow poza nia.

TESTY (surowe, wlasny przebieg na e35a2b8ac, node_modules zlinkowane, harness przy maksimum jak w dispatchu):
- tsc --noEmit: rc=0 (0 bledow)
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- battle-hybrid-salvo-test: rc=0 (zielony, ale tylko wlasciwa test salwy)
- battle-hybrid-salvo-mutation-test: rc=1 — "FAIL mutacje niewykryte: M3 strzal pojedynczy hybrydy"; test oznacza M3 jako "rownowazna w kodzie", ale sam konczy sie bledem (rc=1)
- battle-engagement-lock-test rc=0; battle-engagement-lock-mutation-test rc=0 (13 mutacji wykrytych)
- battle-full-move-strike-test: rc=1, "4/6 pass, mutacje wykryte 4/4"; msmInf=0, postHitThenMoveRanged=0 (we wszystkich 3 ziarnach), reszta metryk OK (maxStrikes=1)
- battle-routed-pursued-destroyed-test: rc=1, "38 PASS, 1 FAIL" (baza wg Evaluatora i obrony 39/0)
- 5 bramek referencyjnych: zielone. Pelny zestaw battle-* (83 pliki) NIE ZMIERZONO (nikt, wlacznie z Operatorem).

OCENA ZARZUTOW:
1. (full-move-strike 4/6) — NAPRAW. Odtworzone: czerwony na kandydacie, zielony na bazie wg Evaluatora. Przyczyna nieustalona (obrona sama przyznaje). Realna zmiana zachowania: po ciosie brak ruchu u piechoty/lucznikow (postStrikeMoves 23/21 -> 0/0). Regresja gry lub zle zalozenie testu — niewyjasnione, asercji nie wolno oslabiac.
2. (routed-pursued 38/1) — NAPRAW. Odtworzone: 38 PASS 1 FAIL rc=1; przyczyna niezmierzona.
3. (brak mutacji) — ODDAL czesciowo: plik istnieje (obrona go dodala), M1,M2,M4,M5 wykryte; M3 niewykryta i test mutacyjny konczy rc=1. Wymaga albo mutacji realnie wykrywanej, albo formalnego wylaczenia M3 z kodem wyjscia 0 (decyzja orkiestratora; nie moja).
4. (slabe granice testu salwy) — ODDAL czesciowo: obrona dodala dolna granice, H3, Q92, cios po salwie; nie zweryfikowalem kazdej asercji osobno, ale test zielony.
5. (czerwony na bazie -> zielony) — ODDAL: obrona wykazala (baza FAIL 14, kandydat OK); nie powtarzalem na bazie.
6. (pomiar AUTO przed/po) — ODDAL czesciowo: pomiar hastati+lucznicy i hybrydy 2 ziarna wg obrony; zestawy rzym_grecja/konnica/bitwa_duza_pole NIE ZMIERZONO.
7. (pelny zestaw battle-*) — NAPRAW: nadal NIE ZMIERZONO; bez tego nie ma dowodu braku innych regresji.
8. (kryteria konca) — potwierdzone: oba poprzednie raporty maja STATUS BLOCK; kryteria niespelnione.

WERDYKT: FAIL. Kandydat wprowadza dwie regresje wzgledem bazy (full-move-strike, routed-pursued), zadnej nie wyjasniono ani nie naprawiono; mutacyjny test salwy konczy rc=1; pelny zestaw battle-* niezmierzony.

BLOKADY: brak infrastrukturalnych; dwie niewyjasnione regresje testow; M3 do decyzji orkiestratora.
RUNDY: 2/5 zuzyte, nastepna r3
NASTEPNY KROK: Operator r3 (ten sam ID, baza e35a2b8ac): zmierzyc moveLeft w chwili ciosu i zwiazania lucznikow; ustalic czemu uciekinierzy ziarna 4 nie dobiegaja do krawedzi; naprawic kod (nie testy) albo uzasadnic zmiane regula gry i dopasowac test z DECISION_REQUIRED; pelny zestaw battle-* baza vs kandydat; M3 -> mutacja wykrywalna albo jawne wylaczenie z rc=0.
UWAGI-DLA-ORKIESTRATORA: dwa pierwsze zarzuty moga oznaczac regule gry (brak ruchu po ciosie przy salwie) wymagajaca decyzji wlasciciela, jesli okaze sie zamierzona.
DEPLOY/PUSH: NIE WYKONANO
