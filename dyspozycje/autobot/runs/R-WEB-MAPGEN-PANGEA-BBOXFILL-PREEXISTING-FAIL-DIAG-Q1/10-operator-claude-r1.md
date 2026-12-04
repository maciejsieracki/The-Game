# R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza generatora; zero zmian gry)
TEMAT: R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1
GOAL: ustalić, czy czerwona asercja `pangea bboxFill < 0,87` (map-gen-regression-sections.cjs) to (A) regresja generatora, czy (B) nieaktualny próg; podać commit graniczny (bisect) i tabelę bboxFill przed/po na ≥10 ziarnach.
ZMIANY/COMMIT: tylko nowe narzędzie pomiarowe `gra/tools/pangea-bboxfill-diag.cjs` + ten raport i `evidence/`. Zero zmian w `gra/src`, `gra/data`, progach testów, generatorze. Commit: patrz sekcja DEPLOY/PUSH (SHA w polu `sha` odpowiedzi).
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

**Dane wskazują (B) — próg 0,87 został ustawiony na stan mapy sprzed commita granicznego i jest dziś przekroczony przez zamierzony efekt generatora (dosyp lądu do celu), a nie przez błąd.** Element (A) jest realny tylko w sensie wizualnym: Pangea po commicie jest bardziej zwarta (mniej zatok, równiejsze wybrzeże). Czy 0,87 ma dalej strzec kształtu (A) czy jest nieaktualnym progiem (B) — to decyzja o kształcie gry, należy do właściciela, a nie do diagnozy; rozstrzygnięcie A/B nie jest tu wnioskiem technicznym. Nie zmieniono progu ani generatora.

## Commit graniczny (bisect)

Zakres: `6f96f0825` (commit, który wprowadził próg `bboxFill < 0.87`, FALA 199-200) .. `dc4149b70`. Bisect po pierwszym rodzicu, tylko commity dotykające `gra/src/map`, `gra/src/units/setup.ts`, `gra/src/types/hex.ts` (107 kandydatów). Próbkowanie 4-punktowe, 5 ziaren standard/pangea/medium.

- **Ostatni zielony:** `70b559bf6` (bboxFill 0,808–0,832, 0/5 ≥ 0,87)
- **Siedem commitów pośrednich** między nimi (first-parent: `c0f550fe7`, `1842debf7`, `f8d7b55ea`, `7473492d5`, `0b1e5fca7`, `8cbeeaeb7`, `57cc8aded`; pozycja 509017412 to merge) zmierzono ponownie na ziarnach 42/3/7 (`evidence/r2-pomiar-kandydat-baza-bisect.txt`): każdy daje identycznie jak 70b559bf6 (42: 0,8321; 3: 0,8029; 7: 0,8084; ladHexy 11233/10839/11176). Ostatni zielony w pierwszym rodzicu przed czerwienią to więc `57cc8aded`. Zakres tego pomiaru to trzy ziarna, nie 10 — pozostałe ziarna nie były mierzone dla commitów pośrednich.
- **Pierwszy czerwony:** `509017412a576f8de6039cbe20ac68b48b9fe8fd` = merge `9ae6a5554` **R-WEB-PANGEA-LAND-FRACTION-Q1** (bboxFill 0,866–0,883, 4/5 ≥ 0,87); to ten merge zmienia wynik, a nie żaden z siedmiu commitów pośrednich.
- Zmiana: `gra/src/map/gen-helpers.ts` +52 linie — nowa funkcja `topUpPangeaLandFraction` (dosypuje ląd do celu `landFraction` na suchych heksach z ≥3 sąsiadami-lądem, warstwami, poza marginesem mapy i buforem szerokościowym) oraz `gra/src/map/generator.ts` +3 linie — wywołanie po `ensurePangeaSingleContinent`, przed `applyCoastRing`. Powód zmiany (z komentarza w kodzie): progi maski w rebalance tną ~4 pp przed celem; commit ma tę lukę domknąć.
- Mechanizm: więcej lądu w tej samej ramce bbox → wyższe wypełnienie. Udział lądu rośnie 0,556 → 0,593 (średnia z 10 ziaren).

Wszystkie commity z tabeli poniżej (medium) — bboxFill na 5 ziarnach (42,123,777,7,2026):

| commit (idx w bisect) | opis | bboxFill | ≥0,87 |
|---|---|---|---|
| 6f96f0825 (wprowadza próg) | FALA 199-200 | 0,856 0,849 0,853 0,833 0,851 | 0/5 |
| a31c41647 (21), 1e34a6679 (42) | — | jak wyżej | 0/5 |
| 4b23567b7 (63) | — | 0,832 0,827 0,820 0,808 0,823 | 0/5 |
| b0c3205ba (67), 97dbcb416 (68), 70b559bf6 (69) | — | 0,832 0,827 0,820 0,808 0,823 | 0/5 |
| **509017412 (70)** | **merge LAND-FRACTION-Q1** | 0,883 0,881 0,876 0,866 0,874 | **4/5** |
| f93e04650 (71), 08b87d0b7 (72), 4efdb7ecf (77), b9cfa09dc (81), a445fdc35 (85) | — | jak 70 | 4/5 |
| dc4149b70 (baza), 227ffc9e1 (kandydat) | — | 0,883 0,881 0,876 0,866 0,874 | 4/5 |

Uwaga o zakresie: bisect obejmuje tylko commity dotykające plików mapy/jednostek/typów (inne moduły nie były badane). Skok 0,849 → 0,822 między pozycjami 42 a 63 pochodzi z przesunięcia metryki (`coastRatio` 22,8 → 5,3, zmiana traktowania PlytkieMorze w `6be6be373`) — ten krok nie był izolowany osobnym bisectem.

Kandydat `227ffc9e1` i baza `dc4149b70` dają identyczne liczby na wszystkich 10 ziarnach (bboxFill, coastRatio, ladHexy). Zmierzono ponownie na `ad5803c5c` = `227ffc9e1` + wyłącznie narzędzie `gra/tools/pangea-bboxfill-diag.cjs` i ten raport (`git diff 227ffc9e1 ad5803c5c -- gra` = tylko to narzędzie); surowe wyjście: `evidence/r2-pomiar-kandydat-baza-bisect.txt`. Kandydat niczego nie zmienia w tej asercji.

Uwaga do ziarna 3: na `509017412` daje 0,8588 (11594 heksów lądu), a na `dc4149b70` i kandydacie 0,8550 (12096 heksów). Pozostałe 9 ziaren jest identycznych między 509017412 a dc4149b70. Commitu między 509017412 a dc4149b70, który zmienił ziarno 3, nie wyizolowano (poza zakresem tej diagnozy). Nie zmienia to werdyktu: 8/10 ziaren ≥ 0,87 w obu punktach.

## Rozkład bboxFill przed/po (10 ziaren, medium, standardowy, pangea)

Ziarna: 42,123,777,7,2026,1,2,3,4,5.

| ziarno | przed (70b559bf6) | po (509017412, pierwszy czerwony) | po (kandydat 227ffc9e1 = baza dc4149b70) | coastRatio kandydat |
|---|---|---|---|---|
| 42 | 0,8321 | 0,8833 | 0,8833 | 4,13 |
| 123 | 0,8269 | 0,8814 | 0,8814 | 4,22 |
| 777 | 0,8196 | 0,8757 | 0,8757 | 4,12 |
| 7 | 0,8084 | 0,8657 | 0,8657 | 4,49 |
| 2026 | 0,8225 | 0,8742 | 0,8742 | 4,15 |
| 1 | 0,8242 | 0,8745 | 0,8745 | 4,39 |
| 2 | 0,8192 | 0,8715 | 0,8715 | 4,73 |
| 3 | 0,8029 | 0,8588 | **0,8550** (12096 heksów; na 509017412: 11594) | 4,38 |
| 4 | 0,8171 | 0,8731 | 0,8731 | 4,32 |
| 5 | 0,8188 | 0,8715 | 0,8715 | 4,17 |
| **średnia** | **0,8192** | **0,8730** | **0,8726** | 4,12–4,73 |
| ≥0,87 | 0/10 | 8/10 | 8/10 | — |
| udział lądu (średnia, ladHexy/20160) | 0,556 | 0,593 (509017412) | 0,596 (ladHexy śr. 12005) | — |
| masy / dominanta | 1 / 1,000 wszędzie | 1 / 1,000 wszędzie | 1 / 1,000 wszędzie | — |

Kolumna „przed” (70b559bf6) pochodzi z pomiaru 10 ziaren wykonanego przy pierwszej rundzie; kolumna „kandydat” z drugiego pomiaru na `ad5803c5c` (`evidence/r2-pomiar-kandydat-baza-bisect.txt`). Liczby „po” dla 9 ziaren są identyczne w obu kolumnach z pierwszej rundy.

Pozostałe metryki pangei (medium): `coastRatio` przed 5,3–5,9 (zmierzone na ziarnach 42/3/7: 5,30 / 5,51 / 5,89); po (kandydat, 10 ziaren) 4,12–4,73 — oba mieszczą się w warunku `> 3,72`. Liczba mas = 1 we wszystkich próbkach, więc twarda część asercji (jedna masa, dominanta ≥ 0,97) nie pada.

Rivers high (zasada maksymalnego poziomu rzek): dla 5 ziaren wartości identyczne jak w medium (przed 0,8219 średnio; po 0,8761; kandydat 0,8761). Rzeki nie wpływają na maskę lądu. Poziomy innych suwaków: nie mierzono (poza zakresem; maska nie zależy od rzek).

## Dlaczego (A) nie jest dominujące

- Próg 0,87 został ustawiony w 6f96f0825, gdy wszystkie zmierzone ziarna dawały 0,833–0,856 — czyli próg miał margines ~0,015 nad realnym stanem tamtego generatora.
- Commit graniczny zwiększa ląd o ~3,7 pp (cel, który sam deklaruje), a wypełnienie bbox rośnie wprost z udziałem lądu. Nie zmienia liczby mas ani dominanty.
- Nie znaleziono błędu (brak nowych wysp, brak zatok, brak pustek w bbox). Zmiana jest zgodna z intencją.

## Czy Pangea wygląda jak blok? (A — ocena wizualna)

ASCII (co 2. heks, osie osiowe — przybliżenie kształtu, nie dokładna mapa): `evidence/ascii-{before,after}-seed{42,7,123}.txt`. Po commicie:
- zachodnie i wschodnie wybrzeże zostaje wypełnione (mniej poszarpanych zatok i wcięć),
- trzon jest bardziej prostokątny/owalny; zatoka południowa mniejsza,
- nadal jedna masa, bez wysp ani odłamów.

To jest wyraźniejsza „zwartość", nie blokowy artefakt. Czy 0,87 ma dalej strzec kształtu — to decyzja właściciela (kształt pangei to wartość gry).

## Minimalna propozycja (NIE wdrażana; osobny temat po decyzji)

- Opcja 1 (B, najprostsza): przekalibrować próg `bboxFill` pod nowy poziom lądu, np. próg 0,90 (zmierzone po, 10 ziaren: 0,855–0,883; przed, 10 ziaren: 0,803–0,832). Ryzyko: słabsza ochrona przed kształtem zwartym-blokowym; brak wpływu na determinizm/czas (tylko progi testu).
- Opcja 2: powiązać strażnika z udziałem lądu (bbox/landFraction) zamiast stałej — bardziej odporne na kolejne zmiany celu lądu, ale to zmiana definicji asercji.
- Decyzja progu i definicji kształtu to sprawa właściciela (wpływ na grę), nie Operatora.

## Narzędzie i dowody

- `gra/tools/pangea-bboxfill-diag.cjs` — metryki identyczne z sekcją `pangea` (ten sam wzór bboxFill/coastRatio/masy). Test na kandydacie (ziarno 7): bboxFill 0,8657, coastRatio 4,4882 — zgodne z surowym wyjściem sekcji. Narzędzie wymaga `esbuild` dostępnego dla node (w worktree brak `node_modules`; użyto `NODE_PATH` na zewnętrznym esbuild); czas ok. 40 s na ziarno.
- Surowe dane: `evidence/bisect-raw-rounds.txt` (3 rundy bisectu, JSON per commit), `evidence/ten-before.json`, `evidence/ten-after.json` (ten ostatni = pomiar na 509017412, NIE na kandydacie), `evidence/r2-pomiar-kandydat-baza-bisect.txt` (druga runda: kandydat ad5803c5c i baza dc4149b70 na 10 ziarnach; siedem commitów pośrednich na ziarnach 42/3/7).

## Historia progów (sprawdzona w git)

- Próg `bboxFill < 0.87` i `coastRatio > 3.8` wprowadzono w `6f96f0825` (linia 211 `map-gen-regression-test.cjs`).
- Próg `coastRatio` obniżono do `> 3.72` w `6be6be373` (P-MAPGEN-PANGEA-OBRYS-P4-WYBRZEZE-Q1), z komentarzem w kodzie: metryka „skoczyła z 3.7778–3.8272 do 5,29–5,89”, więc próg 3.72 leży poniżej nowego stanu. Zmiana była świadoma i udokumentowana w kodzie; to nie jest zmiana po cichu.
- Próg `bboxFill 0.87` nie był zmieniany od `6f96f0825`.
- Nie zmieniono: `gra/src`, `gra/data`, `gra/tools/map-gen-regression-test.cjs`, `gra/tools/map-gen-regression-sections.cjs` (kopia tylko w scratchpad, usunięta z worktree), `WERSJE.md`.

## BLOKADY
- Brak zgody na zmianę progu/kształtu — świadomie nie wykonano (poza zakresem Operatora).
- Bisect po pierwszym rodzicu: siedem commitów pośrednich zmierzono tylko na trzech ziarnach (42/3/7), nie na dziesięciu.
- Commit odpowiedzialny za zmianę ziarna 3 między 509017412 a dc4149b70 (0,8588 → 0,8550) nie wyizolowany: NIE ZMIERZONO.
- Wpływ kształtu na grę (czy Pangea „wygląda jak blok”) to ocena wizualna na 3 ziarnach ASCII, bez osobnej metryki kształtu: NIE ZMIERZONO ilościowo.

## RUNDY
1/5. Ostatni werdykt: PASS-WITH-NOTES (brak decyzji wymaganej od Operatora).

## NASTĘPNY KROK
Evaluator (SONNET) weryfikuje: tabelę bisectu (commity 70b559bf6 → 509017412), rozkład 10 ziaren, zgodność narzędzia z sekcją pangea. Po FC: decyzja właściciela o progu/definicji kształtu (ABC, turniej C-018) — przed tym brak zmian w teście.
