STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; gra/ bez zmian w ocenianym commicie)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: niezależna ocena kandydata 12e5e5eb4 (r5: P2 etykiety + P3 zapis/wczytanie). Evaluator nie wydaje werdyktu końcowego.
ZMIANY/COMMIT: oceniany 12e5e5eb4 = potomek 26724737a (kod kandydata niebitewnego); `git show --stat 12e5e5eb4`: 10 plików, WYŁĄCZNIE dyspozycje/autobot/runs/<ID>/ (raport 10-operator, pomiary/p2-*, p3-*, 2 PNG); zero zmian gra/, zero zmian testów. `git diff --name-only d0afa9def..12e5e5eb4` pokazuje też gra/ — to różnica gałęzi (kandydat nie zawiera ALLYCAP z FALI 989 i commitów r4 dispatchów), nie praca tego commita; `git diff 12af28608..12e5e5eb4 -- gra` = 17 plików (kod 5 tematów niebitewnych, bez osłabionych testów: tylko 6 nowych testów).
TESTY (własne, gra/ @ 12e5e5eb4, npm ci --ignore-scripts):
- tsc --noEmit: 1 błąd (src/ui/eventViewport.ts(38,24) TS2488) — IDENTYCZNY na bazie 12af28608 (sprawdzone), plik niezmieniony; tsc 5.9.3; referencja „0 błędów" nieaktualna, nie regresja kandydata.
- logic-test 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- testy tematu: trade-iron-ore-separate-key 18/0; salt-horse-iron-quantity-display 17/0; resource-zero-mark 19/0; terrain-names-display-guard 14/0; improvement-card-terrain-label 53/0; wiki-no-dev-keys-guard GREEN.
- Własna mutacja: (M1) 'Ruda żelaza'→'ruda' w LABEL_TO_ASCII_KEY: trade-iron-ore 16/2 (czerwone); (M2) usunięcie KEY_FALLBACK_LABEL: 17/1 (czerwone); (M3) priceableGoodOptionLabel zwraca g.label: salt-horse-iron 14/3 (czerwone). Wszystkie przywrócone (git checkout), working tree czysty.
- NIE WYKONANO: ai-buduje-budynki, map-field-battle, entity-card-contract, map-gen-regression, barbarzyncy, ai-zdobycie (wiersze referencyjne wymagające build/Chromium/minut) — commit nie zmienia gra/, więc nie są rozstrzygające dla tego commita.
- Nie powtarzano pomiarów Chromium P2/P3 (brak bundli; pliki wynikowe i skrypty przeczytane i zweryfikowane z kodem).
ZARZUTY (każdy osobno):
1. P2 nie rozróżnia bazy od kandydata tam, gdzie kod się zmienił. W harnessie (pomiary/p2-labels-render.cjs) etykieta listy ofert bazy jest lambdą PRZEPISANĄ ręcznie (nie kodem main.ts), a kandydata — realnym importem priceableGoodOptionLabel; baza i tak daje „Sól ×0/Żelazo ×0" (formatTradeGoodDisplayLabel w bazie już pokazuje ×0 gdy ilosc!=null), więc pomiar „×0" nie dowodzi zmiany SALTFIX; „Polarny" mierzony tylko przez TEREN_LABEL_PL (równy w bazie), a zmiana kandydata była w lokalnej mapie terrainNames w main.ts (panel ruchu, 'polarny':'Śnieg') — niemierzona. Operator to częściowo przyznaje (UWAGA 1). Realnie różnicę pokazują tylko „Ruda żelaza/Ruda cyny" (etykieta+klucz).
2. P2 nie jest renderem panelu gry: zrzuty to syntetyczna strona z <select>/<ul>; lista ofert w oknie negocjacji, karta umowy/koszyk, „(hex.zloze=sol)", „Płytkie morze" jako tooltip — NIE ZMIERZONO live (jawnie zapisane przez Operatora, z powodem: brak haka magazynu w gra/; decyzja B1). Wymaganie dispatchu (render live) niespełnione, luka uczciwie opisana.
3. P3 nie dotyka zmienionego kodu: hak wstrzykuje tylko drewno/kamień; oferta z ruda_zelaza i zapis legacy z kluczem 'ruda' NIE ZMIERZONO (wniosek z kodu). Wynik zmierzony (base=cand, loadError null, 0 pageerror) jest poprawny, ale nie jest dowodem dla zmiany RUDASPLIT. Uwaga poboczna: po wczytaniu ilości 2→50 w obu wariantach (normalizacja epoki handlu, przedistniejąca).
4. ZASADA TESTOWANIA (maksymalne ustawienia): raport r5 nie podaje poziomów ustawień P2/P3 (domyślne ?playtest=mapa); P1 wg dispatchu r5 wykonany na 'latwa'/Standardowy (ograniczenie odnotowane przez orkiestratora). Liczniki handlu per surowiec NIE ZMIERZONO (decyzja B1).
5. Drobne: p2-live-probe.cjs zapisuje zrzuty p2-live-*.png, w commicie ich brak (zgodnie z limitem ≤2 PNG) — brak zarzutu do treści; skrypty przyjmują ścieżki przez argumenty (OK).
Niewykryto: osłabionych testów, zmian logiki gry poza zakresem, naruszeń allowlisty (commit dotyka tylko runs/<ID>/), niezgodności liczb raportu Operatora z plikami JSON (tabela P2 zgodna z p2-wyniki.json).
BLOKADY: brak (luki pomiarowe wyżej to NIE ZMIERZONO, nie błąd gry).
RUNDY: ocena r5/5.
NASTĘPNY KROK: Final Control (zarzuty 1–3 są ograniczeniami zakresu pomiaru; kod kandydata zielony na własnych bramkach).
DEPLOY/PUSH: NIE WYKONANO
