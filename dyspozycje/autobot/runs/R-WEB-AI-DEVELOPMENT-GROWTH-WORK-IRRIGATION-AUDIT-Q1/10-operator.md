STATUS: BLOCK-WITH-CODE-FINDINGS
DOMAIN: GAME — audyt, bez zmian produktu ani balansu
TEMAT: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1
RUN: etap 3/11

## Baza i zakres

Dyspozycję oraz reguły Git odczytano z SHA kolejki `0e445a9b7afe126d7f34b85c82228783c66acfd7` (rodzic: Final Control `3685e11821991dc24c1ce6707c56cfaf58df47bc`). Zgodnie z `dyspozycje/autobot/REGULY-GIT-DWA-AGENTY.md` wykonano `git fetch origin`; świeża baza `origin/main`: `b6e86da1de42c81195bbaddede6d403653ea1f42`. Osobna gałąź: `codex/ai-development-growth-irrigation-audit-q1`.

Przeczytano istniejącą próbę `7982c886736db50890c891689339601749bb80f6` i Final Control `3685e11821991dc24c1ce6707c56cfaf58df47bc`. Nie odtwarzano agregatowej obserwacji populacji ani nie uruchamiano ról AI.

## Odczyt wcześniejszych dowodów

`7982c886` zapisuje 25 zakończonych przejść (tury 1–26), seed 4242, Mapa Mała, epoka Kamienia, trudność normalna, Kultura/Religia gracza trudna, AI łatwa. Na turze 26 agregat Egiptu AI wynosi 7 miast, średnia 8,429, maksimum 10; Grecja AI: 9 miast, średnia 6,333, maksimum 9. To różne położenia i zmieniająca się kohorta; surowy stdout nie został zachowany, a kolejna tura przekroczyła limit 30 s. Nie ma stałych ID miast, stanów Pracy/Nauki, racji, buforów wzrostu, technologii z datą nabycia ani historii budowy ulepszeń. Próba FALA948 zakończyła się przed grywalną mapą.

Final Control `3685e118` akceptuje jedynie ograniczoną obserwację FALA947, jawnie odrzuca związek przyczynowy i zaleca nie powtarzać tej samej agregacji. Pierwotnego zapisu/seedu do porównania nie ma w dowodach. Dlatego nie da się ustalić pierwszej rozbieżności dla zgłoszonej rozgrywki ani przypisać jej Egiptowi, AI, Pracy, badaniom lub irygacji.

## Porównanie aktywnych ścieżek kodu

1. **Tempo wzrostu z kreatora jest obecnie nieużywane.** `main.ts` przekazuje `player.wzrostLudnosciPace` do parametru `advanceCityEconomy` (`gra/src/main.ts:44269–44274`; parametr `gra/src/game/turn-economy.ts:2634–2649`). W `turn-economy.ts` nazwa występuje tylko w deklaracji parametru; `applyGrowthThresholdPace()` nie ma wywołań w `gra/src`. Faktyczny wzrost wykonywany jest później przez `applyPostCentralPopulationGrowth()` (`main.ts:45920+`), bez tego ustawienia. W efekcie opcje Wysoki/Normalny/Wolny nie sterują tą aktywną ścieżką. To błąd wspólny dla gracza i AI, więc może wpływać na poziom populacji, ale sam nie wyjaśnia przewagi AI względem gracza.

2. **AI ma pełny budżet auto-ulepszeń z zakumulowanej puli Pracy.** Nowa polityka AI ustawia `pracaAutoPercent=100` (`gra/src/game/cities.ts:222,314–320`); silnik wylicza cap od bieżącej skumulowanej puli i przekazuje go do `decideAITurn` (`gra/src/main.ts:46042–46052,47152–47160`). Planista AI może więc wydawać zgromadzoną pulę na wiele ulepszeń, z bramką minimalnego salda. To różni się od domyślnych 33% polityki ulepszeń gracza (gracz może zmienić suwak). Nie jest to darmowa ścieżka: wybór sprawdza nauczoną technologię i budżet, a wykonanie ponownie sprawdza technologię, koszt według epoki właściciela, zasób Pracy i własność terytorium; następnie odejmuje koszt (`gra/src/game/ai.ts:3035–3070`; `gra/src/main.ts:49211–49216,49276–49289`; picker `auto-improvements.ts:2250–2254`). Dane z próby nie pokazują, ile AI wydało ani ile zostało w puli.

3. **Ulepszenia irygacyjne mają legalną ścieżkę badań.** Irygacja w `terrain-improvements.json` jest epoki 2, koszt bazowy 30 Pracy, bonus +5 Żywności, wymaga technologii „Irygacja” (`gra/data/terrain-improvements.json:29–35`). `improvement-tech.ts` mapuje tę nazwę na „Gospodarka wodna”; ta technologia jest w epoce Kamienia i wymaga Rolnictwa (`gra/src/game/improvement-tech.ts:18–25,135–149`; `gra/data/tech.json:138–143`). AI bankuje swoją naukę, a `runAiResearchForOwner()` wykonuje zwykły `researchStep` z bramką technologii (`gra/src/main.ts:44932–44940,40304–40356`). Major AI może otrzymywać dodatkową Nauki/turę zależnie od trudności (`main.ts:10344–10348`). Zatem AI może poprawnie odblokować Gospodarkę wodną przed graczem; sam wcześniejszy widok irygacji nie dowodzi obejścia bramki. Brak danych o rzeczywistym poziomie trudności i turach badań nie pozwala stwierdzić, czy tak było w zgłoszonej sesji.

4. **Upkeep ulepszeń ma rozjazd kod–opis danych.** `RESOURCE_UPKEEP_IMPROVEMENT_KEYS` obejmuje wszystkie trwałe klucze ulepszeń poza wycinką (`gra/src/game/terrain-improvements.ts:679–681`). `computePracaUpkeepByOwner()` nalicza każdą taką warstwę po aktualnym właścicielu terytorium, z bazą parametru `ulepszenie_surowcowe_upkeep_praca=1` i mnożnikiem epoki ulepszenia ×1/×2/×4 (`gra/src/game/turn-economy.ts:1022–1063`; mnożniki `terrain-improvements.ts:136–158`). Dla irygacji (epoka 2) aktywny kod oznacza 2 Pracy/turę. Tymczasem opis tego parametru w `gra/data/econ-params.json:299–304` twierdzi, że żywnościowe ulepszenia, w tym irygacja, oraz infrastruktura są zwolnione. Opis nie odpowiada obecnemu kodowi. Nie można policzyć wpływu rozjazdu bez historii liczby ulepszeń i salda Pracy.

5. **Proweniencja jest niewystarczająca w zapisie.** `improvementOwnerByHex` przechowuje i zapisuje ownera warstwy ulepszenia (`gra/src/main.ts:17375–17387`), ale nie turę budowy ani źródło (automat, ręczna komenda, start/transfer). Do upkeepu używany jest aktualny owner heksu w `territoryOwnerAt`, nie rejestr ownera ulepszenia (`turn-economy.ts:1045–1061`). W chwili wykonania AI wypisuje w konsoli typ i współrzędne ulepszenia oraz koszt (`main.ts:49280–49289`), ale ten surowy log nie jest w zapisanej próbie. Z obecnego save'u nie da się odtworzyć pierwszej irygacji i przypisać jej tury, badania oraz płatnika.

## Werdykt, testy i blokady

W kodzie potwierdzono jeden aktywny błąd opcji wzrostu wspólny dla ownerów, dużą i legalną pulę AI na ulepszenia, legalne wcześniejsze badanie wspierane bonusem trudności oraz rozjazd opisu upkeepu względem implementacji. Nie znaleziono w przeglądanych ścieżkach obejścia bramki tech/kosztu AI dla irygacji. Żadne z tych ustaleń nie dowodzi przyczyny obserwacji Egiptu; brak pomiaru gracza, kohort dopasowanych miast, tura-po-turze Pracy/Nauki i historii irygacji blokuje atrybucję.

**Testy:** nie uruchamiano (audyt statyczny; brak zmian w kodzie/ danych produktu). **Zmiany balansu:** brak. **Push:** brak.

**Status końcowy etapu: BLOCK** — dalsza weryfikacja przyczynowa wymaga pierwotnego save/seedu z wersją gry albo nowej kontrolowanej próby z dopasowanymi stałymi ID miast i dziennikiem każdej tury dla Pracy, Nauki, technologii, ulepszeń, racji i faktycznej populacji. Nie należy ponawiać agregatowej próby FALA947.
