# Raport Evaluatora — R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1 (runda 3)

STATUS: FAIL
DOMAIN: GAME (pomiar na kopii; zero zmian w gra/)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: ustalić, czy i jakim kosztem da się zostawić małe jeziora w finalnej mapie (Kontynenty, maksimum).
ZMIANY-COMMIT: oceniany kandydat f80e91a85 (baza 886a4736a). `git diff --name-only 886a4736a..f80e91a85` = wyłącznie runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/** (16 plików). Allowlista OK, brak zmian w gra/, gra-robocza/, WERSJE.md, rust-port/. Brak osłabionych testów (testów repo nie dotknięto).

## Własny odtworzony pomiar (kopia poza repo /home/user/vb-lakes-ev, git archive 886a4736a; hooks.patch nałożony z offsetem +2, 0 odrzuceń; patch-v3 + patch-v4-extra; esbuild 0.24.0; Kontynenty, gęstość high, Q_PROT=6)

Surowe wyjście (lakes lakeHexes landHexes landWithFw riverPaths), 6 ziaren, każde raz:

| ziarno | baza | v4 N6 |
|---|---|---|
| 1 | 0 0 6048 3978 747 | 2 44 6048 3955 645 |
| 2 | 0 0 6046 4011 702 | 0 0 6048 3980 633 |
| 3 | 0 0 6048 4024 696 | 0 0 6048 3764 637 |
| 4 | 0 0 6048 3887 672 | 0 0 6048 4076 643 |
| 5 | 0 0 6046 3944 715 | 0 0 6045 3803 696 |
| 6 | 0 0 6048 3869 678 | 0 0 6048 3976 636 |

WYNIK: liczby operatora (analiza-r3.txt) odtworzone co do jednej wartości dla wszystkich 12 przebiegów. Wniosek jakościowy (jezioro tylko na ziarnie 1, koszt w rzekach około −7,5%) POTWIERDZONY.

Testy na kopii (ten sam zestaw, baza vs v4 z Q_PROT=6):
- river-sea-buffer-test: baza 9/0, v4 9/0.
- river-mouth-gap-enforce-test: baza 4/0, v4 4/0.
- river-path-adjacency-test: baza 18110 pass/0 fail, v4 17570 pass/0 fail (inna liczba asercji, bo inna mapa).
- river-grid-coverage-test: przerwany przeze mnie po >10 min (rc=143), do zaliczonych asercji bez FAIL, niedokończony.
- freshwater-access-test: NIE URUCHOMIONY (brak pakietu three w mojej kopii, błąd bundlowania; infra, nie wynik).
- map-gen-regression-test, river-loop/density, map-continents-rivers: NIE ZMIERZONO (nie dokończyły się w moim oknie).
Uwaga: te testy to głównie mapy małe/standardowe z domyślnymi ustawieniami, więc dla ochrony jezior (Kontynenty, high) mają słabą moc dowodową.

## Zarzuty

1. (BRAK WYMAGANEGO DOWODU, 10-operator-claude.md §"Czego NIE zrobiono") Dispatch r3 pkt (3) wymagał testów BEZ timeoutu: map-gen-regression do końca, river-*, freshwater-access, base vs v3 z włączoną ochroną. Operator nie uruchomił ŻADNEGO z nich ani na bazie, ani na v4 (sam to przyznaje, "NIE ZMIERZONO"). Brak wiedzy, czy v4 przechodzi niezmienniki generatora. Ten sam brak był podstawą FC r2 FAIL. Moje częściowe testy powyżej (4 zielone, 2 niedokończone, 1 infra) nie zastępują pełnego zestawu.
2. (CZAS) Dispatch pkt (3) wymagał czasu z load average w jednym oknie dla base i v3. Raport: "NIE ROZSTRZYGNIĘTE". Dane w wyniki.jsonl (ms) są z przebiegów sekwencyjnych przy load 3–7 i skaczą (baza s3 41,7 s vs v3N3 s3 72,5 s, v4N6 s3 71,4 s przy podobnej mapie); brak kontrolowanego pomiaru, więc nie wiadomo, czy ochrona kosztuje czas. Cel (5) z oryginalnego dispatchu niezrealizowany.
3. (ROZBIEŻNOŚĆ ZIARNA 1 NIEWYJAŚNIONA) Dispatch pkt (2) wymagał "zdiffuj i wyjaśnij albo jawnie zamknij". Operator nie uruchomił oryginału (c3a84560a), nie zrobił diffu, nie zamknął jawnym założeniem ("NIE ZBADANA"). Brakuje też najprostszej hipotezy: od c3a84560a main zawiera SEED1ND (Q59, FALA 969) i inne zmiany generatora, więc baza 886a4736a z założenia różni się od tamtej (4111/755 vs 3978/747). Hipoteza nieprzetestowana i niewymieniona. Wyniki v1/v2 nadal nie wspierają wniosków, a r3 nie dodaje wiedzy o przyczynie.
4. (PRÓBA ZA MAŁA DLA WNIOSKU O CZĘSTOŚCI I O KOSZCIE) Jedyny dodatni wynik to ziarno 1 (2 jeziora, 44 pola). N3/N10 mierzone na 6 ziarnach (v4N3, v4N10 w wyniki.jsonl), ale jedyne ziarno z jeziorem daje te same liczby dla N=3,6,10, więc próg nic nie różnicuje. Rekomendacja B "wdrożyć wariant v4" opiera się na 1 z 6 map. Raport sam to przyznaje, ale mimo to podaje koszt rzek "średnio −7,5%" jako koszt wariantu, choć na 5 z 6 ziaren nie zostaje żadne jezioro, a rzeki i tak się zmieniają (np. v4N6 s2 702→633, s6 678→636 przy 0 jezior). Koszt rzek jest więc skutkiem ubocznym zmienionej ścieżki generowania (ochrona zmienia teren w trakcie przejść), a NIE ceną za zachowane jezioro; operator tego rozróżnienia nie zrobił, a to kluczowe dla "jakim kosztem".
5. (MECHANIZM EROZJI BRZEGU NIEPOTWIERDZONY) Raport §Ryzyka: utrata jezior przy erozji brzegu (applyJaggedCoastNoise) to wniosek z liczb, "NIE ZMIERZONO bezpośrednio". Instrumentacja v3x istnieje tylko dla ziarna 1 (x-s1.jsonl). Dla ziaren 2–6 nie wiadomo, które przejście konkretnie zjada jeziora w v4 (w v4 5/6 ziaren ma 0 na końcu); przyczyna "dlaczego v4 nie zostawia jezior na ziarnach 2–6" nie zbadana, więc nie wiadomo, czy da się to tanio poprawić.
6. (RZEKI I DOSTĘP DO WODY TYLKO W SUMIE) Cel (3): liczba ujść i przebiegi rzek wg rodzajów oraz ile heksów zyskuje dostęp do wody — zmierzono tylko riverPaths i landWithFw jako sumy; ujścia NIE ZMIERZONO. Dodatkowo landWithFw rośnie na ziarnie 4 (+4,9%) i maleje na 3 (−6,5%) bez jeziora, czyli zmienność nie pochodzi z jezior; brak wyjaśnienia.
7. (DETERMINIZM CZĘŚCIOWY) Determinizm ×3 sprawdzony tylko dla ziarna 1 (baza, v3N6, v4N6). Dispatch wymagał 6 ziaren × 3. Moje jednokrotne powtórzenie 12 przebiegów zgodne z jego liczbami (to dodatkowy dowód powtarzalności między uruchomieniami na innej instancji), ale ziarna 2–6 ×3 nie zrobione.
8. (RAPORT) Streszczenie podaje "v3: rzeki −3% do −19%, mediana ok. −8%" — te liczby nie występują w analiza-r3.txt w postaci zestawienia (trzeba je odtworzyć z wyniki.jsonl). Sprawdziłem: v3N6 vs baza daje m.in. s1 747→607 (−18,7%), s3 696→637 (−8,5%); zakres zgodny, ale zestawienie nie jest w plikach raportu. Drobne niedociągnięcie dokumentacyjne.
9. (PROCES) Skrypty run-*.sh mają zakodowaną ścieżkę /home/user/vb-lakes-r3 (kopia usunięta); odtwarzalność wymaga ręcznej rekonstrukcji (opis w raporcie jest, ale nie ma skryptu budującego). Ja odtworzyłem to bez trudu, więc zarzut niski.
10. (PANGEA/ZIEMIA) Wymagania r3 dotyczą tylko Kontynentów; ten punkt nie jest niespełnieniem r3. Odnotowuję jako lukę oryginalnego celu (Pangea 1 ziarno) — nadal NIE ZMIERZONO.

## Co jest dobrze (żeby FC nie odrzucał całości)
- Wyniki liczbowe dla 6 ziaren Kontynenty (baza i v4 N6) w pełni odtwarzalne niezależnie.
- Allowlista i brak zmian w kodzie gry bez zastrzeżeń.
- Prototyp v4 poprawnie wskazuje przebieg "pustynia" (purgeDesertEnclaveWater) jako ostatni zjadacz jezior na ziarnie 1; to realny, użyteczny wynik.
- Rekomendacje A/B/C w języku skutku dla gry są czytelne i uczciwie oznaczone NIE ZMIERZONO.

## BLOKADY
Brak blokad technicznych. Nie wydaję werdyktu końcowego (rola Evaluatora); STATUS FAIL oznacza niespełnienie wymagań dispatchu r3 (zarzuty 1–3 dotyczą wprost trzech z czterech pozycji WYMAGANE z FC r2).

## RUNDY
Ocena rundy 3/5 (Operator HAIKU). Czwarta pozycja WYMAGANE (rekomendacja) spełniona; (1) prototyp spełniony; (2) i (3) niespełnione.

## NASTĘPNY KROK
Runda 4: pełne testy (map-gen-regression, river-*, freshwater-access) na v4 vs baza w nohup z odpytywaniem, kontrolowany pomiar czasu (jedno okno, naprzemiennie baza/v4), diagnoza dlaczego ziarna 2–6 nie zachowują jeziora, wyjaśnienie rozbieżności ziarna 1 przez uruchomienie c3a84560a i diff względem 886a4736a (hipoteza SEED1ND), ≥12 ziaren.

## UWAGI-DLA-ORKIESTRATORA
- Kopia /home/user/vb-lakes-ev (poza repo) do usunięcia po tym raporcie; procesy testowe przerwałem sam (pkill własnych).
- Zakaz nowych sesji zachowany.

DEPLOY/PUSH: NIE WYKONANO
