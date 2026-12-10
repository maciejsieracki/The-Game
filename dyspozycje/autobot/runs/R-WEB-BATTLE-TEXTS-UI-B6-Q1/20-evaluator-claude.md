STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z USTALENIAMI Z1-Z10 i danymi jednostek
ZMIANY/COMMIT: ocena kandydata c36ae43cb (baza 9a82fa4af). Allowlista: 8 plików (docs/encyklopedia/pojecia, runs/**, units.json, wikiBundle.json, unitInfoCard.ts, 2 testy) - wszystkie w allowliście; units.json zmiana tylko pola Opis (6 hybryd); brak zmian liczb/logiki/battleScene.ts; testy nie osłabione (2 asercje dodane; strażnik zwarcia: fraza wymagana zamieniona na zgodną z USTALENIA D2, stara dodana do zakazanych - uzasadnione).
TESTY (własny przebieg, gra/): tsc: 1 błąd znany eventViewport.ts:38. unit-descriptions-hybrid 66/0; units-battle-rules-data 76/0; wiki-rules-text-guard 28 PASS/6 zakazanych/0 FAIL; wiki-no-dev-keys GREEN; logic 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-power 6/0; unit-card-stats-engine-canon PASS; unit-context-card 29/0; unit-replace 21/21, archer-slinger 51/0, full-cost 40/0, promotion-table PASS; zelazo-super 92/0; unit-card-ranged-mult OK. Regeneracja wikiBundle: brak różnic (git status czysty). Dane zgodne z opisami (units.json: Hastati/Evocati 6/2, Wojownik germ./Gaesatae 4/4, Thorakites/Drużynnik 4/2). isHybridThrower trafia dokładnie w te 6 jednostek. ids-leak-audit 1731 ok/1 FAIL (poradnik 14-ai-zagrozenia snake_case) - plik niezmieniony w kandydacie, więc przedistniejące. entity-card-contract: błąd esbuild .webp w plikach niedotkniętych (przedistniejące, nie porównywano z bazą). Własna mutacja: NIE ZMIERZONO (nie wykonano).
BLOKADY: brak (INFRA)
RUNDY: 2/5 (ocena)
NASTĘPNY KROK: Final Control; zarzuty poniżej do r3
DEPLOY/PUSH: NIE WYKONANO

ZARZUTY
1. Rubryki WRĘCZ/RZUT tylko w units.json i panelu unitInfoCard; dispatch wymaga też wiki/encyklopedii/poradnika. docs/encyklopedia/jednostki/gaesatae.md:37 i wojownik-germanski.md:37 nadal mają stary opis bez rubryki, katalog 57-katalog-jednostek.md (np. Hastati l.634, Gaesatae l.672) bez rubryki; grep "Zasięg wręcz" w docs = 0 trafień.
2. K2 pkt 2 (podpowiedzi zasięgu w bitwie, hexContextTooltip.ts:913) niewykonane; (b) z rundy 2 dispatchu niespełnione. Operator sam wpisał to jako niezrobione.
3. K5: brak PNG panelu hybrydy mimo zmiany UI (unitInfoCard.ts) - wymagane; Operator: NIE ZMIERZONO.
4. K1 niekompletny: audyt tylko po słowach kluczowych (przyznane), 3 trafienia ocenione NIEZGODNE (unitAdapter.ts ~250, hexContextTooltip.ts:913, cityPanel.ts:8333-8344) i niepoprawione, wbrew "niezgodne popraw".
5. Brak testu dla zmiany UI unitInfoCard.ts (etykiety Zasięg wręcz / Rzut (siła) / Rzut: pociski); strażnik tekstowy tego nie pokrywa.
6. Gramatyka w opisach: "2 pocisków" (Hastati, Evocati, Thorakites, Drużynnik) - powinno być "2 pociski"; do poprawy w units.json i teście.
7. Rozbieżność dispatch (R1: dystansowi strzelają do atakującego wręcz) vs USTALENIA D2 (nie strzelają) - Operator przyjął USTALENIA (zgodne z plikiem, które potwierdziłem); orkiestrator musi potwierdzić; bez zarzutu do kodu, uwaga.
UWAGI-DLA-ORKIESTRATORA: Medżaj (Dystans, zasięg 2, atak 4) - kandydat pytania do właściciela. Mutacja własna niewykonana, ponieważ główne braki dotyczą zakresu.
