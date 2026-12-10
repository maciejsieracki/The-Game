# Final Control — R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1 (runda 3/5)

STATUS: FAIL
DOMAIN: GAME (pomiar na kopii; zero zmian w gra/)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: rozstrzygnąć, czy i jakim kosztem zostawić małe jeziora w finalnej mapie (Kontynenty, wysoka szczegółowość, maksimum).
ZMIANY/COMMIT: kandydat fcd1f149fded965bf915f933e1dac666a5dd7584; ten raport = jedyny dodany plik.

## Weryfikacja formalna
- `git merge-base --is-ancestor 886a4736a fcd1f149f` = TAK (kandydat potomkiem bazy).
- `git diff --name-only 886a4736a fcd1f149f` = 16 plików, WSZYSTKIE pod runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/ (allowlista OK; gra/, gra-robocza/, WERSJE.md, rust-port/ nietknięte).
- `git diff --check`: tylko trailing whitespace w pomiary/r3/hooks.patch (plik patcha, nit, nie błąd).
- tsc i 5 bramek referencyjnych: NIE URUCHAMIANE — kod gry kandydata jest bajt w bajt równy bazie (diff poza runs/ pusty), więc wynik byłby identyczny z bazą; to nie jest weryfikacja prototypu.
- Własnych pomiarów prototypu nie uruchamiałem: kopia /home/user/vb-lakes-r3 nie istnieje, wolne 7,3 GB, pełny przebieg to godziny; NIE ZMIERZONO przeze mnie.
- Dane surowe sprawdzone: pomiary/r3/analiza-r3.txt i wyniki.jsonl (162 wiersze) zgodne z tabelą z raportu operatora dla baza i v4N6; kontrola v3N0 = baza na 6/6 ziaren (liczby identyczne), więc instrumentacja nie zmienia wyniku.

## Ocena zarzutów (bez etykiet ról)
1. Brak testów map-gen-regression, river-*, freshwater-access: NAPRAW. Wymóg (3) dispatchu r3 („testy BEZ timeoutu, base vs v3 z ochroną”); operator i obrona przyznają brak. Bez tego nie wiadomo, czy prototyp łamie niezmienniki.
2. Brak kontrolowanego pomiaru czasu w jednym oknie: NAPRAW. Wymóg (3) dispatchu; czasy z surowych danych skaczą (base s3 41,7 s, v3N6 s3 74,5 s) przy load 3–7, więc nic z nich nie wynika.
3. Rozbieżność ziarna 1 (oryginał 4111/755 vs 3978/747) niezamknięta: NAPRAW. Wymóg (2) dispatchu: „zdiffuj i wyjaśnij albo jawnie zamknij”. Nie zrobiono ani jednego, ani drugiego (raport: „NIE ZBADANA”). Tani sposób: uruchomić c3a84560a na ziarnie 1 i porównać.
4. Koszt rzek przypisany wariantowi, a ziarna 2–6 bez jeziora też spadają: NAPRAW (w rekomendacji). Potwierdzone z surowych danych, a nawet mocniej: koszt rzek zależy od progu N i jest chaotyczny, nie systematyczny. Średnia riverPaths na 6 ziarnach: baza 701,7; v4N6 648,3 (−7,6%); v4N10 682,3 (−2,8%); v4N3 683,3 (−2,6%); na ziarnie 2 baza 702, v4N6 633, v4N10 702 (= baza), v4N3 766 (więcej niż baza). Raport operatora wybiera najgorszy próg (N=6) i podaje „−7,5%” jako cenę wariantu; to nie jest ustalony koszt.
5. Mechanizm utraty jezior niepotwierdzony poza ziarnem 1: ODDAL (uwaga) jako część luki pomiarowej, razem z 7.
6. landWithFw/ujścia wg rodzajów: ODDAL (uwaga). Pomiar skutku dla gry ogranicza się do sum.
7. Determinizm ×3 tylko ziarno 1 (dispatch: 6 ziaren): NAPRAW — wymóg pkt (1) dispatchu r3.
8. Zakres −3…−19% (v3): ODDAL. Przeliczone: −2,7% do −18,7%, mediana −7,4%; zgodne.
9. Skrypty ze zakodowaną ścieżką: ODDAL. Obrona dała zmienną VB_K; nadal brak skryptu odbudowy kopii (odtwarzalność tylko z opisu).
10. Pangea/Ziemia NIE ZMIERZONO: ODDAL (poza wymaganiami r3).
Dodatkowe znalezisko FC (nowy zarzut do operatora): raport twierdzi „progi N=3, 6, 10 dają ten sam wynik na ziarnie 1”. To prawda tylko dla jezior (2 jeziora, 44 pola). Rzeki i dostęp do wody różnią się: v4N3 s1 3955/645, v4N6 s1 3955/645, v4N10 s1 3968/677 (dane analiza-r3.txt). Zdanie w streszczeniu jest za szerokie. Dodatkowo na ziarnach 2–6 v4N3 i v4N6 różnią się od v4N10 mimo zero jezior, czyli próg zmienia mapę także bez jeziora (efekt uboczny ochrony na zmienionej ścieżce generowania).

## Co jest dowiedzione, a co nie
Dowiedzione (surowe dane, ten sam kod, ten sam run): baza ma 0 jezior na 6/6 ziaren; ochrona v3 (4 przejścia) nie zostawia żadnego jeziora na 6/6; v4 (z przejściem „pustynia”) zostawia 2 jeziora (44 pola) na 1 z 6 ziaren; determinizm ziarna 1 ×3 dla baza, v3N6, v4N6; wyniki wszystkich progów nie psują udziału lądu (6045–6048).
Niedowiedzione: czy v4 przechodzi niezmienniki generatora (zero testów); koszt czasu; rzeczywista cena w rzekach (zależy od progu, nie od jeziora); częstość zjawiska (1/6 to za mało); wyjaśnienie ziarna 1; Pangea/Ziemia.

## Werdykt: FAIL (ten sam ID)
Powód: dispatch r3 wymagał wprost (1) determinizmu na 6 ziarnach, (2) zamknięcia rozbieżności ziarna 1, (3) testów map-gen-regression/river-*/freshwater-access i czasu w jednym oknie. Nic z (2), (3) nie zrobiono, obrona także (BLOCK, zarzuty „PRZYJMUJĘ, NIE WYKONANO”). To niedomknięty cel, nie przeszkoda środowiskowa: kopię da się odbudować z 886a4736a (git archive + npm ci --ignore-scripts + hooks.patch/patch-v3.cjs/patch-v4-extra.cjs).

Co robić w rundzie 4 (Operator, ten sam ID, najpierw tanie kroki):
1. Odbudować kopię poza repo (VB_K), baza + v4N6 + v4N10; commit po każdej grupie.
2. Uruchomić c3a84560a (lub jego generator) na ziarnie 1, zdiffować wynik z 886a4736a i zamknąć rozbieżność.
3. nohup: map-gen-regression do końca, river-*, freshwater-access, baza vs v4 (N6 i N10); wyniki jako liczby pass/fail.
4. Czas baza vs v4 w jednym oknie naprzemiennie, z load average.
5. Ziarna 1–12 (min.) dla N6 i N10: liczba/rozmiar jezior, riverPaths, landWithFw; determinizm ×3 dla każdego ziarna lub jawny powód zawężenia.
6. Rekomendację przepisać z koszotem rzek jako zakresem zależnym od progu, nie jedną liczbą. Pytania do właściciela nie zadawać.
Alternatywa dla orkiestratora (decyzja procesowa, nie moja): zamknąć temat wnioskiem „v3 nie realizuje celu, v4 daje 2 jeziora na 1 z 6 ziaren, bez dowodu bezpieczeństwa”; ocena, czy ten wniosek wystarcza, należy do orkiestratora.

TESTY: weryfikacja formalna i przegląd surowych danych jak wyżej; własnych testów generatora nie uruchamiałem (patrz wyżej).
BLOKADY: brak kopii pomiarowej i node_modules; brak testów regresji i czasu w danych operatora.
RUNDY: 3/5
NASTĘPNY KROK: runda 4 Operatora (ten sam ID) wg listy wyżej, albo decyzja orkiestratora o zamknięciu.
UWAGI-DLA-ORKIESTRATORA: Nie wywoływano spawn_task/create_session/create_trigger/send_later. Przy rundzie 4 zadbać o ≥ 4 GB wolnego dysku (dziś 7,3 GB).
DEPLOY/PUSH: NIE WYKONANO
