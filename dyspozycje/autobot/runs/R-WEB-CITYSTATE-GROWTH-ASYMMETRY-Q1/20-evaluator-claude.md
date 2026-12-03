# R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 — Evaluator (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (ocena raportu pomiarowo-analitycznego; bez zmian gra/src i gra/data)
TEMAT: R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1
GOAL: niezależnie ocenić kandydata c9262ba3e (baza 4aadd3f01): czy raport Operatora rozstrzyga przyczynę (a/b/c/d) danymi i kodem.
ZMIANY/COMMIT: tylko ten plik. Kandydat zmienia WYŁĄCZNIE `runs/R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1/10-operator-claude.md` (`git diff --name-only 4aadd3f01..c9262ba3e`) — allowlista zachowana; brak zmian gra/src, gra/data, gra/tools; brak osłabionych testów (brak testów). Brak evidence/ w katalogu tematu (Operator korzystał z evidence poprzedniego tematu).

## Co sprawdziłem SAM (surowe dane)
1. Pobrałem z gałęzi dispatchów run-{egipt,grecy}-{4242,1337}.json oraz evidence/max/run-{egipt,grecy}-4242.json i odtworzyłem tabele skryptem (poza repo).
   - Pary po pozycji (q,r): zgodne w obu seedach (4242: (58,30),(58,35),(63,35); 1337: (39,34),(41,42),(44,34)).
   - Sumy populacji T5/T10/T15/T20/T25/T30 odtworzone = tabelom Operatora co do wartości (4242: egipt 3/8/15/18/19/22 vs grecy 3/7/14/15/15/16; 1337: egipt 3/8/13/17/21/22 vs grecy 3/6/10/13/14/15). POTWIERDZONE.
   - Max (4242, civTypesCount 14): CS = ownerId 53–55; T10 7 vs 7; T20 egipt 7+6+5=18 vs grecy 6+5+5=16. Ownerzy 9 = Hetyci, suma 16 w obu. POTWIERDZONE. Ustawienia runów max: hard/hard, tempo wzrostu wysokie, koszt jednostek wysoki, barbarzyńcy/kultura trudni, civTypesCount 14, Praca 100%.
2. Kod bazy: main.ts:12020 (`rivalCivId = ... _menuCivId`), :12090 (`aiOwnerCivMap.set(ownerId, rivalCivId)`), :12091 (`simplifiedDiplomacyOwners.add`) — POTWIERDZONE. `civKeyForOwnerId` main.ts:10659 czyta `aiOwnerCivMap`; mapa dla wzrostu budowana w main.ts:44212–44217 (dołącza `aiOwnerCivMap`) i podawana w :45962. population-growth-v85.ts:111–115 `populationGrowthCivEraBonus` — premia z `civKey`, bez warunku „human".
3. Dane: population-growth-civ-bonuses.json egipt [2,3,4], grecy [1,2,3]; civ-matrix.json `lud_limit_populacji` grecy = 1 (l.735), egipt = 2 (l.1240) — POTWIERDZONE.
4. Dodatkowy dowód bezpośredni, którego Operator NIE przytoczył: `wzrostProcent` miast-państw w T1 (ten sam teren, pop 1) = 21 (egipt) vs 19,5 (grecy) = +1,5 pp (1 pp × tempo wysokie 1,5) — wprost potwierdza (a) i premię epokową.
5. Mutacji własnej dla testów dowodowych nie dało się wykonać: kandydat nie dodaje testów ani kodu (temat pomiarowy). Bramki tsc/5 referencyjnych nie dotyczą (zero zmian w gra/). Nie uruchamiałem Chromium ani npm.

## Werdykt częściowy
Rozstrzygnięcie (a) — przypisanie cywilizacji gracza miastom-państwom „tego samego typu" z jej premią epokową — jest poprawne i potwierdzone kodem i danymi. Zastrzeżenia poniżej dotyczą kompletności względem kryterium dispatchu, nie samego kierunku wniosku.

## ZARZUTY (ponumerowane)
1. [Atrybucja limitu populacji niepoparta] Raport pisze, że różnica T20–T30 jest „zgodna" z `lud_limit_populacji` +1, a przykładem jest P3 seed 4242 pop 10 vs 6 (różnica +4). Limit +1 nie wyjaśnia +4; w tym mieście `wzrostProcent` egipt 22,5 (T25) vs grecy 9 — skok niewyjaśniony żadną z podanych składowych (nie sprawdzono Spichlerza/Szczęścia/budynków/cudu). Podobnie seed 1337 P2 egipt 10 vs grecy 5 (T25). Dowód: moja odtworzona tabela (T25: P3 wzrost% 22,5 vs 9; P2 1337 pop 10 vs 5). Przypisanie ilościowe „limit vs era" jest hipotezą, nie ustaleniem (Operator sam pisze NIE_ZMIERZONO, ale w tekście wniosku sformułował to jako zgodność).
2. [Brak odczytu cywilizacji właściciela] Dispatch wymagał cywilizacji właściciela każdego CS (z haka lub dumpu). Operator wywnioskował ją z nazw miast. Dump nie zawiera `civ`; nie dodano odczytu `?civTest=1` ani nowego przebiegu. Pośredni dowód (nazwy + zgodność wzrostProcent z premią) jest mocny, ale kryterium „z cywilizacją właściciela" spełnione tylko pośrednio.
3. [Brak tabeli tura po turze] Dispatch: „tura po turze". Raport podaje próbki co 5 tur i tylko populację; brak poziomu racji, wieku miasta, pól/terenu w zasięgu, Spichlerza, Szczęścia, tempa wzrostu per miasto (dane `wzrostProcent`, `poziomRacji` są w JSON-ach, więc dało się je podać bez nowego Chromium).
4. [(b) pola/teren — wykluczone „konstrukcją"] Identyczna pozycja startowa nie wyklucza różnic w polach w T10–T30 (zasięg miast, nakładanie się, otoczenie gracza). Operator przyznaje NIE_ZMIERZONO, a jednocześnie w nagłówku sekcji pisze „NIE (wykluczone)". Niespójność werdyktu z dowodem.
5. [(d) losowość — wniosek z dwóch seedów] Dispatch: powtórz wariant 3× z różnym RNG. Niewykonane. Wniosek „mała" oparty na porównaniu dwóch RÓŻNYCH map (seed 4242 vs 1337) jest nieważny jako miara rozrzutu RNG przy tej samej mapie. Poprawny element: poprzedni FC potwierdził determinizm (0 różnic w T30 przy powtórzeniu), co raczej wyklucza (d), ale Operator nie przytoczył tego jako dowodu.
6. [Poziom pomiarów] Główne tabele pochodzą z runów z `kosztJednostekPace: niski`, bez barbarzyńców/kultury trudnych i 14 typów (ustawienia nie są podane w raporcie; sekcja nazwana „wariant domyślny"). Zasada właściciela: pomiar na maksimum. Runy max istnieją, ale tylko 20 tur i tylko seed 4242; różnica sumy CS = +2 (7→18 vs 16). Raport nie mówi jawnie, które ustawienia obejmują tabele główne.
7. [Imprecyzja cytatu kodu] „~l. 21356" w raporcie to ścieżka mapy dla gracza (`ownerCivMap.set(me, …)`), nie CS; ścieżka CS to main.ts:44212–44217 → :45962. Wniosek się nie zmienia.
8. [Brak nowego przebiegu Chromium] Kryterium binarne dopuszcza „analiza JSON"; jest spełnione (JSON zweryfikowane powyżej), ale Operator nie wykonał żadnego własnego uruchomienia i nie dodał evidence/ do katalogu tematu — ślad dowodowy tematu to tylko odwołanie do plików innej gałęzi/tematu.

## Ocena
Przyczyna główna (a) trafna i zweryfikowana; (b), (c), (d) rozstrzygnięte słabo (b/d przez założenie), rozbicie era vs limit oraz skoki w pojedynczych miastach bez wyjaśnienia. Rekomendacja Evaluatora (bez werdyktu końcowego): runda 2 z eksperymentem rozdzielającym i tabelą tura po turze z `wzrostProcent`/racją/budynkami (patrz zarzuty 1, 3, 4) albo przyjęcie jako PASS-WITH-NOTES z jawną listą NIE_ZMIERZONO, jeśli decyzja właściciela (ABC o dziedziczeniu premii) nie zależy od rozbicia.

## BLOKADY
Brak (nie uruchamiano Chromium/npm; temat bez zmian kodu).

## RUNDY
1/5. Ostatni werdykt Operatora: PASS-WITH-NOTES.

## NASTĘPNY KROK
Obrona (Haiku) względem zarzutów 1–8, następnie Final Control.

DEPLOY/PUSH: NIE WYKONANO
