# R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gra/src, gra/data, progow, generatora)
TEMAT: R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1
GOAL: niezalezny werdykt dla kandydata 40384aaff2111cb1a2f1a84a2feb02d085a4e0d5 (baza 227ffc9e1c8de8cec8ff3a8dd4273893a4ba0689): rozstrzygniecie A/B dla bboxFill < 0,87 i ocena zarzutow 1-5.
ZMIANY/COMMIT: kandydat 40384aaff; FC dodaje tylko ten plik.

## Kontrole wlasne
- merge-base --is-ancestor 227ffc9e1 40384aaff: TAK (ANC_OK).
- git diff --stat 227ffc9e1..40384aaff: 13 plikow, +639, wylacznie runs/<ID>/** (raporty 10/30, evidence/) i nowe gra/tools/pangea-bboxfill-diag.cjs. Zgodne z allowlista.
- git diff 227ffc9e1..40384aaff -- gra/src gra/data map-gen-regression-test.cjs map-gen-regression-sections.cjs WERSJE.md: PUSTE. git diff --check: czysty.
- Wlasny pomiar na detached 40384aaff (narzedzie pangea-bboxfill-diag.cjs, esbuild przez NODE_PATH), ziarna 3/42/7/2, pangea/standardowy/medium:
  seed 3 bboxFill 0,855 coast 4,3825 lad 12096; seed 42 0,8833 / 4,13 / 11925; seed 7 0,8657 / 4,4882 / 11968; seed 2 0,8715 / 4,7284 / 12048.
  Zgodne co do cyfry z evidence/r2-pomiar-kandydat-baza-bisect.txt (mapGen ~24,5 s/ziarno).
- tsc i 5 bramek referencyjnych: NIE URUCHOMIONE — zero zmian w TypeScript/kodzie gry (diff gra/src pusty), brak node_modules w worktree; uruchomienie nie wnosi informacji. Poziom maksymalny: maska lądu nie zależy od suwaków rzek (raport Operatora: high = medium); medium użyty jak w sekcji `pangea`.

## Zarzuty Evaluatora i odpowiedzi
1. Ziarno 3 (0,8588 vs 0,8550): zasadny, naprawiony w raporcie (dwie kolumny); potwierdzone moim pomiarem (0,855). Werdykt bez zmian.
2. Zakres coastRatio 4,12-4,73: zasadny, poprawiony; potwierdzone (2: 4,7284; 7: 4,4882).
3. Siedem commitow posrednich: zasadny, domkniety pomiarem na 3 ziarnach (identycznie jak 70b559bf6). Notatka: dla pozostalych 7 ziaren commity posrednie niemierzone, ale granica (merge 509017412) jest zmierzona na 10 ziarnach.
4. A/B jako decyzja o ksztalcie: zasadny, sformulowanie zlagodzone ("dane wskazuja B"); decyzja progu/ksztaltu = wlasciciel.
5. Historia progu coastRatio (3,8 -> 3,72): zasadny, uzupelniony z dowodem git. Brak wplywu na wniosek.
Zaden zarzut nie wymaga FAIL; liczby w raporcie po poprawce zgadzaja sie z moim pomiarem. Drobna literowka w raporcie (57cc8aded vs 57cc8adeda w evidence) - kosmetyka.

## Werdykt
Diagnoza jest rzetelna: przyczyna zmierzona (merge R-WEB-PANGEA-LAND-FRACTION-Q1, 509017412, topUpPangeaLandFraction: udzial ladu 0,556 -> ~0,595, bboxFill 0,819 -> 0,873 srednio, 8/10 ziaren >= 0,87); kandydat bez zmian generatora, wynik identyczny z baza. Dane wskazuja (B) (prog z kalibracji sprzed zamierzonego dosypu ladu); czy 0,87 ma strzec ksztaltu — decyzja wlasciciela (pytanie ABC, turniej C-018, w jezyku gry: "czy Pangea ma byc zwarta/blokowa"). Poprawki progu/generatora = osobny temat po decyzji.

BLOKADY: brak techniczny. NIE ZMIERZONO: commit zmieniajacy ziarno 3 miedzy 509017412 a dc4149b70; commity posrednie na 7 pozostalych ziarnach; wplyw ksztaltu na gre ilosciowo; tsc/5 bramek (powod wyzej).
RUNDY: 2/5. Ostatni werdykt: PASS-WITH-NOTES.
NASTEPNY KROK: orkiestrator — pytanie ABC o prog/ksztalt (turniej C-018); integracja raportu/narzedzia do main opcjonalna (tylko dokumentacja + narzedzie pomiarowe).
UWAGI-DLA-ORKIESTRATORA: sugerowany drobny temat — domkniecie wyjatku ziarna 3 (0,8588 -> 0,8550); brak nowych sesji.
DEPLOY/PUSH: NIE WYKONANO
