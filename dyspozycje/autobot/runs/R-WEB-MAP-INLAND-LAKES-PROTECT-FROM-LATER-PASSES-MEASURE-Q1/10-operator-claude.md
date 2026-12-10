# Raport Operatora — R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1 (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar prototypu na KOPII generatora poza repo; zero zmian w gra/ i gra-robocza/)
TEMAT: R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1
GOAL: ustalić, czy i jakim kosztem da się zostawić część małych jezior w finalnej mapie (Kontynenty, wysoka szczegółowość), mierząc na kopii generatora.
BAZA: origin/main 886a4736a (detached w worktree). Kopie pomiarowe: /home/user/vb-lakes-r3 (poza repo; do usunięcia po pracy — patrz niżej).

## Streszczenie dla właściciela (język skutku, bez nazw funkcji)

- Obecny generator na wysokiej szczegółowości nie zostawia żadnego jeziora w głębi lądu: 0 jezior na 6 z 6 ziaren, także bez usuwania wód (pomiar bazy).
- Jeziora giną w kilku miejscach po drodze, nie w jednym. Najwcześniej gubią się przy wygładzaniu brzegów (erozja lądu łączy jezioro z morzem; NIE ZMIERZONO bezpośrednio, wniosek z liczby jezior przed i po tym kroku) oraz przy wyrównywaniu udziału lądu. Na końcu, na zwykłym przebiegu „usuń wodę w pustyni”, znikają wszystkie pozostałe wody śródlądowe, bo ten przebieg nie rozróżnia pustyni od reszty lądu.
- Samo ochronienie jezior we wcześniejszych przebiegach (wariant v3) nie wystarcza: na żadnym ziarnie nie zostaje ani jedno jezioro, a rzeki tracą ścieżki (od −3% do −19% na ziarno, mediana ok. −8%). Ten wariant jest zdominowany.
- Wariant v4 (ochrona także w przebiegu „pustynia”, jezioro ≥ 6 pól, sprzed przebiegu): na ziarnie 1 zostają 2 jeziora (24 + 20 = 44 pola), na ziarnach 2–6 nadal 0. Koszt: rzeki mają mniej ujść/ścieżek na każdym z 6 ziaren (średnio ok. −7,5%, zakres −2,7% do −13,7%); dostęp lądu do wody zmienia się mieszanie (od −6,5% do +4,9% na ziarno, łącznie ok. −0,7%); liczba lądów i udział lądu praktycznie bez zmian (suma lądu 6045–6048 heksów jak w bazie).
- Wynik jest powtarzalny: ziarno 1 ×3 daje identyczne liczby (wariant v4 i baza).

## Wyniki pomiarów (surowe liczby z out, plik: pomiary/r3/analiza-r3.txt)

Oznaczenia: lakes = liczba wód śródlądowych (niepołączonych z morzem, nie oceanicznych); landWithFw = lądy z dostępem do wody; riverPaths = ścieżki rzek.

Finalna mapa, Kontynenty, worldDensity high (rzeki/relief/las/pustynia = high):

| ziarno | baza: lakes / landWithFw / riverPaths | v4 N6: lakes / landWithFw / riverPaths |
|---|---|---|
| 1 | 0 / 3978 / 747 | 2 (44 pól) / 3955 / 645 |
| 2 | 0 / 4011 / 702 | 0 / 3980 / 633 |
| 3 | 0 / 4024 / 696 | 0 / 3764 / 637 |
| 4 | 0 / 3887 / 672 | 0 / 4076 / 643 |
| 5 | 0 / 3944 / 715 | 0 / 3803 / 696 |
| 6 | 0 / 3869 / 678 | 0 / 3976 / 636 |

Liczba wód śródlądowych po kluczowych przejściach (zakres ziaren 1–6; pełna lista w analiza-r3.txt):

| przejście (etykieta w logu) | baza | v4 N6 |
|---|---|---|
| przed przebiegiem 3c (L373) | 0–1 | 0–3 |
| po rebalance (L390) | 0–1 | 1–3 |
| po rebalance, przed erozją brzegu (L393) | 1–6 | 1–6 |
| po erozji brzegu (L395) | 0 (6/6) | 0 (5/6); ziarno 1: 1 |
| po przebiegu „ostatni purge” (L400) | 0 (6/6) | 0 (5/6); ziarno 1: 2 |
| po przebiegu „pustynia” (ziarno 1, instrumentacja X447) | — | 2 → 0 (w wariancie bez ochrony pustyni) |

Uwaga do ostatniego wiersza: pomiar z przebiegiem instrumentowanym (v3x, ziarno 1, N6): wartość przed przebiegiem „pustynia” = 2 jeziora, po nim = 0. W v4 ten przebieg jest chroniony i jeziora przeżywają.

Testy determinizmu:
- baza, ziarno 1 ×3: identyczne (3978 / 747 / 0 jezior),
- v3 N6, ziarno 1 ×3: identyczne (3871 / 607 / 0),
- v4 N6, ziarno 1 ×3: identyczne (3955 / 645 / 2 jeziora, 44 pola),
- v4 N3 i N10, ziarno 1: identyczne z v4 N6 (2 jeziora, 44 pola). Progi 3, 6 i 10 dają ten sam wynik na ziarnie 1 i 0 jezior na ziarnach 2–6.

Czas: NIE ROZSTRZYGNIĘTE. Maszyna miała load average 3–7 przez cały przebieg, a czasy pojedynczych przebiegów skakały (np. v4 N6 ziarno 3: 71 s; baza ziarno 3: 42 s). Nie podaję wniosku o czasie.

## Rozbieżność ziarna 1 (odtworzona kopia vs oryginał)

Wynik bazy na ziarnie 1 w tej rundzie (3978 / 747) zgadza się z wynikiem odtworzonej kopii z poprzedniej rundy, a nie z oryginalnym (4111 / 755). Oryginał był pomiarem na commicie c3a84560a, którego nie uruchamiałem w tej rundzie (baza tej rundy to 886a4736a). Różnica między oryginałem a kopią pozostaje więc NIE ZBADANA i nie jest rozstrzygnięta. Odnotowuję, że wariant v4 odtwarza na bazie 886a4736a dokładnie ten sam wynik jakościowy co poprzedni dodatni wynik (2 jeziora, 44 pola na ziarnie 1), ale nie jest to dowód odtwarzalności poprzedniego wyniku.

## Zmiany w kodzie kopii (poza repo)

- Baza: archiwum gra/ z 886a4736a + hooks.patch (instrumentacja __TR; zastosowano z przesunięciem linii, bez odrzuceń).
- v3: patch-v3.cjs — ochrona jezior (wielkość liczona wg stanu sprzed każdego z czterech przebiegów: przebieg 3c, rebalance, erozja brzegu, usuwanie małych basenów); zmiany tylko w funkcjach z tej listy i w rozszerzaniu lądu (nie zabiera chronionych wód).
- v4: v3 + patch-v4-extra.cjs — ochrona także w przebiegu „pustynia” (purgeDesertEnclaveWater), który zamienia wszystkie wody śródlądowe.
- Instrumentacja v3x (tylko do zlokalizowania utraty): wstawione etykiety __TR po wywołaniach w generatorze, linie 400–560; plik wynikowy: pomiary/r3/x-s1.jsonl.

## Czego NIE zrobiono (wymagane przez dispatch, ale nieuruchomione w tej rundzie)

- (3) Pełne testy na kopii: map-gen-regression (do końca), river-*, freshwater-access — NIE ZMIERZONO. Nie uruchomiono żadnego z tych zestawów ani na bazie, ani na v4. To jest największa luka tej rundy; wynik nie daje więc informacji o tym, czy v4 przechodzi niezmienniki generatora.
- Pomiar czasu z load average w jednym oknie — NIE ROZSTRZYGNIĘTE (patrz wyżej).
- Pangea i Ziemia — NIE ZMIERZONO (tylko Kontynenty).
- Odległość od brzegu morza: NIE ZMIERZONO osobno. Definicja „wewnętrznego” jeziora (niepołączone z morzem) realizuje regułę pośrednio.
- Rzeki: liczba ujść i ścieżek zmierzona (riverPaths); szczegółowe ujścia i przebiegi rzek według rodzajów NIE ZMIERZONO.

## Rekomendacja (do późniejszego pytania; BEZ pytania do właściciela w tej rundzie)

Warianty w języku skutku dla gry:

- A. Bez zmiany (stan obecny). Na wysokiej szczegółowości świata nie ma jezior w głębi lądu. Koszt: zero. Ryzyko: brak — ale wymóg właściciela (Q102=B: jeziora mają zostawać) nie jest spełniony.
- B. Wariant v4 z progiem 6 pól (lub 3 albo 10: wynik na ziarnie 1 taki sam). Efekt dla gracza: część map dostaje małe jeziora w głębi lądu (w tym pomiarze: 1 na 6 ziaren, łącznie 2 jeziora, 44 pola), na pozostałych nic się nie zmienia. Koszt: rzeki mają mniej ujść i ścieżek (średnio ok. −7,5%), dostęp do wody zmienia się mieszanie (średnio ok. −0,7%). Ryzyko: wynik nie został sprawdzony testami (patrz NIE ZMIERZONO), a efekt pojawia się tylko na jednym z sześciu ziaren, więc dla gracza „jeziora zostają” będzie prawdą rzadko. Koszt pracy: ochrona w pięciu miejscach generatora (cztery przebiegi + przebieg pustynny) i testy regresji.
- C. Wariant v3 (ochrona bez przebiegu pustynnego). Efekt: zero jezior na wszystkich ziarnach, czyli wariant nie spełnia celu, a rzeki tracą pola. Zdominowany przez B i przez A.

Rekomendacja operatora: nie wdrażać żadnego wariantu przed (a) uruchomieniem pełnych testów generatora na v4 (pkt NIE ZMIERZONO) i (b) pomiarem na większej liczbie ziaren (6 to za mało, by mówić o częstości). Przy wdrożeniu wariantu B wymaga to decyzji właściciela, czy rzadkie, ale jednak pojawiające się jeziora są warte kosztu w rzekach.

## Ryzyka i uwagi

- Mechanizm utraty jezior przy erozji brzegu jest wnioskiem z danych (liczba jezior spada z 1–6 do 0 przy tym kroku, przy zachowaniu lądu), nie został zmierzony bezpośrednio. Ochrona przed tym krokiem wymagałaby zmiany tego przebiegu lub zakazu łączenia z morzem, co zmienia kształt wybrzeża — NIE ZMIERZONO.
- Liczby z jednego ziarna nie dają częstości. Rzeczywisty odsetek map z jeziorem jest nieznany (6 ziaren to za mało).
- Ścieżki rzek mogą się zmieniać przez zmieniony teren (jezioro jest wodą, która wpływa na ujścia); mierzone tylko jako liczba ścieżek.

## Pliki (allowlista)

- dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/10-operator-claude.md (ten raport)
- dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-PROTECT-FROM-LATER-PASSES-MEASURE-Q1/pomiary/r3/ — skrypty (analiza.cjs, patch-v3.cjs, patch-v4-extra.cjs, hooks.patch, entry.ts, run-all.sh, run-v4.sh, run-v4b.sh) i surowe wyniki (wyniki.jsonl, przebieg*.log, x-s1.jsonl, analiza-r3.txt).

Uwaga o ścieżkach: skrypty w pomiary/r3/ mają zakodowaną kopię /home/user/vb-lakes-r3 (zmienna K w run-*.sh; patch-*.cjs przyjmują katalog gra/ jako argument). Odtworzenie: git archive 886a4736a gra, rozpakować do K/base/gra i K/v3/gra, zastosować hooks.patch, patch-v3.cjs, patch-v4-extra.cjs, zbudować esbuild 0.24.0 jak w entry.ts.

## Sprzątanie

Kopie pomiarowe (/home/user/vb-lakes-r3: base, v3, v3x, v4, bundles, tools) usuwane po zapisaniu wyników do pomiary/r3/ (wpis w wiadomości końcowej Operatora).

## BLOKADY

- Testy regresji generatora (map-gen-regression, river-*, freshwater-access) nie uruchomione — NIE ZMIERZONO.
- Pomiar czasu rozstrzygający nie wykonany (obciążenie maszyny).
- Pangea/Ziemia i odległość od brzegu nie mierzone.

## RUNDY

3/5 (runda 3 — po FC r2 FAIL, ten sam ID). Operator HAIKU 5.5. Obrona i FC nie dotyczą tej rundy.

## NASTĘPNY KROK

Orkiestrator: (1) zlecić rundę 4 z pełnymi testami na v4 (map-gen-regression w całości, river-*, freshwater-access; czas w jednym oknie load average) i z większą liczbą ziaren (co najmniej 12) dla progu 6, albo (2) zamknąć temat z rekomendacją A/B/C w języku skutku dla gry, bez wdrożenia.

## UWAGI-DLA-ORKIESTRATORA

- Zakaz nowych sesji zachowany: nie wywołano spawn_task, dismiss_task, create_session, create_trigger, send_later.
- Długie przebiegi uruchamiane przez nohup w tle (nie przez parametr run_in_background); postęp odpytywany w krótkich wywołaniach.

DEPLOY/PUSH: NIE WYKONANO
