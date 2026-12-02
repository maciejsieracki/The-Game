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

## Ponowna ocena fixture po publikacji FALA949 (2026-12-02)

**Werdykt: BLOCK — FALA949 i obecny fixture nie pozwalają na dopasowany pomiar gracz/AI bez rozszerzenia read-only haka.** Nie uruchomiono symulacji, bo preflight ujawnił brak wymaganych danych; nie używano ani nie zapisywano save użytkownika.

- Publikacja FALA949: `a063997827f7bed2082529a408fa369f571c8442`; raport publikacji wskazuje źródłowy commit bundla `c43bb3b279115395fd41adaa9c7f0f7174e213a2`. Wydany bundle `/dev/shm/robocza949.OG7QXssU/gra-robocza/Gra-ROBOCZA.html`: 15,060,830 B, SHA-256 `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1`; weryfikator opublikowanego pakietu zwrócił `VERIFY OK`.
- Fixture z pomiaru ekonomii (`gra/tools/ai-economy-measure-run.cjs`, `?civTest=1`, opcjonalnie `--player-ai 1`) robi świeżą grę, więc nie wymaga zapisu użytkownika. JSONL i `__aiEconomyMeasure.metrics()` ujawniają jednak metryki **zagregowane per właściciel**: sumę populacji/miast, Pracę, koszty upkeepu i część HUD. Nauka i jej tempo są w tym odczycie tylko dla gracza; AI dostaje `null`.
- Hak `humanCities()` udostępnia populację miast ludzkiego właściciela, lecz nie symetryczny odczyt miast AI. Nie zwraca per-miasto Pracy, populacji z przyrostem, technologii/turnu odblokowania ani warstw ulepszeń z turą/kosztem. Wiersz `owners` nie wiąże populacji z ID miast. `--player-ai 1` steruje graczem ścieżką AI, ale nie tworzy pary porównywalnych miast; zwykła gra seedowana ma wiele niepasujących startów, civów i trudności. Zapisane wcześniejsze przebiegi to także agregaty, nie fixture z ustalonymi parami.
- Wydanie FALA949 deklaruje tempa wzrostu 50/100/150% i zachowanie ustawienia w nowych/istniejących zapisach. To zmienia dostępne ustawienie, ale nie dostarcza brakującej obserwowalności per miasto ani parowania. Nie stanowi samo w sobie pomiaru przewagi.

**Minimalny warunek wznowienia:** dodać testowy, tylko-odczytowy snapshot na koniec każdej tury dla miast obu stron z niezmiennym `cityId`/ownerem: faktyczna populacja i przyrost, Praca (stan/przychód/koszty/wydatki), Nauka i technologie z turą ukończenia, oraz typ/miasto/tura/koszt każdego ulepszenia (w tym irygacji). Dostarczyć deterministyczny fixture bez save użytkownika, który tworzy dopasowaną parę miast i ustala seed, cywilizację, teren, epokę, trudność oraz tempa/ustawienia obu stron. Dopiero wtedy powtórzyć równoległy przebieg w tym samym pakiecie FALA949.

**Kontrole:** odczytano raport i manifest pakietu FALA949, `verify.log` (`VERIFY OK`), istniejący runner/hak oraz schemat JSONL w poprzednim pomiarze. Brak zmian w grze i danych gry; brak uruchomionych testów lub live-run; brak push. Id kolejki `6c3a6225` nie jest dostępny jako obiekt Git w checkoutach `/workspace/The-Game` ani `work/ai-development-growth-audit`, więc zweryfikowano zakres na podstawie dyspozycji przekazanej operatorowi i opublikowanych artefaktów.

## Próba odzyskania pomiaru na lokalnym buildzie (2026-12-02)

**Werdykt pozostaje BLOCK dla przyczynowego porównania gracz/AI.** Udało się odzyskać per-tura odczyt odtwarzający populację po stałym `cityId`, pulę Pracy, pulę Nauki/technologie i stan irygacji. Kontrolowana, dopasowana para nie została znaleziona w bieżącym fixture seed 4242; poniżej opisano dokładną blokadę po realnej próbie.

- Izolowana kopia `/dev/shm/growth-audit-test` jest sparse detached worktree z commita źródła FALA949 `c43bb3b279115395fd41adaa9c7f0f7174e213a2`. W kopii dodano wyłącznie read-only `growthWorkAuditSnapshot()` do haka `?civTest=1` oraz runnerowi per-tura zapis `growthAudit` i już istniejących komunikatów silnika o ukończeniu techu/kosztach ulepszeń. Patch zachowano w `evidence/fala949-probe/local-diagnostic.patch` (SHA-256 `be7b1f026008e4cbf04c2c02955821c5bce4888f37e7e76e9598db03dd7c6d27`). Żaden plik źródła/pakietu w głównym checkoutie gry ani wydany bundle FALA949 nie został zmieniony.
- TypeScript `tsc --noEmit`: PASS. Build Vite 5.4.21, 1090 modułów: PASS. Lokalny diagnostyczny `index.html` SHA-256 `14f5f824ec8e11ad05bd5539212e88368d2a0e4f45f440e11be7b6ac9140c372`. Headless Chrome blokuje `file://` z `ERR_BLOCKED_BY_ADMINISTRATOR`; po zmianie adresu w tymczasowym runnerze na HTTP loopback `127.0.0.1` realny przebieg świeżej gry przeszedł do tury 5 bez blokady tury.
- Uruchomiono seed 4242, normalna nowa gra, `--player-ai 1`, cztery rzeczywiste przejścia t2–t5; bez użytkownikowego save. Summary: `endTurn=5`, `stop=null`, `wallSec=15`, `gateActiveTurns=0`, `bypassApplied=0`. Dane: `evidence/fala949-probe/seed4242-t2-5.jsonl.gz` (SHA-256 `96981e711a673577d9191e71bb961e81373cea268665e9e6a25978f5dc9c03e9`), summary i log zdarzeń obok.
- Na turach 2–5 było 42 miast (gracz + 41 AI), wszystkie miały populację 1 i zero budynków. Populacja gracza (`city0`) ani AI nie wzrosła; wspólne tempo odczytano jako `wysoki`. Irygacja pozostawała 0; `Gospodarka wodna` była już wśród 12 odblokowanych techów startowych, nie odnotowano ukończenia kolejnej technologii ani zakupu ulepszenia. Koszty auto-ulepszeń i upkeepu Pracy w odczytanych wierszach wynosiły 0. To jest rzeczywisty wynik krótkiego rozruchu, nie dowód braku wzrostu/irygacji w dalszej grze.

| Tura | Gracz: miasto/populacja, pula Pracy, tempo Pracy, Nauka | AI owner 2: miasto/populacja, pula Pracy, Nauka | Badanie gracza / AI | Irygacje |
|---:|---|---|---|---:|
| 2 | `city0` / 1, Praca 7 (+7), Nauka 5 | `city4` / 1, Praca 4, Nauka 6 | Jeździectwo / Wojskowość | 0 |
| 3 | `city0` / 1, Praca 14 (+7), Nauka 10 | `city4` / 1, Praca 8, Nauka 12 | Jeździectwo / Wojskowość | 0 |
| 4 | `city0` / 1, Praca 21 (+3), Nauka 15 | `city4` / 1, Praca 12, Nauka 18 | Jeździectwo / Wojskowość | 0 |
| 5 | `city0` / 1, Praca 24 (+3), Nauka 20 | `city4` / 1, Praca 16, Nauka 24 | Jeździectwo / Wojskowość | 0 |

Owner AI 1 (`city3`) miał w tym samym czasie pulę Pracy `3.3, 6.6, 8.8, 11` i pulę Nauki `59, 68, 76.2, 84.4`; jego cel badawczy również brzmiał Wojskowość. `ownerLastPracaRate()` dla AI zwracał w tym pomiarze stale 0, więc przychód AI odtworzono tylko jako różnicę kolejnych odczytów puli. Początkowa różnica zasobów/tempa badań jest dodatkowym konfunderem, którego nie wolno interpretować jako przewagi AI bez fixture'u.

**Dlaczego fixture nie jest dopasowany:** jedynym najbliższym kandydatem dla `city0` było `city4` (AI owner 2): oba miasta mają populację 1, zero budynków oraz ten sam wielozbiór 7 typów terenu i nakładek. Po najlepszym obrocie heksów zgadza się jednak tylko 5/7 pozycji teren+nakładka; zgodność rzek na tych samych pozycjach wynosi 0/7, pełne dopasowanie pierścienia nie występuje dla żadnego z 41 miast AI. Ponadto w t2 pula Pracy wynosiła 7 vs 4, a pula Nauki 5 vs 6; badania były inne. `--player-ai` steruje decyzjami gracza, ale nie normalizuje startowej ekonomii, badań, trudności/cywilizacji ani terenu. Wznowienie tury i dodatkowy punkt odczytu nie naprawią tej różnicy.

**Minimalny warunek dalszego pomiaru:** lokalny runner i hook są już gotowe jako prototyp odczytu. Do dopasowanego pomiaru potrzebny jest lokalny testowy setup tworzący parę miast w takim samym odtworzonym stanie (ten sam wzór yieldów/pracy, populacja i bufor żywności, budynki, tech/research progress oraz właścicielska trudność/bonusy), albo równoważne dwa świeże przebiegi z identycznym snapshotem startowym i zamianą ownera. Następny krok to dodać taki fixture-builder wyłącznie w lokalnym `?civTest=1` buildzie i zmierzyć obie strony co najmniej do pierwszej populacji/zakupu/irygacji. Bez tego raportowane różnice pozostają nieprzypisane przyczynowo.

**Testy i zakres:** brak testów produktu i brak zmian balansu; `tsc`, build i krótki live-run były wymagane do sprawdzenia lokalnego punktu diagnostycznego. Pierwsza próba runnera na `file://` nie przeszła z powodu polityki Chrome, loopback HTTP odblokował identyczny lokalny build. Brak publikacji/push.

## Operator: wznowienie crossoverów (FALA949)

Nie ponawiano istniejących przebiegów t1–t5. Na ich bazie wykonano jeden dłuższy control i jeden dłuższy swapped, oba od nowej gry do t25, seed 4242. Pełne polecenia, stan t1, skompresowany JSONL i logi są w `evidence/fala949-probe/crossover-long/README.md`.

Warunki t1 obu prób zgadzają się we wszystkich stanach poza oczekiwanym ownerem `city0`/`city12`; ich neighborhoods są stałe w obu przebiegach. Civ `rzymianie`, tempo wzrostu `wysoki`, trudność normalna, `player-ai autopilot=true`; zamiana ownera nie zmienia ról w kierunku prawdziwego, ręcznie sterowanego gracza. Summary obu przebiegów: tura 25, bez zatrzymania. Oba miały też po jednym wspólnym dosypaniu 200 Gold/200 Food na t23 (`bypassApplied=1`), więc późniejszy przebieg obejmuje tę samą interwencję zasobów.

W t25 control ma `city0` (owner 0) populacji 1 i `city12` (owner 10) populacji 7. Po zamianie: `city0` (owner 10) ma populację 9, a `city12` (owner 0) ma populację 1. Te dwie lokacje pokazują wzrost po stronie AI ownera w obu alokacjach, czego t2–5 nie mogły wykazać. Jednocześnie nie kupiono/nie umieszczono irygacji (`irrigation=[]` w każdym odczycie), a `Gospodarka wodna` pozostawała tech startowym bez nowego ukończenia. Dłuższy przebieg sensownie ujawnia różnicę wzrostu w tym syntetycznym crossoverze, ale nie zamyka pytania o irygację ani przyczynę zgłoszonej sesji użytkownika.

**Werdykt Operatora pozostaje BLOCK dla pierwotnej atrybucji przyczynowej.** Pojedyncza para miast, sterowanie AI po obu stronach oraz wspólny grant na t23 nie odtwarzają ludzkiej gry ani nie rozstrzygają, czy bramka tech/koszt, Praca, ustawienia czy historia sesji powodują obserwację. Potrzebny jest fixture ukierunkowany na irygację lub rzeczywisty save/seed użytkownika z metrykami per tura. Prób nie należy przedłużać w tej samej konfiguracji: osiągnęły t25 bez irygacji, a dłuższy horyzont nie usunie ograniczeń projektu eksperymentu.

## Późniejsze uzupełnienie: kontrolowany pomiar helperów

Po weryfikacji Evaluatora dodano osobny, test-only fixture na helperach produkcyjnych. Rozdziela rachunek racji/wzrostu od decyzji pickera o irygacji i porównuje dokładnie ten sam stan przed/po tech gate przy puli 200 oraz kontrolę budżetu poniżej kosztu. Warunki, wynik, SHA i komenda: `30-controlled-measurement.md` oraz `evidence/controlled-fixture/README.md`. To nowy wąski dowód mechanizmu, nie zmiana crossoverów ani dowód atrybucji oryginalnej sesji; pierwotny werdykt BLOCK pozostaje.
