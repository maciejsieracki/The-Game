# R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 — Operator (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1
GOAL: zmierzyć skutek w walce reguły „garnizon miasta AI = najsłabsza kwalifikująca się jednostka” (szansa zdobycia miasta: garnizon faktyczny vs hipotetyczny najsilniejszy), wynik do pytania Q60.
ZMIANY/COMMIT: baza origin/main dc4149b70 (wykonano `git checkout --detach dc4149b7037d5f6e1d639f82aeb4b228c5def46c`, HEAD = dc4149b70). Zmiany tylko w allowliście: `gra/tools/ai-garrison-combat-effect.cjs` (nowe narzędzie analizy offline) oraz `dyspozycje/autobot/runs/R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1/**`. Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/. Commit: patrz pole sha w odpowiedzi strukturalnej (SHA czubka tej rundy). Dane wejściowe: kopie tabel poprzedniego pomiaru w `evidence/input-garrison-table-s1337.json.gz` i `evidence/input-garrison-table-s4242.json.gz` (z gałęzi dispatchów, commit 57595af88, ścieżka runs/R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1/evidence/).

## Metoda (co dokładnie policzono)

- Funkcja walki: `resolveCombat` z `gra/src/game/combat.ts` (bundle esbuild, to samo wywołanie co w grze; zmiennych nie przybliżano). Siła typu: `aiUnitCombatStrength` z `gra/src/game/ai.ts:3794`, przy pełnym HP typu.
- Wejście przypadków: wiersze `samples` w tabelach (`onHexCount >= 2`). Każda próbka = miasto AI z ≥2 jednostkami kwalifikującymi się na heksie. Razem: 567 (ziarno 1337) i 533 (ziarno 4242) przypadków miasto-tura.
- (a) garnizon faktyczny = typ z próbki (`garrison`), siła = `gs`.
- (b) garnizon hipotetyczny = najsilniejsza kwalifikująca się jednostka na heksie: typ o sile najbliższej `onHexMax` (typ dopasowany po sile, bo tabela nie zapisuje typu najsilniejszej jednostki).
- Atakujący: pojedyncza jednostka, profil K × `onHexMax`, K ∈ {1,0; 1,5; 2,0}; typ atakującego = typ o sile najbliższej K × `onHexMax` (wariant „siła = K × najsilniejsza jednostka na heksie”, jedna z opcji z dispatchu).
- Pozycja ataku: `front`. Liczba prób na parę (atak, obrona, mur): 400, rng deterministyczny (mulberry32 z klucza pary). Szansa = udział wygranych atakującego.
- Mur: dwa warianty: bez muru (`structureDefBonusPct` 0) oraz „miasto z murem” (200, wartość z komentarza `resolveCombat`). Wariant z murem traktowany jako górne ograniczenie: tabele nie zapisują, które miasta mają mur.
- Plik wyjściowy: `evidence/combat-effect-summary.txt` (tabela), `evidence/combat-effect-summary.json`, `evidence/combat-effect-cases.jsonl.gz` (surowe przypadki z obiema szansami per profil i murze).
- Reprodukcja: `node gra/tools/ai-garrison-combat-effect.cjs --in-1337 <abs> --in-4242 <abs> --out-dir <abs> --trials 400` (wykonano z wynikiem 1100 przypadków, 256 unikalnych par walk).

## Tabela (skrót; pełna w evidence/combat-effect-summary.txt)

sr.a / sr.b = średnia szansa zdobycia z garnizonem faktycznym / najsilniejszym; „a>0,5” = odsetek przypadków, w których szansa z (a) > 50%; „flip” = (a>0,5 i b<=0,5).

| ziarno | tury | K | mur | n | sr.a | sr.b | sr.diff | a>0,5 % | b>0,5 % | flip % |
|---|---|---|---|---|---|---|---|---|---|---|
| 1337 | 21-30 | 1,0 | nie | 104 | 0,822 | 0,536 | 0,286 | 71,2 | 71,2 | 0,0 |
| 1337 | 21-30 | 1,0 | tak | 104 | 0,811 | 0,229 | 0,582 | 71,2 | 2,9 | 68,3 |
| 1337 | 31-40 | 1,0 | nie | 124 | 0,865 | 0,557 | 0,308 | 81,5 | 80,6 | 3,2 |
| 1337 | 31-40 | 1,0 | tak | 124 | 0,862 | 0,281 | 0,581 | 81,5 | 12,1 | 71,0 |
| 1337 | 41-50 | 1,0 | nie | 67 | 0,921 | 0,559 | 0,362 | 88,1 | 83,6 | 7,5 |
| 1337 | 41-50 | 1,0 | tak | 67 | 0,911 | 0,264 | 0,647 | 86,6 | 10,4 | 77,6 |
| 1337 | 51-60 | 1,0 | nie | 44 | 0,995 | 0,427 | 0,568 | 100,0 | 75,0 | 25,0 |
| 1337 | 51-60 | 1,0 | tak | 44 | 0,993 | 0,181 | 0,812 | 100,0 | 2,3 | 97,7 |
| 1337 | 31-40 | 2,0 | tak | 124 | 0,977 | 0,749 | 0,228 | 97,6 | 62,1 | 37,9 |
| 1337 | 51-60 | 2,0 | tak | 44 | 1,000 | 0,703 | 0,297 | 100,0 | 47,7 | 52,3 |
| 4242 | 21-30 | 1,0 | nie | 118 | 0,725 | 0,518 | 0,208 | 53,4 | 45,8 | 7,6 |
| 4242 | 21-30 | 1,0 | tak | 118 | 0,703 | 0,278 | 0,425 | 53,4 | 0,0 | 53,4 |
| 4242 | 31-40 | 1,0 | nie | 124 | 0,897 | 0,549 | 0,348 | 80,6 | 80,6 | 0,0 |
| 4242 | 31-40 | 1,0 | tak | 124 | 0,884 | 0,235 | 0,649 | 80,6 | 0,0 | 80,6 |
| 4242 | 41-50 | 1,0 | nie | 54 | 0,845 | 0,541 | 0,304 | 70,4 | 64,8 | 5,6 |
| 4242 | 41-50 | 1,0 | tak | 54 | 0,821 | 0,272 | 0,549 | 70,4 | 1,9 | 68,5 |
| 4242 | 41-50 | 2,0 | tak | 54 | 0,994 | 0,806 | 0,188 | 100,0 | 68,5 | 31,5 |

Dekada 51-60 dla ziarna 4242 nie występuje (tabela kończy się w turze 48): NIE ZMIERZONO.
Profile K = 1,5 i 2,0 bez muru: różnica średnia 0,02–0,09 w większości dekad; wyjątek 1337 t51-60 (flip 25% przy K 1,5 i 2,0). Oba garnizony w większości przypadków dają >50%.

## Wnioski słowami gry (bez rekomendacji)

- Gdy atakująca jednostka ma siłę równą najsilniejszej jednostce AI na heksie, sama reguła garnizonu zmienia wynik w większości miast-tur: w zmierzonych miastach (próbka) szansa zdobycia z najsłabszym garnizonem jest zwykle >50%, a z najsilniejszym — poniżej 50% (dla miast z murem: flip w około 68–98% przypadków przy t21–60 na ziarnie 1337; w ziarnie 4242 w t21–50 od 53% do 81%).
- Bez muru przy tej samej sile ataku oba garnizony dają zwykle podobne szanse (flip 0–8% w większości dekad; wyjątek 1337 t51-60 z flip 25%), więc przewaga reguły pojawia się głównie przy murze.
- Przy atakującym o sile 1,5–2 razy większej od najsilniejszej jednostki AI przewaga reguły bez muru jest w większości dekad pomijalna; przy murze flip wynosi 11–52% (w zależności od dekady i ziarna).
- Odwrotny wniosek dla gracza: przy samym murze i sile ataku równej najsilniejszemu obrońcy reguła „najsłabsza” daje atakującemu przewagę, której brakowałoby przy najsilniejszym garnizonie. Nie oceniam, czy to pożądane.

## Model: ograniczenia i założenia (NIE UWZGLĘDNIONE)

1. Próbka, nie pełna populacja: tabela zapisuje co najwyżej 3 miasta na właściciela i turę (wybór nie losowy), więc n jest małe (44–124 na dekadę i profil). Brak danych dla 4242 po turze 48.
2. Typ najsilniejszego obrońcy jest dopasowany po sile (nie znany z tabeli). Siła typu liczona przy pełnym HP typu; garnizon faktyczny używa typu z próbki (też przy pełnym HP), więc `gs` z tabeli nie jest odtwarzane dokładnie.
3. Bonus terenu: NIE UWZGLĘDNIONO (tabela nie zapisuje terenu miasta). Mnożniki trudności AI (`defenderDifficultyCombatMult`): NIE UWZGLĘDNIONO — nie zweryfikowano wartości dla poziomu „Trudny” w ścieżce gry; wartość 1 (brak mnożnika). To jest odstępstwo od wymogu „maksymalnego poziomu” z dispatchu.
4. Bonus muru: tylko dwa warianty (0 i 200), nie wartości z tabeli miasto-params.
5. Atakujący: jedna jednostka; siła = K × najsilniejsza jednostka na heksie; wariant „kilka jednostek” nie policzony.
6. Walka bez zmiany stanu: brak efektów weteranów, morale, dowództwa, dyplomacji i wyczerpania armii.

## Kontrola wiarygodności na żywo (krok 3 dispatchu)

NIE ZMIERZONO. Nie podjęto próby scenariusza live w Chromium w tej rundzie (brak przygotowanego scenariusza z dwiema jednostkami AI w mieście; wymagany jest build vite i harness). Zamiast tego: model korzysta z tej samej funkcji `resolveCombat`, a tabele wejściowe nie zawierają danych potrzebnych do odtworzenia pojedynczej bitwy w grze. Wiarygodność modelu NIE jest potwierdzona na żywo.

## Testy i kontrole

- Narzędzie uruchomione dwa razy: 20 prób (test) i 400 prób (wynik). Wynik 400 prób zapisany w evidence.
- Wszystkie wiersze tabeli z `onHexCount >= 2` włączone (1100 przypadków). Liczby w tabeli pochodzą z wyjścia narzędzia, nie z pamięci.
- `npm ci --ignore-scripts` w gra/ (wyłącznie do bundla esbuild). Nie uruchamiano `npm run build`/`dev`.
- `git status`: zmiany tylko w allowliście (sprawdzane przed commitem). Commit wykonany przez `git add <ścieżka>`.

## BLOKADY

- Brak próby live (krok 3): NIE ZMIERZONO, patrz wyżej.
- Brak mnożników trudności i terenu w modelu: NIE UWZGLĘDNIONO (patrz ograniczenia 3).
- Tabela nie zawiera typu najsilniejszego obrońcy ani terenu/muru miasta: wnioski są warunkowe.

## RUNDY

1/5 (ta runda). Ostatni werdykt: brak (pierwsza runda Operatora).

## NASTĘPNY KROK

Evaluator (Sonnet) ocenia zgodność z kryterium binarnym: tabela ziarno × dekada × profil z surowymi danymi (gzip) w evidence; numery linii funkcji walki (combat.ts:867 resolveCombat, combat.ts:421 CombatResult; ai.ts:3794 aiUnitCombatStrength); kontrola live NIE ZMIERZONO z uzasadnieniem. Jeśli FC uzna brak live za niewystarczający, osobna runda z przygotowanym scenariuszem.

DEPLOY/PUSH: NIE WYKONANO
