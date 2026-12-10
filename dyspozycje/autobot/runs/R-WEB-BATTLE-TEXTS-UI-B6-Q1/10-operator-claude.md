STATUS: BLOCK (częściowo: runda 2 wykonała K1 (pełny przegląd trafień UI), K2 pkt 1 (rubryki WRĘCZ/RZUT w opisach 6 hybryd i w panelu jednostki), K2 pkt 3 (zasada zwarcia zgodna z USTALENIA D2/Z3/Z9/Z10/M1–M2/Z8), K3, K4; NIE wykonano K2 pkt 2 (tooltip zasięgu w bitwie) i K5 (PNG))
DOMAIN: GAME (teksty/UI/dokumentacja; zero zmian liczb, logiki i battleScene.ts)
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z USTALENIAMI Z1–Z10 oraz danymi jednostek
ZMIANY/COMMIT: baza 9a82fa4af (detach). Zmienione pliki: gra/data/units.json (wyłącznie pole Opis 6 hybryd: Hastati, Evocati, Wojownik germański, Thorakites, Drużynnik, Gaesatae; dopisana rubryka „Zasięg wręcz: 1; rzut: siła X, N pocisków; po wyczerpaniu pocisków walczy wręcz.”; diff 6 linii, bez zmian liczb); gra/src/data/wikiBundle.json (wyłącznie przez node gra/tools/bundle-wiki-for-game.cjs); gra/src/ui/unitInfoCard.ts (panel jednostki: dla hybryd etykiety „Zasięg wręcz”, „Rzut (siła)”, wiersz „Rzut: pociski”); docs/encyklopedia/pojecia/ruch-i-cios-w-bitwie.md (wiersz „Zwarcie (zablokowanie)” zgodny z USTALENIA); gra/tools/unit-descriptions-hybrid-test.cjs (+2 asercje rubryki); gra/tools/wiki-rules-text-guard-test.cjs (wymagana fraza zwarcia wg D2 zamiast wcześniejszej „strzelają do atakującego”, która była sprzeczna z USTALENIA D2; stara fraza dodana do zakazanych); dyspozycje/autobot/runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/K1-audyt.md (pełna tabela plik:linia); ten raport.
  Nie zmieniono: entityCards/unitAdapter.ts (próba zmiany odrzucona przez test unit-card-stats-engine-canon: zakaz odczytu kolumn PL w adapterze — wycofana), hexContextTooltip.ts, cityPanel.ts, battleScene.ts, liczby, logika.
  Zasięg: dla hybryd Opis mówi „zasięg wręcz 1”; źródła danych: units.json „Zasięg ataku (hex)” = 1, „Atak dystansowy” = siła rzutu (Hastati 6, Evocati 6, Wojownik germański 4, Thorakites 4, Drużynnik 4, Gaesatae 4), „Ilość pocisków” = Hastati 2, Evocati 2, Wojownik germański 4, Thorakites 2, Drużynnik 2, Gaesatae 4. Rubryka nie dodaje nowego pola danych (pole zasięgu rzutu nie jest wprowadzane).

Zarzuty FC (runda 2 — odpowiedzi):
1. BLOCK z powodu zakresu — przyjęte; runda 2 wykonuje pkt (a), (c), (d), (f); (b) i (e) poniżej.
2. K2 pkt 1 (rubryki WRĘCZ/RZUT) — WYKONANE tekstowo na istniejących danych (opisy 6 hybryd + panel jednostki).
3. K2 pkt 2 (tooltipy zasięgu w bitwie, gra/src/ui) — NIE WYKONANE: hexContextTooltip.ts:913 nie ma roli jednostki w obiekcie combat; dodanie wymaga zmiany źródła danych tooltipa (poza tym tematem). Zapisane w K1 jako NIEZGODNE (niejednoznaczne), do decyzji/kolejnej rundy.
4. Zasada zwarcia — WYKONANE i zweryfikowane z USTALENIA-WLASCICIELA.md (plik na gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0, nie na origin/main; w bazie 9a82fa4af go nie ma). Wiersz encyklopedii zawiera: dystansowa zaatakowana wręcz nie strzela i walczy wręcz (D2); wyjątek manipułów Hastati/Evocati/Triari (Z3); konnica zwarciowa i rydwany „uderz i odskocz” (Z9, Z10); machiny: katapulta tylko mury, taran i wieża nie giną od pierwszego ciosu (M1); łucznicy na murach zblokowani dopiero po wejściu wroga na mur (M2); rozbita jednostka ginie (Z8).
   Rozbieżność do zgłoszenia orkiestratorowi: dispatch i R1 pisały „dystansowi strzelają do atakującego wręcz”; USTALENIA D2 mówią odwrotnie (nie strzelają, walczą wręcz). Przyjęto USTALENIA (plik właściciela). Strażnik zaktualizowany.
5. Evocati „jedyna super-jednostka” — zostaje usunięte (R1); w UI brak tekstu „jedyna” (K1).
6. test zelazo-super — uruchomiony w tej rundzie: 92 pass / 0 fail (render-test wykonał się bez Chromium).
7. K1 niekompletny — WYKONANE: przegląd trafień słów kluczowych w gra/src/ui/** (tabela 20+ pozycji w K1-audyt.md). Niezgodne niejednoznaczne etykiety „Zasięg” dla hybryd w unitAdapter.ts ~250, hexContextTooltip.ts:913, cityPanel.ts:8333–8344 — NIE zmienione (powody w K1).
8. K3 strażnik — WYKONANE: wiki-rules-text-guard GREEN 28 fraz / 6 zakazanych nieobecnych / 0 FAIL (poprzednio 28/5; dodano zakazaną starą frazę).
9. K4 bramki — WYKONANE (wyniki poniżej).
10. K5 PNG panelu jednostki hybrydowej — NIE ZMIERZONO: nie uruchamiano Chromium/zrzutu w tej rundzie (przeglądarka /usr/bin/google-chrome obecna; brak przebiegu harnessu w czasie rundy). Zmiana UI (unitInfoCard.ts) wymaga zrzutu przed wdrożeniem.
11. Medżaj zasięg 2 vs rola Dystans — ODRZUCONE jako zmiana (decyzja liczbowa, test units-battle-rules-data-test wymaga zasięgu 2). Dla Medżaja w UI/wiki brak tekstu do poprawy w tej rundzie. Pytanie do właściciela (ABC) — kandydat.

TESTY (surowe wyniki, katalog gra/, po zmianach):
- npm ci --ignore-scripts: OK (ostrzeżenia audytu npm i komunikat proxy o android.clients.google.com — nieistotne dla testów).
- node tools/bundle-wiki-for-game.cjs: „wikiBundle.json: 22 rozdz. + 186 haseł (~1360 KB)”.
- npx tsc --noEmit: 1 błąd, znany: src/ui/eventViewport.ts(38,24) TS2488 (dozwolony wyjątek). Pozostałe 0.
- node tools/unit-descriptions-hybrid-test.cjs: 66 pass / 0 fail.
- node tools/units-battle-rules-data-test.cjs: 76 pass / 0 fail.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 28 fraz PASS, 6 zakazanych nieobecnych PASS, 0 FAIL.
- node tools/wiki-no-dev-keys-guard-test.cjs: GREEN 3 wzorce bez trafień.
- node tools/logic-test.cjs: LOGIC OK (213/213).
- node tools/tech-tree-test.cjs: 20 pass, 0 fail.
- node tools/research-test.cjs: PASSED 33 / FAILED 0 — ALL GREEN.
- node tools/combat-test.cjs: COMBAT TEST 6/6 pass; All sanity checks passed.
- node tools/unit-power-test.cjs: 6 pass, 0 fail; unit-power-sort-test.cjs: 13 pass, 0 fail.
- node tools/zelazo-super-rzym-grecja-real-render-test.cjs: 92 pass, 0 fail.
- node tools/unit-card-stats-engine-canon-test.cjs: PASS (po wycofaniu zmiany w unitAdapter.ts i przepisaniu helpera na es.atakDystansowy).
- node tools/unit-card-ranged-mult-test.cjs: exit 0 (OK Łucznik asyryjski, OK Oszczepnik).
- node tools/unit-context-card-test.cjs: 29 pass, 0 fail.
- node tools/entity-card-contract-test.cjs, unit-detail-card-entitycard-migration-test.cjs, entity-card-historia-section-test.cjs: exit 1 — esbuild „No loader is configured for .webp” (src/ui/sailingTechEvent.ts:1, techDiscoveryNotice.ts:61–62, woodTechCardRoute.ts:2–3; 6 błędów). Błąd bundlera w plikach, których ta runda nie dotyka (importy .webp); NIE ZBADANO, czy występuje na bazie 9a82fa4af — do sprawdzenia przez orkiestratora.
- node tools/ids-leak-audit-test.cjs: WYNIK 1731 ok, 1 FAIL — NIE PRZEANALIZOWANO: ten FAIL nie został zbadany w tej rundzie; sprawdzić, czy istnieje na bazie 9a82fa4af (nie porównywano z bazą).
- NIE ZMIERZONO: unit-replace-*, Chromium/PNG (K5), tooltipy bitwy (K2 pkt 2).

BLOKADY: (a) K2 pkt 2 — tooltip zasięgu w bitwie wymaga pola roli w obiekcie combat (poza tym zakresem); (b) K5 PNG nie wykonane; (c) Medżaj zasięg 1 vs 2 — DECISION dla właściciela; (d) rozbieżność dispatch vs USTALENIA D2 (strzelanie dystansowych w zwarciu) — przyjęto USTALENIA, do potwierdzenia przez orkiestratora.
RUNDY: 2/5 — runda 2 (ten raport). Operator HAIKU.
NASTĘPNY KROK: runda 3 (jeśli orkiestrator zdecyduje): (1) PNG panelu hybrydy (K5) z Chromium; (2) tooltip zasięgu bitwy — dodać pole roli do combat albo zaakceptować „Zasięg” z opisem w poradniku; (3) przegląd ids-leak FAIL względem bazy; (4) Medżaj — pytanie ABC.
UWAGI-DLA-ORKIESTRATORA: znaleziska poza zakresem: brak. Commity wykonano tylko po ścieżkach allowlisty; git add -A nie użyto. Bez push, bez deployu.
DEPLOY/PUSH: NIE WYKONANO
