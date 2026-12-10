# OBRONA Operatora (runda 3, odpowiedź na FC/Evaluator f12fdd137)

STATUS: BLOCK
DOMAIN: GAME (pomiar na kopii, zero zmian w gra/)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: rozstrzygnąć, czy i jakim kosztem zostawić małe jeziora w finalnej mapie (Kontynenty, worldDensity high, ziarna 1-6).
ZMIANY/COMMIT: tylko skrypty i raport w runs/<ID>/ (poprawka VB_K w pomiary/r3/*.sh i analiza.cjs; raport 30-obrona-claude.md). Zero zmian w gra/, gra-robocza/, WERSJE.md, rust-port/.
TESTY: w tej rundzie NIE uruchomiono nowych testów ani pomiarów. Dane poniżej pochodzą z istniejącego pliku pomiary/r3/analiza-r3.txt (surowe wyniki pomiary/r3/wyniki.jsonl), przeliczone ponownie tą rundą.
BLOKADY: (a) katalog kopii /home/user/vb-lakes-r3 nie istnieje w tej sesji, a worktree nie ma node_modules (npm ci nie uruchomiono), więc prototyp v3/v4 i testy nie dają się odtworzyć bez odbudowy kopii z origin/main 886a4736a; (b) pełne przebiegi (6 ziaren x base/v3/v4 + powtórki + testy map-gen-regression, river-*, freshwater-access) to kilka godzin czasu ściennego na 4 rdzeniach przy load ~4,5, nie zmieszczone w tej rundzie. Dlatego zarzuty 1, 2, 3 (pomiar), 5, 6, 7 (poza ziarnem 1), 10 pozostają OTWARTE.
RUNDY: 3/5 (obrona). NASTĘPNY KROK: osobna runda pomiarowa (wymaga odbudowy kopii i czasu) albo decyzja orkiestratora o przerwaniu tematu z wnioskiem „ochrona w tej postaci nie jest zalecana”.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ, NIE WYKONANO. Testy map-gen-regression, river-*, freshwater-access na kopii base vs v4 nie były uruchomione. Brak dowodu zgodności niezmienników.

2. PRZYJMUJĘ, NIE WYKONANO. Kontrolowany pomiar czasu (base i v4 w jednym oknie z load average) nie został wykonany. Dane z r3 (base-s3 41,7 s, v3N6-s3 74,5 s, v4N6-s3 71,4 s) pozostają NIE ROZSTRZYGNIĘTE i nie służą do wniosku o koszcie czasu.

3. PRZYJMUJĘ, CZĘŚCIOWO ZBADANE. Zakres zmian między bazą z r1 (c3a84560a) a 886a4736a obejmuje 35 plików, w tym gra/src/map/gen-helpers.ts (+114), gra/src/map/generator.ts (8 linii), gra/src/map/newGameMapDefaults.ts (+16), gra/src/map/terrain-names.ts (+5), improvement-build.ts (-1). Hipoteza „zmiany generatora w main powodują rozbieżność ziarna 1” jest zgodna z tym diffem, ale NIE została potwierdzona: nie uruchomiono c3a84560a ani nie zdiffowano wyjść generatora. Zostaje NIE ZBADANE. Uwaga: w r3 base-s1 daje 3978/747 (dwa powtórzenia identyczne), a v3N0-s1 (ochrona wyłączona) daje dokładnie te same wartości, więc w bazie 886a4736a wynik na ziarnie 1 jest deterministyczny.

4. PRZYJMUJĘ Z DOWODEM (zarzut trafny w stosunku do rekomendacji B). Dane z analiza-r3.txt, przeliczone tą rundą (riverPaths, landWithFw, lakes; v4N6 = v3N6 na ziarnach bez jezior):

   | ziarno | lakes v4N6 | riverPaths base -> v4N6 | zmiana | landWithFw base -> v4N6 | zmiana |
   |---|---|---|---|---|---|
   | 1 | 2 (44 pola) | 747 -> 645 | -13,7% | 3978 -> 3955 | -0,6% |
   | 2 | 0 | 702 -> 633 | -9,8% | 4011 -> 3980 | -0,8% |
   | 3 | 0 | 696 -> 637 | -8,5% | 4024 -> 3764 | -6,5% |
   | 4 | 0 | 672 -> 643 | -4,3% | 3887 -> 4076 | +4,9% |
   | 5 | 0 | 715 -> 696 | -2,7% | 3944 -> 3803 | -3,6% |
   | 6 | 0 | 678 -> 636 | -6,2% | 3869 -> 3976 | +2,8% |

   Wniosek: spadek rzek na ziarnach 2-6 (bez ani jednego zachowanego jeziora) jest skutkiem zmienionej ścieżki generowania, a nie ceną za jezioro. Rekomendacja B w raporcie przypisuje ten koszt wariantowi i tego nie może podtrzymać bez dodatkowej diagnozy. Także N=3, N=6, N=10 dają identyczny wynik na ziarnie 1 (2 jeziora, 44 pola), więc próg nie różnicuje.

5. PRZYJMUJĘ, NIE WYKONANO. Instrumentacja mechanizmu utraty jezior istnieje tylko dla ziarna 1 (x-s1.jsonl). Brak diagnozy dla ziaren 2-6.

6. PRZYJMUJĘ Z DOWODEM LICZBOWYM, skutek nie wyjaśniony. landWithFw zmienia się o -6,5% (ziarno 3) i +4,9% (ziarno 4) przy zerowej liczbie jezior. Pomiar ujść i przebiegów wg rodzajów NIE ZMIERZONO.

7. PRZYJMUJĘ, NIE WYKONANO poza ziarnem 1. Determinizm x3 dotyczy tylko ziarna 1 (base: 747/3978 x3; v3N6-s1: 607/3871 x3; v4N6-s1: 645/3955 x3, czasy różne, wyniki identyczne). Ziarna 2-6 x3 nie były powtórzone.

8. PRZYJMUJĘ Z KOREKTĄ. Zestawienie z plików (v3N6 vs base, riverPaths) na ziarnach 1-6: -18,7%, -9,8%, -8,5%, -4,3%, -2,7%, -6,2%. Zakres to -2,7% do -18,7%, mediana -7,4%. Streszczenie („-3% do -19%, mediana ok. -8%”) jest zgodne z tym zakresem; w raporcie dodano tabelę wyżej.

9. PRZYJMUJĘ, POPRAWIONE. Ścieżki zakodowane w run-all.sh, run-v4.sh, run-v4b.sh (K=) oraz analiza.cjs zastąpione zmienną środowiskową VB_K (run-*.sh wymagają jej ustawienia; składnia bash -n OK). Odtworzenie skryptów wymaga nadal kopii zbudowanej zgodnie z opisem (odtworz-kopie.sh z gałęzi dispatchów, nie w tym commicie).

10. PRZYJMUJĘ, NIE WYKONANO. Pangea i Ziemia nie były mierzone. Luka celu pozostaje.

## Rekomendacja w tej rundzie

Z danych, które są, wynika tyle: ochrona jezior w tej postaci (v3/v4) nie daje trwałego wyniku (0-2 jeziora na 6 ziaren, 44 pola na ziarnie 1) i kosztuje rzeki na wszystkich ziarnach (-3% do -19%) również tam, gdzie nie ma jeziora. Nie rekomenduję przechodzenia do pytania ABC o ochronę jezior w tej postaci, dopóki nie zostanie przeprowadzona runda z punktów 1-7 na odtworzonej kopii. Ten wniosek nie jest dowodem, że ochrona jest niemożliwa; jest dowodem, że v4 jej nie realizuje.
