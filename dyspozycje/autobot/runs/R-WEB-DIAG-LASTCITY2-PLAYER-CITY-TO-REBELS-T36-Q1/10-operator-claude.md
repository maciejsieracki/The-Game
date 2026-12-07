STATUS: DECISION_REQUIRED
DOMAIN: GAME (diagnoza, runda 3 = wyłącznie pomiary; zero zmian kodu gry)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić przyczynę przejścia jedynego miasta gracza (Memfis) do rebeliantów (-99) i rozstrzygnąć A (zamierzona reguła), B (artefakt harnessu), C (błąd gry).
ZMIANY/COMMIT: kod gry nietknięty (baza 653eea4ce = raporty r2; kod = main 567814d09). Zmieniony tylko runs/<ID>/** (ten raport + pomiary-r3/). SHA: patrz commit (git log tej gałęzi).
RUNDY: 3/5 (Operator SONNET po 2 nieudanych rundach Haiku). Operator nie uruchamiał nowych procesów pomiarowych: wszystkie 12 przebiegów (K0bT/K1T/K2T x 4 ziarna, hard, do T40) były już zakończone (exit=0, progress.txt: ALLDONE2; 0 procesów runner.cjs), zebrano i zinterpretowano dane.

## 1. Metoda (wszystko poza repo gry)
- Kopia gra/ (scratchpad lc3/kopia) = main 567814d09 + instrumentacja pomiarowa w `src/main.ts` (diff: pomiary-r3/narzedzia/PATCH-kopia-vs-main-567814d09.diff, 73 linie) + `tools/egypt-growth-audit-patch.cjs` z repo (bez zmian). Build: vite build do katalogu poza repo. Runner: `pomiary-r3/narzedzia/runner.cjs` (headless Chromium, realny start gry i realny koniec tury), Egipt, do T40.
- Ustawienia (maksimum wg zasady testowania): gameDifficulty=hard, csDifficulty=hard, racja 6, Praca na ulepszenia 100%, koszt jednostek „wysoki”, barbarzyńcy „trudny”, kultura/religia „trudny”, civTypesCount 14 (surowe: pole `settings` w JSON). Za „maksimum” uznałem „hard”/„trudny”/„wysoki”: to najwyższe poziomy w kreatorze; wzrost ludności „normalny” (nie ma wyższego dla gracza poza „szybki”, który ułatwia — nie mierzony).
- Serie (4 ziarna 123, 42, 7, 4242 każda):
  - K0sH: ścisła, BEZ obejścia bramki skarbca (jak w grze).
  - K0bT: pasywny gracz, obejście bramki skarbca (tylko w kopii pomiarowej) — to NIE jest baza VANISH, tylko osobna seria (obejście skarbca zmienia przebieg).
  - K1T: jak K0bT + 1 dodatkowa jednostka wojskowa w Memfis (garnizon 3).
  - K2T: jak K0bT + podatki ustawione na pieniądz 0% / nauka 60% / luksus 40% (taxSet i taxGetAfter w JSON potwierdzają).
- Surowe dane: pomiary-r3/surowe/*.json.gz (16 plików), tabele: tabele-skrot.md, tabele-tura-stan.md (kolumny: pop, szczęście, Porządek, łaska buntu, garnizon, barbarzyńcy w 5 i 1 heksie, wzrost, racja), narzędzia: pomiary-r3/narzedzia/ (runner.cjs, summarize.js, tables.js, analyze.js, patch).

## 2. Wyniki (hard, do T40) — z surowego wyjścia summarize.js
| ziarno | K0sH (ścisła) | K0bT (pasywny) | K1T (+1 jedn.) | K2T (niskie podatki) |
|---|---|---|---|---|
| 123 | BLOKADA końca tury T19 | brak buntu do T40; minPor 44,5 (T13); maxPop 2 | brak buntu; minPor 48,8; maxPop 3 | brak buntu; minPor 44,2; maxPop 3 |
| 42 | BLOKADA T19 | brak do T40; minPor 44,5; maxPop 2 | brak; minPor 48,8; maxPop 3 | brak; minPor 44,2; maxPop 3 |
| 7 | BLOKADA T21 | brak do T40; minPor 39,9 (T17); maxPop 4 | brak; minPor 47 (T21); maxPop 4 | brak; minPor 45,7; maxPop 4 |
| 4242 | BLOKADA T18 | brak do T40; minPor 43,7; maxPop 3 | brak; minPor 54,3; maxPop 3 | brak; minPor 50,5; maxPop 3 |
- Bunt (transfer na -99): 0 z 12 przebiegów bez blokady. maxGrace = 0 w każdym (łaska buntu nigdy nie ruszyła). Próg buntu to Porządek < 12 (REVOLT_CRITICAL_POR_PCT, society-breakdown.ts:218); najniższy zmierzony Porządek w całej matrycy = 39,9 (3,3 raza nad progiem).
- K0sH: „tura nie przechodzi” w T18–T21 (bramka skarbca: pasywny gracz z jednostkami nie może zakończyć tury; zamierzona blokada, patrz HIGHCOST #410). Brak danych do T40, więc K0sH nie mówi nic o buncie (wcześniej, na „normalny”, r2: K0 ścisły blokada w T18/T22 dla 3 z 4 ziaren).
- Ziarna 123 i 42 dają identyczne liczby (pop, Porządek) mimo różnych map (Memfis w (51,48) vs (90,24)) — zgodne z regułami (te same składniki szczęścia i Prawa); NIE traktować jako kopii: współrzędne i liczba miast różnią się w dumpie.

## 3. Garnizon, przyczyna śmierci, barbarzyńcy, oblężenie (surowe)
- Garnizon (jednostki na polu Memfis): K0bT 2 jedn. w każdym ziarnie od T1 do T40 (Zwiadowca + Wojownik z premii trudności „diffbonus”); K1T 3 jedn. do T40; K2T 2 jedn. do T40. Zero zgonów jednostek gracza w serii (summarize.js: brak linii zdarzeń garnizonu i brak unitFlow gracza) => „przyczyna śmierci garnizonu” w hard: NIE DOTYCZY (nie zginął). W r2 (normal) garnizon ginął w T21–T31 w walce z barbarzyńcami (patrz r2, VANISH); w hard nie zginął ani razu.
- Barbarzyńcy w promieniu 5 heksów od Memfis (tables.js, tury z >=1 barbarzyńcą / 40): 123: 0; 42: 3; 7: 2; 4242: 14 (max 2 naraz, 1 tura w promieniu 1 heksa). Oblężenie (barbarzyńca przy mieście): tylko ziarno 4242, 1 tura <=1 hex; garnizon przeżył.
- Dlaczego pop 5 nie nastąpiło: Memfis w hard rośnie do pop 2–4 i staje (T20+ „wzrUlam” ujemny, poziom racji 0–0,5 przy koszcie jednostek „wysoki”, nakarmione=true). Skok 4→5 mieszkańców (utrata bonusu „Osiedle”, society-breakdown.ts:338-352) w tych przebiegach nie wystąpił: maxPop = 2/3/4/3. Zatem hipoteza łańcucha buntu (r1/r2) w hard NIE została sprawdzona: nie dobito do pop 5, a garnizon żył.

## 4. Składniki szczęścia: podatki, zaopatrzenie, Osiedle (K2 i K3)
- K2 (podatki pieniądz 0 / nauka 60 / luksus 40) vs K0bT, T30: szczęście 123: 22,2 -> 29,5 (+7,3); 7: 22,3 -> 36,8 (+14,5); 4242: 26,6 -> 41,8 (+15,2). Porządek: 44,5 -> 45; 39,9 -> 46,4; 43,7 -> 50,5. Uwaga: w ziarnie 123/42 K2 ma pop 3 vs K0bT pop 2 (inny przebieg wzrostu), więc różnica Porządku niemiarodajna dla tej pary; w 7 i 4242 pop równy.
- Wpływ niższych podatków na złoto: NIE ZMIERZONO (dump nie zawiera skarbca gracza; runner nie loguje złota). Dla składników szczęścia (linie „Wysokie podatki”, „Zaopatrzenie obywateli”) w tym zbiorze nie ma rozbicia na linie (humanCities ma tylko szPct/porPct/band/osiedle) — rozbicie linii było w r2 (K0b normal 123 T22: kultura +6, religia +6, Osiedle +8, Wysokie podatki −7,78, Zaopatrzenie −4); w hard NIE ZMIERZONO linia po linii. Flaga `osiedle` = true w pop 1–4.
- Wniosek K2: niższe podatki podnoszą szczęście o ok. 7–15 pkt (zmierzone sumarycznie), co jest zgodne z wcześniejszym składnikiem „Wysokie podatki” −7,78; to zmniejsza ryzyko buntu, nie jest jego przyczyną.

## 5. Ziarno 4242 vs 123 (zarzut: różnica)
Przy tych samych ustawieniach (K0bT hard): 4242 pop 3, szczęście 26,6, Porządek 43,7; 123 pop 2, szczęście 22,2, Porządek 44,5. W r2 (normal, K0b): 4242 garnizon zginął T21, porPct 15,6 od T32 (pop 5–6, bez buntu — 3,6 pkt nad progiem), 123: garnizon zginął T22–T23, bunt T39. Różnica wynika z przebiegu wzrostu i utraty garnizonu (w normal), nie z podatków (zmierzono tylko w hard: podatki nie zmieniają kolejności). Szczegółowego rozkładu linii dla 4242 normal NIE ZMIERZONO (linie nie zapisane w tym zbiorze).

## 6. Mechanizm w kodzie (bez zmian vs r2; nie przeczytany ponownie, bo kod gry się nie zmienił)
society-breakdown.ts:218-219 (próg 12, łaska 3), :338-352 (Osiedle pop 1–4), :944-945 (Garnizon 20/jedn.), :1261 updateRevoltGrace, :522 shouldStartCityRebellion; main.ts:45696-45728 bunt, :42162 transfer na REBEL_FACTION_OWNER_ID -99; hak noteCityOwnerChangeForTest main.ts:5935. K4: w serii hard transferów na -99 dla city0: 0; w r2 normal: 123 T39.

## 7. Werdykt A/B/C
- Podstawa: 12/12 przebiegów hard bez blokady = brak buntu (0/4 ziaren w każdej z serii K0bT, K1T, K2T); r2 (normal, VANISH/K0b): bunt 1/4 (123, T39 w K0b) i w VANISH 2/4 (123 T36, 42 T37).
- C (błąd gry): NIE STWIERDZONO — każdy krok łańcucha wynika z jawnej reguły i dane (r2) zgadzają się z kodem.
- B (artefakt harnessu): CZĘŚCIOWO — bunt wymaga utraty garnizonu (walka z barbarzyńcami w centrum, pasywny gracz bez rozkazów/uzupełnień) i wzrostu do pop 5; w hard garnizon żyje i pop nie rośnie do 5, więc bunt nie występuje.
- A (zamierzona reguła): WERDYKT A, z ograniczeniem pewności: reguła jest zamierzona (próg, łaska, Osiedle, garnizon). Częstość w realnej grze z aktywnym graczem: NIE ZMIERZONO (aktywny gracz uzupełnia garnizon). Podsumowanie liczb: hard K0bT 0/4, K1T 0/4, K2T 0/4; normal (r2) K0b 1/4, K1 0/4 (w K1 wciąż 0/4 buntu; K1-123 zdobyte przez AI w T40, nie bunt); VANISH normal pasywny 2/4.
- Zastrzeżenie: seria hard NIE testuje hipotezy buntu (brak pop 5, garnizon żywy). Test hipotezy wymagałby hard z wymuszonym pop >= 5 i bez garnizonu — NIE ZMIERZONO.

## 8. DECISION_REQUIRED (decyzja o grze, bez proponowania rozwiązania)
Temat: czy miasto gracza bez garnizonu, które urośnie z 4 do 5 mieszkańców, ma móc przejść do rebeliantów po czterech turach.
- Wariant A (bez zmiany): gracz, który zostawi miasto bez załogi i pozwoli mu urosnąć do 5 mieszkańców, po czterech turach niskiego porządku może stracić miasto na rzecz rebeliantów, bez wcześniejszego ostrzeżenia (w pomiarze normal: 1 z 4 ziaren; w trudnym poziomie: 0 z 4).
- Wariant B (zmiana reguły): gracz zobaczy inny przebieg miast bez załogi (np. ostrzeżenie albo łagodniejszy skok przy 5. mieszkańcu); forma wymaga osobnego tematu.

## 9. NIE ZMIERZONO
- Aktywny gracz z uzupełnianym garnizonem i rozkazami; hard z pop >= 5 i martwym garnizonem; złoto w K2; rozbicie linii szczęścia/Prawa w hard (tylko sumy); K0sH do T40 (blokada skarbca T18–T21); przyczyna różnicy 42 (VANISH T37) vs 42 (r2 brak buntu) — nierozstrzygnięta.

## 10. UWAGI-DLA-ORKIESTRATORA
- Poprawki względem r2 (zarzuty 4, 7, 8): K1 normal minPor 20,7 (123) i 15,6 (4242), NIE „53–65”; K1 w 42/123 nie dobił do pop 5; jedyny K1 z pop 5 i żywym garnizonem = ziarno 7 (normal, bez buntu); kolumna K0b to osobna seria z obejściem skarbca, nie baza VANISH; „hard” mierzone zgodnie z zasadą maksimum. (Wartości normal przepisane z r2, nie remierzone w tej rundzie.)
- Bramka skarbca (pasywny gracz T18–T22 nie kończy tury) = zamierzona; wnioski TREASURYWARN (#418) obowiązują.
- Nie uruchamiałem nowych pomiarów: seria „normal” z nową instrumentacją (K0bN) NIE została wykonana (jobs4/5 istnieje, katalog out3 pusty); jeśli potrzebna, osobny temat.
- Dane /tmp lc3 (dist, kopia, out) zostają w scratchpadzie orkiestratora do decyzji o sprzątaniu; dysk wolny 8,8 GB.

NASTĘPNY KROK: Evaluator; potem orkiestrator: pytanie z §8 przez turniej C-018; ewentualny osobny temat pomiarowy (hard z wymuszonym pop 5 bez garnizonu / aktywny gracz).
DEPLOY/PUSH: NIE WYKONANO
