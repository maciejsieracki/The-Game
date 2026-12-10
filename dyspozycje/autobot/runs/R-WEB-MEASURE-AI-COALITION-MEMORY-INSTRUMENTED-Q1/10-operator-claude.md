STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ w repo)
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: ustalić, czy koalicja AI przeciw graczowi-liderowi jest ŻYWA (zawiązuje się w sensownych warunkach) czy MARTWA, z tabelą powodów nieutworzenia; round-trip zapisu; pamięć wspólnej wojny.
RUNDA: 3/5 (Operator SONNET — uzasadnienie w dodatku orkiestratora: dwie rundy Haiku bez kompletnego pomiaru)
BAZA KODU: origin/main 886a4736a (FALA 990). Kopia instrumentowana poza repo: /home/user/vb-meas-src2 (git archive 886a4736a + patch-diplo-hook + instrument-v2.patch), bundle: /home/user/vb-meas-inst2.

## WERDYKT

**Koalicja jest ŻYWA mechanicznie, ale w grze AUTO z pasywnym graczem NIGDY się nie zawiązuje — i nie z powodu błędu, tylko z powodu dwóch warunków, które w zwykłej partii nie zachodzą jednocześnie: (a) gracz musi być >=1,2x silniejszy militarnie od KAŻDEJ AI, (b) co najmniej 2 AI muszą mieć Zaufanie do gracza <=0 i brak umów z graczem.**

Kiedy oba warunki są spełnione (scenariusz lidera), cały łańcuch działa na obu zmierzonych ziarnach: utworzenie w t30 → ostrzeżenie w dzienniku gracza w t37 (3 tury przed wojną) → pierwsza wojna koalicyjna dokładnie w t40 → rozpad. Nie znaleziono warunku "martwego" (niemożliwego do spełnienia). Znaleziono natomiast dwa twarde hamulce skuteczności (patrz „Co blokuje") — kandydaci do decyzji produktowej, nie błędy.

## TABELA POWODÓW NIEUTWORZENIA (wszystkie zmierzone przebiegi, wiersz = tura z tickiem koalicji; Trudny, 8 cywilizacji, dyplomacja wojen „trudna")

| Przebieg | Tur | lider (a) | brak_uczestnikow (b) | suma_sil (c) | ok (utworzona/trwa) | Maks. AI z Zaufaniem<=0 | Maks. stosunek gracz/najsilniejsza AI |
|---|---|---|---|---|---|---|---|
| PASYWNY s4242 t100 (r2, dane/seed4242) | 99 | 99 | 0 | 0 | 0 | 0 (Zaufanie AI 3–25, rośnie) | 0,02–0,12 (gracz 122,5 pkt vs AI 1000–5000+) |
| LIDER, zaufanie NATURALNE s4242 (boost 300 Wojowników t28) | 69 | 28 | 41 | 0 | 0 | 1 (t41, w wojnie) | 4,88 |
| LIDER + Zaufanie 0 u 7 AI od t30, s4242 (v1) | 59 | 26 | 2 | 18 | 13 | 7 | 4,95 |
| to samo, s4242 (powtórka z logiem bramek i round-trip) | 59 | 26 | 2 | 18 | 13 | 7 | 4,95 |
| LIDER + Zaufanie 0, s7 | 59 | 26 | 2 | 15 | 16 | 7 | 3,50 |
| LIDER, 100 klonów zamiast 300 (s4242, 45 tur, dane/lider-s4242-n100) | 44 | 42 | 2 (t45) | 0 | 0 | 1 | 1,28 maks. (t28–t44 poniżej 1,2: za mało siły) |

Wnioski z tabeli:
- Pasywny gracz: powód zawsze „lider" (gracz ma ~100–120 pkt siły; najsłabsza AI 1000+). Warunek (a) nie jest spełniany nigdy.
- Gdy gracz jest liderem (t28+ przy 300 klonach Wojownika, ratio 2,8–4,9), ale Zaufanie naturalne: powód „brak_uczestnikow" w 41/41 tur lidera. Zaufanie AI do gracza w partii AUTO = 3…25 (dodatnie, rosnące +0,2/turę w niektórych parach); w całej partii tylko JEDNA AI (id 10) zeszła do 0 od t41, i to w wojnie z graczem. Minimum uczestników = 2 → warunek (b) nie spełniany.
- Zaufanie 0 u wszystkich AI + gracz lider: koalicja powstaje w tym samym ticku (t30). Warunek (c) (suma sił uczestników > 80% siły gracza) spełniony przy P≈1,3–1,35x najsilniejsza AI (stosunek sumy top-3 do gracza 1,2–1,6); przy P >> AI (ratio 3,8–4,9) staje się zbędny dla utworzenia ale ZABIJA trwającą koalicję (patrz niżej).

## SCENARIUSZ LIDERA (jak go zbudowano; maksimum ustawień)

Ustawienia (readback z `__settingsLive` w summary.json): difficulty = hard (Trudny = maksimum), diplomacyWarLevel = trudna (maksimum; hak startGame w KOPII bundla poprawiony patch-diplo-hook.cjs — w repo hak ignoruje to pole), 8 właścicieli (gracz + 7 AI = maksimum kreatora dla Standardowej mapy w epoce Brązu), mapa Standardowa, epoka startowa Brąz (limit uczestników koalicji = 3). Koszty jednostek = „normalny" (NIE maksymalne „wysoki"): NIE ZMIERZONO na „wysoki" — nie wpływa na warunki koalicji (siła, Zaufanie, relacje), a skarbiec i spichlerz gracza są w scenariuszu nadpisywane na 1e6 co turę.
Sztuczne elementy scenariusza (hooki tylko w kopii, civTest): (1) od t27 doklejanie klonów najlepszej jednostki bojowej gracza (`__nnsMeasureDebug.spawnAiUnits(0,n)`, 67,5 pkt siły na klona) tak, by siła gracza >= 1,28–1,35x najsilniejsza AI; (2) skarbiec/spichlerz gracza 1e6 co turę; (3) od t30 co turę Zaufanie 7 AI -> gracz = 0 (hak `__coalMeasure.setTrust`). Bez (3) koalicja nie powstaje (patrz wyżej).

### Przebieg zdarzeń (identyczny w obu uruchomieniach s4242; s7 analogiczny)

s4242: t30 utworzona [Celtowie13, Zulusi19, Sumerowie16], turaWojny=40, turaOstrzezenia=37 · t37 ostrzeżenie w dzienniku gracza: „Koalicja przeciw tobie: Celtowie, Zulusi, Sumerowie — grozi wojna za 3 tur" · t40 uczestnik 19 wypadł (para 13–19 w wojnie AI↔AI — pairOk=false; pole `czlonkowiePrev` w logu), Sumerowie(16) wypowiedzieli wojnę („Koalicja przeciw liderowi", dziennik), Celtowie(13) ZABLOKOWANI · t41–t42 Celtowie nadal zablokowani · t43 rozpad (powód suma_sil: siła Celtów spadła 18 515 -> 1 930, suma uczestników 0,71 < 0,8 siły gracza).
s7: t30 utworzona [Zulusi1, Inkowie4, Chińczycy19] · t37 ostrzeżenie · t40 wojnę wypowiedzieli Chińczycy(19); Zulusi(1) i Inkowie(4) zablokowani przez bramkę wojen · t46 rozpad (suma_sil: 0,722 < 0,8; gracz 19 110 vs uczestnicy ~4–6k).

## CO BLOKUJE (plik:linia, dla bazy 886a4736a)

1. **Zaufanie <=0 + zerowe umowy** — `gra/src/game/diplomacy-coalition.ts:79-80` (`isCoalitionCandidate`). W AUTO Zaufanie AI→gracz jest dodatnie (3–25), więc nikt nie kwalifikuje się; minimum 2 uczestników (`params.minUczestnikow`, data/diplomacy-coalition-params.json).
2. **Lider >=1,2x KAŻDEJ AI** — `diplomacy-coalition.ts:84-97` (`playerIsClearLeader`), wejście `playerSila` = **minimum** po parach (`main.ts:12892`), siły AI z `diploMilitarySideOf`. Pasywny gracz ma ~120 pkt vs AI 1000–10 000+ (AI rośnie do ~16–18k w t40 u najsilniejszej).
3. **Limit 1 wojny naturalnej na cywilizację blokuje WYPOWIEDZENIE przez uczestników** — `main.ts:12830` (`diploCrisisWarGateBlocked` → `warLimitAllowsDeclaration`, `main.ts:27118`), wartość `maxWojenNaturalnych = 1` w `gra/data/diplomacy-war-limit-params.json`. Zmierzone na s7 (pole gateDetail w decl.jsonl): `limitNaturalnych_dopuszcza:false`, `evaluateInterCivWarGate:'ok'` (R1/R2 NIE blokują; tura>=40, epoka 2), uczestnicy 1 i 4 mieli już po 1–3 aktywne wojny z innymi AI → w t40–t45 wypowiedział tylko 1 z 3 członków koalicji. Na s4242 ten sam komunikat „bramka_wojen_R1_R2_limit" dla Celtów (szczegóły gateDetail tylko na s7 — NIE ZMIERZONO osobno dla s4242).
4. **Warunek (c) zabija trwającą koalicję, gdy gracz jest zbyt silny** — `diplomacy-coalition.ts:282-284`. Po wybuchu wojen AI traci armie, stosunek siły rośnie do 3,8–4,95 i koalicja rozpada się po 3–6 turach od pierwszej wojny (s4242 t43, s7 t46) mimo że większość uczestników nigdy nie zdążyła wypowiedzieć wojny.
5. `pairOk` (para uczestników w wojnie) wyrzuca członka z koalicji (s4242 t40: Zulusi, wojna 13–19).

## WARUNKI (a)–(h) — stan potwierdzony na żywo

(a) lider wg przewagi 'A' (>=20%) nad każdą AI — działa (`lider:true` w 33 turach scenariusza). (b) zerowe Zaufanie+brak umów — działa po ustawieniu; naturalnie NIE zachodzi. (c) suma >80% — działa, patrz uwaga o zbyt silnym liderze. (d) poziomy Normalny/Trudny — `poziomOk:true` (Trudny). Poziom Łatwy NIE ZMIERZONO. (e) limit uczestników epoki: Brąz = 3 uczestników (zgodne). (f) automatyczny sojusz koalicyjny — NIE zmierzono wystąpienia sojuszy (pary uczestników były w wojnach AI↔AI lub limit sojuszy AI; brak logu wpisów treaty). (g) ostrzeżenie 3 tury przed wojną — ZMIERZONE (t37 dla wojny t40). (h) rozpad — ZMIERZONY (suma_sil), rozpad z powodu pokoju z graczem NIE ZMIERZONO.

## ROUND-TRIP ZAPISU (quickSave → wyzerowanie stanu → loadSlot → porównanie JSON)

| Ziarno | Tura | Stan koalicji przed | po wczytaniu | Pamięć wspólnej wojny |
|---|---|---|---|---|
| s4242 | t38 (ostrzeżenie wyświetlone, wojna za 2 tury) | [13,19,16], ostrzezono=true | IDENTYCZNY | pusta=pusta |
| s4242 | t41 (trwa wojna koalicyjna, wypowiedzieli=[16]) | [13,16] | IDENTYCZNY | pusta=pusta |
| s4242 | t52 (koalicja już rozpadnięta) | null | null | 4 wpisy przed = 4 wpisy po, JSON identyczny |
| s7 | t38, t41 | [1,4,19], t41 wypowiedzieli=[19] | IDENTYCZNY | pusta=pusta |

Przed wczytaniem stan był celowo zerowany (koalicja=null, pamięć={}), więc zgodność dowodzi, że wczytanie PRZYWRACA stan z zapisu, a nie że nic nie zmieniono. NIE ZMIERZONO: zapis, w którym jednocześnie trwa koalicja I pamięć wspólnej wojny jest niepusta (w żadnym przebiegu te dwa stany nie nakładały się).

## PAMIĘĆ WSPÓLNEJ WOJNY (ALLY2)

Wpisy powstają i zanikają: s4242 t52: `{"1-4":{endTurn:50,applied:19},"4-7":{endTurn:50,applied:19},"10-16":{endTurn:50,applied:19},"16-19":{endTurn:52,applied:19},"7-13":{endTurn:56,applied:20}}` — premia +20 Zaufania z zanikiem (applied rośnie ~19–20) udokumentowana w polu `memoria` KAŻDEGO wiersza coaldbg.jsonl. Maks. 5 wpisów jednocześnie (oba ziarna). Zerowanie Zaufania w scenariuszu dotyczyło wyłącznie par AI↔gracz; wpisy pamięci dotyczą par AI↔AI i powstawały niezależnie od niego.

## Dla orkiestratora (kandydaci do pytania ABC — decyzje produktowe, nie moje)

1. Czy koalicja ma być osiągalna w zwykłej partii? Dziś wymaga jednocześnie lidera 1,2x i zerowego Zaufania u 2 AI — w partii AUTO nie zachodzi nigdy (0/100 tur pasywnie; 0/41 tur lidera przy naturalnym Zaufaniu).
2. Limit 1 wojny naturalnej na cywilizację powoduje, że z 3 uczestników koalicji wojnę graczowi wypowiada zwykle tylko 1 (zmierzone: s4242 1 z 2, s7 1 z 3 w t40–t45).
3. Warunek (c) rozwiązuje koalicję po utracie armii przez AI — czy tak ma być (koalicja ma żyć, dopóki wojna trwa)?

## NIE ZMIERZONO (jawnie)

Poziom Normalny/Łatwy; koszty jednostek „wysoki"; pokój/rozejm jako przyczyna rozpadu; (f) wystąpienie automatycznych sojuszy koalicyjnych; zapis z jednoczesnym niepustym stanem koalicji i pamięci; gateDetail dla s4242 (tylko s7); partie 100-turowe w scenariuszu lidera (60 tur wystarcza do t43/t46 rozpadu); efekt gry bez haka zerowego Zaufania inny niż 41 tur lidera przy naturalnym Zaufaniu na s4242 (s7 w wariancie naturalnym NIE uruchomiono).

## ZMIANY/COMMIT
Wyłącznie `dyspozycje/autobot/runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/` (pomiar/instrument-v2.patch, run-coal.cjs, agg-coal-v2.cjs, live-harness-endturn.cjs, patch-diplo-hook.cjs, dane/*, ten raport). Brak zmian w gra/. Patch v2 sprawdzony: `git apply` na 886a4736a po patch-diplo-hook daje plik IDENTYCZNY z zbudowanym bundlem.
Uruchomienie: `node run-coal.cjs --dist <bundle> --profile <p> --out <o> --seed 4242 --turns 60 --difficulty trudny --civ-types 8 --diplo trudna --endturn-helper 1 --boost-turn 28 --boost-n 5 --ratio-target 1.35 --ratio-min 1.28 --trust-zero-from 30 --trust-zero-n 7 --roundtrip-at 38,41,52` (CHROME_PATH=/usr/bin/google-chrome, MEASURE_CHROME_ARGS=--disable-gpu, 1 Chromium naraz).

TESTY: 5 przebiegów live Chromium (s4242 x4 warianty, s7 x1), wszystkie `stop:null`, 0 dosypek bramki, wyniki z surowych coaldbg.jsonl (agregaty w dane/*/agg.json). Testów jednostkowych gra/ nie uruchamiano (zero zmian w gra/).
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator — weryfikacja liczb z dane/*/agg.json i decl.jsonl; decyzja orkiestratora o pytaniu ABC (punkty 1–3 powyżej).
DEPLOY/PUSH: NIE WYKONANO
