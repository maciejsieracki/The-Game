# R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1
GOAL: zmierzyć, czy wybór NAJSŁABSZEJ kwalifikującej się jednostki na garnizon miasta AI realnie osłabia obronę miast AI i daje graczowi przewagę (wynik do decyzji właściciela: zamierzony balans czy nie).
ZMIANY/COMMIT: tylko ten raport (dyspozycje/autobot/runs/R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1/10-operator-claude.md). Zero zmian w gra/src, gra/data, gra/tools. Baza: dc4149b70 (origin/main, FALA 958).
TESTY: NIE URUCHOMIONO pomiaru live (patrz BLOKADY). Nie wykonano npm ci, builda ani przebiegu Chromium. Nie wykonano mutacji (pkt 3 dispatchu).
BLOKADY: (1) Pomiar wymaga dla każdej jednostki garnizonu TYPU i SIŁY (aiUnitCombatStrength z ai.ts) oraz najsilniejszej jednostki obronnej w okolicy. Istniejący hak `window.__aiEconomyMeasure` (gra/src/main.ts ~35115, pole `miastaWojsko`) zwraca tylko id jednostek, liczbę i flagi, bez typu i siły. Żaden inny hak `window.__*` nie eksponuje stanu jednostek. Bez odczytu typu nie da się policzyć tabeli wymaganej kryterium binarnym. (2) Dodanie read-only haka w gra/src/main.ts jest poza allowlistą tego tematu (ZAKAZ gra/src). Potrzebna decyzja orkiestratora: zezwolić na hak odczytu typu/siły w `miastaWojsko` (zmiana czysto pomiarowa, za ?civTest=1) albo wskazać inną drogę (np. odczyt zapisu slotu). (3) Mutacja (garnizon = najsilniejsza kwalifikująca się) wymaga zmiany w kopii ai-city-garrison.ts; bez haka nie jest możliwa w tym zakresie. Bez tego liczba utraconych miast AI w 60 turach = NIE ZMIERZONO.
RUNDY: 1/5 (runda zakończona BLOCK z powodu braku dostępu do danych w allowlistcie; nie ma kodu do poprawy w tej rundzie).
NASTĘPNY KROK: orkiestrator decyduje: (a) runda 2 z zezwoleniem na read-only hak typu/siły garnizonu w gra/src/main.ts (za ?civTest=1, tylko odczyt) i wtedy pełny pomiar wg dispatchu; albo (b) temat zamknięty jako NIE ZMIERZONO z tym uzasadnieniem.

## Krok 1 — opis reguły garnizonu (z kodu, bez pomiaru)

Źródła: `gra/src/game/ai-city-garrison.ts`, wywołania w `gra/src/game/ai.ts` (ok. 3985, 5032) oraz `gra/src/main.ts` (import ok. 1438).

- Kwalifikujące się na garnizon (`isGarrisonEligibleUnit`): jednostki bojowe lądowe na heksie własnego miasta. Odrzucane: cywile, zwiadowcy (Zwiadowca / kategoria zwiadowca), wódz (isGeneral), zaokrętowane (embarked), morskie (seaRaider), galera.
- Wybór garnizonu (`getCityGarrisonUnitIds` i `garrisonPoolUnitIds`): dla miasta bierze najsłabszą kwalifikującą się jednostkę według `aiUnitCombatStrength` (ai.ts:3794, siła z ataku/obrony/pancerza/HP); remis: leksykograficznie najmniejsze id. Wynik deterministyczny, bez stanu.
- Skutek w armii: garnizony są wykluczane z puli armii, zbiórki, scalania i marszu "armia szuka armii" (ai.ts ok. 3985 i 5032). Miasto zachowuje najsłabszą jednostkę; silniejsze idą do armii.
- Rekrutacja garnizonu (`rankGarrisonUnitIds` / `pickGarrisonUnitId`): spośród jednostek dostępnych (tech/epoka/zasoby) i opłacalnych wybiera NAJTAŃSZĄ (koszt rosnąco), remis: wręcz przed dystansem, potem niższe utrzymanie, potem nazwa. Stąd świeży tani typ (np. Oszczepnik) może być zakupiony jako garnizon zamiast droższego Wojownika. To tłumaczy obserwację z AICAMP6 (jednostka bez rozkazu = garnizon miasta).
- Priorytet zakupu (`isGarrisonPriorityPurchase`): tylko garnizon pustego miasta; rezerwa złota na max 3 puste miasta (parametr `garnizon_rezerwa_max_miast`).
- Wniosek z kodu: mechanizm "najsłabsza zostaje" jest celowy (zasada: garnizon nie dołącza do armii). Czy osłabia obronę miast w praktyce, zależy od pomiaru, którego nie wykonano.

## Krok 2 — co już istnieje w narzędziach (do wykorzystania w rundzie 2)

- `gra/tools/ai-economy-measure-run.cjs` (runner live, bundle vite poza repo, ?civTest=1, zamykanie modali, zapis JSONL).
- `gra/tools/ai-city-garrison-measure-analyze.cjs` (analiza miast bez wojska; bez siły i typu).
- Hak `__aiEconomyMeasure.setUnitCostPace('wysoki')` istnieje (maksimum kosztów jednostek = „wysoki”, testowane jako ×4 wg dispatchu). Poziom trudności „Trudny” wymaga potwierdzenia, czy jest najwyższym dostępnym.

## Werdykt

ISTOTNY / NIEISTOTNY: NIE ZMIERZONO. Powód: brak danych typu/siły garnizonu i najsilniejszej jednostki w hakach dostępnych w allowliście. Nie zgaduję wyniku.
