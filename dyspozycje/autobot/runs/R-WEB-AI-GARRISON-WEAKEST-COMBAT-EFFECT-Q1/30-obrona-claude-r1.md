# R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 — Operator, obrona (odpowiedź na Evaluator, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1
GOAL: zmierzyć skutek w walce reguły „garnizon miasta AI = najsłabsza kwalifikująca się jednostka” (szansa zdobycia miasta: garnizon faktyczny vs hipotetyczny najsilniejszy) przy WARUNKACH MAKSYMALNYMI (Trudny, mur 400%, teren górski jako górna granica), wynik do pytania Q60.
ZMIANY/COMMIT: baza 0711da7ef (kandydat). Zmienione tylko w allowliście: `gra/tools/ai-garrison-combat-effect.cjs` (przepisane warianty), `runs/…/evidence/combat-effect-*` (wyniki z 400 prób), ten raport. Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/. SHA czubka: patrz pole sha w odpowiedzi strukturalnej.

## Odpowiedź na zarzuty Evaluatora

1. **Brak próby kontroli na żywo — PRZYJMUJĘ (NIE ZMIERZONO, z udokumentowaną próbą).** Sprawdzono środowisko: `npm ci --ignore-scripts` w gra/ przeszedł (71 pakietów); Chromium dostępny (`/opt/pw-browsers/chromium`). Przeszukano istniejące harnessy (`?playtest=bitwa-duza`, `oblezenie-duze`, `miasto`, `bitwa-obroncy-mur-kolumny-test.cjs`, `city-state-start-units-live-test.cjs`). Żaden nie ustawia miasta AI z dokładnie dwiema jednostkami garnizonu i jedną jednostką atakującą; bitwa w BattleScene to wielorundowa symulacja z formacją i ruchem, więc pojedyncza bitwa nie daje prawdopodobieństwa 53–98%, które model podaje. Zbudowanie scenariusza wymaga hooka w gra/src/main.ts, co jest poza allowlistą tego tematu. Nie wykonano więc pomiaru live; wiarygodność modelu NIE jest potwierdzona na żywo. Wniosek do orkiestratora: osobna runda z hookiem testowym (wymaga decyzji o allowliście) albo akceptacja wyniku jako analizy offline.

2. **Mnożnik trudności obrońcy AI — PRZYJMUJĘ (wprowadzone).** Na maksimum (Trudny = poziom 3, najwyższy dostępny) `bonusWalka` = 0,05 (`gra/data/ai-params.json`, klucz `trudnosc_poziom3_bonus_walka`), mnożnik = 1,05 (`gra/src/game/ai-difficulty-bonus.ts:26`, wyliczany w narzędziu przez `difficultyCombatMultiplier(loadDifficultyParams(data,3).bonusWalka)`; źródło w grze: `gra/src/main.ts:10358` `difficultyCombatMultForOwner`). Przekazywany jako `defenderDifficultyCombatMult` (`gra/src/game/combat.ts:414`, użycie :955). Atakujący = gracz, mnożnik 1.

3. **Tylko mur 0/200; brak terenu i miasta — PRZYJMUJĘ (wprowadzone, częściowo).** Warianty muru: 0 / 200 / 300 / 400 (0/200/300/400 = `wallDefenseTotalProc`, `gra/src/battle/battleScene.ts:2541`; komentarz z wartościami przy `battleScene.ts:21385`; 400 = maksimum: Cytadela/Baszta). Warianty terenu: 1,00 (bez terenu) i 1,75 (Góry +75%, najwyższy `Bonus Obrona` w `gra/data/terrain-combat.json`, przekazany jako `defenderTerrainDefMultOverride`, `combat.ts:277`) — to GÓRNA GRANICA, bo tabela nie zapisuje terenu miasta. NIE UWZGLĘDNIONO: `civWallDefenseMultiplier` (bonusy cywilizacji na murze, `combat.ts:1031`), bonus miasta-stolicy i pozostałe bonusy cywilizacji — brak danych w tabeli.

4. **Profil atakującego bez filtra kwalifikacji — PRZYJMUJĘ (wprowadzone).** Typ atakującego i typ hipotetycznego obrońcy wybierane są tylko spośród typów przechodzących `isGarrisonEligibleUnit` (`gra/src/game/ai-city-garrison.ts:22`: odrzuca cywilów, zwiadowcę, generała, jednostki na statku, galerę). Przy tym filtrze w units.json kwalifikuje się 74 z 75 typów. Import `isGarrisonEligibleUnit` jest teraz użyty. Pojedyncza jednostka atakująca pozostaje założeniem (K × najsilniejsza jednostka na heksie).

5. **Typ najsilniejszego obrońcy dopasowany po sile — PRZYJMUJĘ jako ograniczenie, NIE ROZWIĄZANE.** Tabela wejściowa (`input-garrison-table-s*.json.gz`, pola `garrison`, `gs`, `onHexMax`, `onHexCount`) nie zapisuje typu najsilniejszej jednostki, a poprzedni pomiar nie zapisywał jej do gry. Odczytanie typu wymaga nowego pomiaru w grze (poza tym tematem). Dlatego wszystkie wnioski dotyczące obrońcy (b) są WARUNKOWE i opisane jako przybliżenie (typ = najbliższy po sile kwalifikujący się typ). Decyzja, czy to wystarcza, należy do FC/orkiestratora. NIE ZMIERZONO: typ rzeczywistego najsilniejszego garnizonu.

6. **Wnioski przeuogólnione — PRZYJMUJĘ (przepisane).** Stary zapis „z najsłabszym zwykle >50%, z najsilniejszym <50%” wynikał wyłącznie z muru 200 i był zbyt ogólny. Nowe wnioski poniżej rozdzielają warunki obrony.

7. **Brakujące numery linii — PRZYJMUJĘ (uzupełnione).** Patrz sekcja „Odwołania do kodu” niżej.

## Metoda (zmieniona względem rundy 1)

- Funkcja walki: `resolveCombat` (`gra/src/game/combat.ts:867`), ta sama co w grze, bundle esbuild z modułów źródłowych (zero przybliżeń w walce).
- Siła typu: `aiUnitCombatStrength` (`gra/src/game/ai.ts:3794`) przy pełnym HP typu.
- Przypadki: wiersze `samples` z `onHexCount >= 2` i garnizonem kwalifikującym się: 567 (ziarno 1337) + 533 (ziarno 4242) = 1100 przypadków miasto-tura, 1024 unikalne pary walk.
- Próby: 400 na parę (atak, obrona, mur, teren, mnożnik), rng deterministyczny (mulberry32 z klucza pary). Test kontrolny 20 prób: jedynie do sprawdzenia działania; wynik = 400 prób.
- Profile K ∈ {1,0; 1,5; 2,0} (siła atakującego / najsilniejsza kwalifikująca się jednostka na heksie). Szansa = udział wygranych atakującego.
- Mur ∈ {0, 200, 300, 400}; teren ∈ {1,00; 1,75}; mnożnik obrońcy AI = 1,05 (Trudny).
- Reprodukcja: `node gra/tools/ai-garrison-combat-effect.cjs --in-1337 <abs>/input-garrison-table-s1337.json.gz --in-4242 <abs>/input-garrison-table-s4242.json.gz --out-dir <abs>/evidence --trials 400` (wynik: `przypadkow=1100 par_walk=1024 proby=400 diffHard=1.05`).
- Pełna tabela (wszystkie kombinacje): `evidence/combat-effect-summary.txt`; JSON: `evidence/combat-effect-summary.json`; surowe przypadki: `evidence/combat-effect-cases.jsonl.gz`.

## Tabela (wybrane warianty; „flip” = odsetek miast-tur, w których szansa a>0,5 i b<=0,5)

Oznaczenia: sr.a / sr.b = średnia szansa z garnizonem najsłabszym / najsilniejszym (przybliżonym); mur 0 = bez muru; teren 1,00 = bez terenu.

| ziarno | tury | K | mur | teren | n | sr.a | sr.b | a>0,5 % | b>0,5 % | flip % |
|---|---|---|---|---|---|---|---|---|---|---|
| 1337 | 21-30 | 1,0 | 0 | 1,00 | 104 | 0,842 | 0,563 | 90,4 | 100,0 | 0,0 |
| 1337 | 21-30 | 1,0 | 400 | 1,00 | 104 | 0,766 | 0,092 | 71,2 | 0,0 | 71,2 |
| 1337 | 21-30 | 1,0 | 0 | 1,75 | 104 | 0,817 | 0,377 | 71,2 | 2,9 | 68,3 |
| 1337 | 21-30 | 2,0 | 400 | 1,00 | 104 | 1,000 | 0,755 | 100,0 | 75,0 | 25,0 |
| 1337 | 31-40 | 1,0 | 0 | 1,00 | 124 | 0,875 | 0,568 | 89,5 | 98,4 | 0,0 |
| 1337 | 31-40 | 1,0 | 400 | 1,00 | 124 | 0,838 | 0,129 | 81,5 | 0,8 | 80,6 |
| 1337 | 31-40 | 1,0 | 0 | 1,75 | 124 | 0,862 | 0,423 | 81,5 | 16,1 | 66,9 |
| 1337 | 31-40 | 2,0 | 400 | 1,00 | 124 | 0,976 | 0,602 | 97,6 | 58,1 | 41,9 |
| 1337 | 41-50 | 1,0 | 0 | 1,00 | 67 | 0,927 | 0,551 | 97,0 | 94,0 | 6,0 |
| 1337 | 41-50 | 1,0 | 400 | 1,00 | 67 | 0,887 | 0,112 | 86,6 | 0,0 | 86,6 |
| 1337 | 41-50 | 1,0 | 0 | 1,75 | 67 | 0,918 | 0,414 | 86,6 | 13,4 | 74,6 |
| 1337 | 41-50 | 2,0 | 400 | 1,00 | 67 | 0,987 | 0,670 | 98,5 | 65,7 | 34,3 |
| 1337 | 51-60 | 1,0 | 0 | 1,00 | 44 | 0,997 | 0,422 | 100,0 | 75,0 | 25,0 |
| 1337 | 51-60 | 1,0 | 400 | 1,00 | 44 | 0,982 | 0,063 | 97,7 | 2,3 | 95,5 |
| 1337 | 51-60 | 1,0 | 0 | 1,75 | 44 | 0,995 | 0,314 | 100,0 | 2,3 | 97,7 |
| 1337 | 51-60 | 2,0 | 400 | 1,00 | 44 | 1,000 | 0,599 | 100,0 | 47,7 | 52,3 |
| 4242 | 21-30 | 1,0 | 0 | 1,00 | 118 | 0,757 | 0,562 | 88,1 | 100,0 | 0,0 |
| 4242 | 21-30 | 1,0 | 400 | 1,00 | 118 | 0,625 | 0,125 | 53,4 | 0,0 | 53,4 |
| 4242 | 21-30 | 1,0 | 0 | 1,75 | 118 | 0,716 | 0,396 | 53,4 | 0,0 | 53,4 |
| 4242 | 21-30 | 2,0 | 400 | 1,00 | 118 | 1,000 | 0,887 | 100,0 | 89,0 | 11,0 |
| 4242 | 31-40 | 1,0 | 0 | 1,00 | 124 | 0,911 | 0,567 | 98,4 | 100,0 | 0,0 |
| 4242 | 31-40 | 1,0 | 400 | 1,00 | 124 | 0,847 | 0,076 | 80,6 | 0,0 | 80,6 |
| 4242 | 31-40 | 1,0 | 0 | 1,75 | 124 | 0,894 | 0,401 | 80,6 | 0,0 | 80,6 |
| 4242 | 31-40 | 2,0 | 400 | 1,00 | 124 | 1,000 | 0,566 | 100,0 | 54,0 | 46,0 |
| 4242 | 41-50 | 1,0 | 0 | 1,00 | 54 | 0,865 | 0,556 | 100,0 | 94,4 | 5,6 |
| 4242 | 41-50 | 1,0 | 400 | 1,00 | 54 | 0,760 | 0,106 | 70,4 | 1,9 | 68,5 |
| 4242 | 41-50 | 1,0 | 0 | 1,75 | 54 | 0,839 | 0,418 | 70,4 | 1,9 | 68,5 |
| 4242 | 41-50 | 2,0 | 400 | 1,00 | 54 | 0,994 | 0,667 | 100,0 | 68,5 | 31,5 |
| 4242 | 51-60 | — | — | — | 0 | NZ | NZ | NZ | NZ | NZ |

Dekada 51-60 dla ziarna 4242 nie występuje (tabela wejściowa kończy się w turze 48): NIE ZMIERZONO. Pełne wiersze K=1,5 i pozostałe mury (200, 300) są w `combat-effect-summary.txt`.

## Wnioski słowami gry (warunkowe; obrońca b to przybliżenie typu)

- **Bez muru i bez terenu** (mur 0, teren 1,00), przy sile atakującego równej najsilniejszemu obrońcy (K 1,0): oba garnizony dają zwykle szansę powyżej 50% (wynik b>0,5 w 75–100% miast-tur). Odsetek miast, w których reguła „najsłabszy” zmienia wynik, wynosi 0–6% we wszystkich dekadach, poza ziarnem 1337 tury 51-60 (25%, n=44). Przy K 1,5 i 2,0 bez muru flip wynosi praktycznie 0%.
- **Mur 400% (maksimum) lub teren górski (1,75, górna granica)** przy K 1,0: najsłabszy garnizon daje atakującemu szansę >50% w 53–98% miast-tur (zależnie od dekady i ziarna), najsilniejszy (przybliżony) daje >50% w 0–2,3% miast-tur. Różnica efektu jest więc duża, ale wyłącznie w warunkach silnej obrony.
- **Mur 400% przy K 2,0** (atakujący dwukrotnie silniejszy od najsilniejszego obrońcy): flip 11–52%, zależnie od dekady i ziarna; w większości przypadków oba garnizony dają >50%.
- **Dekada 51-60 na ziarnie 1337** ma najwyższe flipy, ale n=44 — wniosek słaby statystycznie.
- Zdanie z poprzedniej rundy („z najsłabszym zwykle >50%, z najsilniejszym <50%”) obowiązuje TYLKO dla muru 400 albo terenu górskiego, nie ogólnie.
- Ocena, czy taka przewaga jest pożądana, nie jest częścią tego raportu.

## Model: ograniczenia (NIE UWZGLĘDNIONE lub PRZYBLIŻONE)

1. Próbka, nie pełna populacja: co najwyżej 3 miasta na właściciela i turę, wybór nie losowy; n = 44–124 na dekadę i ziarno.
2. Typ najsilniejszego obrońcy: PRZYBLIŻONY (najbliższy po sile kwalifikujący się typ). NIE ZMIERZONO rzeczywisty typ.
3. Teren: tylko dwa warianty (1,00 i 1,75 = górna granica). Brak danych o terenie konkretnych miast.
4. Bonusy cywilizacji (np. `civWallDefenseMultiplier`), miasta-stolicy, weteranów, morale, dowództwa, dyplomacji, głodu i deficytu złota: NIE UWZGLĘDNIONO.
5. Atakujący: jedna jednostka; „kilka jednostek” NIE policzone.
6. Walka bez zmiany stanu (jednorazowa wymiana); bitwa w grze jest wielorundowa — model i gra nie są porównane na żywo (patrz pkt 1 zarzutów).
7. Mnożnik trudności 1,05 przyjęto dla wszystkich miast AI; dla miast-państw poziom z osobnego suwaka (`_menuCityStateDifficulty`, main.ts:10358) — maksimum tego suwaka również Trudny (1,05), więc wartość jest górną granicą także dla nich. NIE ZMIERZONO osobno.

## Odwołania do kodu (numery linii)

- `resolveCombat`: `gra/src/game/combat.ts:867`; `defenderDifficultyCombatMult` w opts :414, użycie :955; `defenderTerrainDefMultOverride` :277; `structureDefBonusPct` :333, użycie :1029–1031 (`structMult`, `civWallDefenseMultiplier`).
- `aiUnitCombatStrength`: `gra/src/game/ai.ts:3794`; `loadDifficultyParams`: `gra/src/game/ai.ts:684`.
- `difficultyCombatMultiplier`: `gra/src/game/ai-difficulty-bonus.ts:26`; `difficultyCombatMultForOwner`: `gra/src/main.ts:10358`.
- `isGarrisonEligibleUnit`: `gra/src/game/ai-city-garrison.ts:22`; `getCityGarrisonUnitIds`: `gra/src/game/ai-city-garrison.ts:44`.
- Mur (wartości 0/200/300/400): `gra/src/battle/battleScene.ts:2541`, komentarz `:21385`.
- Narzędzie: `gra/tools/ai-garrison-combat-effect.cjs` (zmienione warianty: mur, teren, trudność, filtr kwalifikacji).

## Testy i kontrole

- Narzędzie: test 20 prób (działanie) i wynik 400 prób: `przypadkow=1100 par_walk=1024 proby=400 diffHard=1.05`.
- Liczby w tabeli pochodzą z `combat-effect-summary.txt` wygenerowanego tym poleceniem (nie z pamięci).
- `npm ci --ignore-scripts` w gra/ (tylko do bundla esbuild); `npm run build`/`dev` NIE uruchamiano.
- Zmiany tylko w allowliście; commit przez `git add <ścieżki>`.

## BLOKADY

- Kontrola na żywo: NIE ZMIERZONO (próba udokumentowana w zarzucie 1; wymaga hooka testowego poza allowlistą).
- Typ najsilniejszego garnizonu: NIE ZMIERZONO (przybliżenie).
- Bonusy cywilizacji i miasta: NIE UWZGLĘDNIONO.

## RUNDY

1/5 (obrona w tej samej rundzie, odpowiedź na zarzuty 1–7). Ostatni werdykt Evaluatora: zarzuty 1–7 (FAIL).

## NASTĘPNY KROK

Evaluator (Sonnet) ponownie ocenia: zarzut 1 (NIE ZMIERZONO z udokumentowaną próbą), zarzut 5 (przybliżenie typu) i wnioski warunkowe. Jeśli FC uzna brak live lub typu obrońcy za niewystarczające, osobna runda wymaga decyzji o allowliście (hook testowy w gra/src) — decyzja orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
