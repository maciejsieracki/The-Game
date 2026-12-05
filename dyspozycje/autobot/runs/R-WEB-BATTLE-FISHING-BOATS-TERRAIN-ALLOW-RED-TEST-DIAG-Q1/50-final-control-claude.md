# R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1 — Final Control, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/src, gra/data, testach)
TEMAT: R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1
GOAL: niezależny werdykt dla kandydata d138c52618f381b6620d1c1c2c12f0a34e887dee (baza a806667b23b931eae230a6a28a1aa6697ec0bbe7).

ZMIANY/COMMIT: git merge-base --is-ancestor baza kandydat = OK. git diff --stat: 3 pliki, +215/-0 (10-operator-claude.md, 30-obrona-claude.md, gra/tools/fishing-boats-terrain-allow-diag-q1.cjs). Allowlista zachowana: zero zmian w gra/src, gra/data, istniejących testach, WERSJE.md.

WERDYKT: WADA TESTU potwierdzona niezależnie. Test oboz-lowiecki-las-znika-render-test.cjs:594 wymaga tokenu `Wybrzeze` w TERRAIN_ALLOW.lodzie_rybackie; enum został przemianowany na PlytkieMorze (hex.ts:18-19), improvement-build.ts:698 = {PlytkieMorze, Morze}; dane "Wybrzeże, Morze (ryby)"; silnik (:1277 isWaterTerrain) zgodny. Gra bez błędu, zbiór terenów niezmieniony.

OCENA ZARZUTÓW (bez etykiet ról):
1. Kolumna "dane" na sztywno: słuszny, naprawiony w d138c5261 (tokeny z JSON; mapowanie enum->etykieta to jedyne założenie). Zamknięty.
2. Mylące etykiety: słuszny (kosmetyka), naprawiony. Zamknięty.
3. r2 /PlytkieMorze/ + /Morze/ przepuszcza zbiór bez Morza: słuszny; zmierzone (r2-A PASS dla {PlytkieMorze}); r2-B z /TerenBazowy\.Morze\b/ wykrywa oba braki. Dla r2 zalecane r2-B.
4. Wpis martwy dla łodzi: informacja; potwierdzone grepem (698 jedyny zapis; 1281 default nieosiągalny dla klucza). Bez działania.
5. Skutek zmierzony na kwalifikacji terenu, nie w pełnej partii: granica pomiaru, uczciwie oznaczona. Bez działania.
Żaden zarzut nie podważa werdyktu.

TESTY (własne, surowe wyjście, cwd gra/, npm ci --ignore-scripts exit 0):
- tsc --noEmit (node ./node_modules/typescript/bin/tsc): exit 0, 0 błędów
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: ALL GREEN
- unit-replace-test: 21/21
- combat-test: All sanity checks passed
- fishing-boats-terrain-allow-diag-q1.cjs: ROZJAZD silnik vs dane []; TERRAIN_ALLOW vs silnik []; mutacja r2-A przepuszcza {PlytkieMorze}, r2-B wykrywa
- oboz-lowiecki-las-znika-render-test: 26 PASS / 1 FAIL (jedyny FAIL TERRAIN_ALLOW.lodzie_rybackie, linia 594) — odtwarza FAIL z dispatchu na kandydacie (kod gry = baza)
- Poziom: temat dotyczy kwalifikacji terenu, brak suwaków/trudności; poziom maksymalny nie ma zastosowania.
r2 nie wykonana: NIE ZMIERZONO (oczekiwane 27/0).

BLOKADY: brak.
RUNDY: 1/5. Decyzja wymagana: brak (zmiana tylko w teście, bez wpływu na grę).
NASTĘPNY KROK: orkiestrator integruje diagnozę; opcjonalnie r2 = zmiana linii 594 testu na /PlytkieMorze/ && /TerenBazowy\.Morze\b/ (testy-only, wariant r2-B).

UWAGI-DLA-ORKIESTRATORA: wpis TERRAIN_ALLOW.lodzie_rybackie jest martwy dla ścieżki qualifies (używa isWaterTerrain) — przy zmianie terenów wody trzeba zmieniać dwa miejsca; komentarze main.ts:18433 i test:588-591 nadal mówią "Wybrzeze" jako etykietę.

DEPLOY/PUSH: NIE WYKONANO
