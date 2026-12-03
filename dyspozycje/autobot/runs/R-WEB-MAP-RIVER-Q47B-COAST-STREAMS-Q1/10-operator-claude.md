# 10-operator-claude (runda 5/5) — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: domknąć dowody po r4 — asercja regresyjna weryfikatora sierot, 40 map „Sieć rzek + dopływy” kandydat vs baza, „Pangea nieregularna”, zrzuty z Chromium, metryka najdalszego lądu, bramki. Bez zmiany kodu gry (hierarchia 1:4:16, limit 7 i progi nietknięte).
BAZA/KANDYDAT: 46aac1e4a7308346cbcd637dc339688185329a92. Kod generatora (gra/src) NIE zmieniany w tej rundzie (`git diff 46aac1e4a -- gra/src` puste); zmiany tylko w gra/tools/river-*.cjs i w runs/.../evidence.
MODEL: Sonnet (Operator r5, po dwóch rundach BLOCK Haiku tego ID — wg dispatchu).

## (1) Asercja regresyjna dla poprawki weryfikatora — GOTOWE, z dowodem mutacyjnym
Plik: gra/tools/river-coast-streams-q47b-test.cjs, nowa asercja G (+G0): 3 mapy 168x120 z wariantem B (kontynenty s42 lf0,30; ziemia s7 lf0,30; pangea s7 lf0,35; rivers=medium) — `verifyRiverNetworkConnectivity` musi dać 0 sierot; G0: łącznie >=1 krótka rzeka B na lądzie 57+.
- Kod bez zmian (isRiverCoastStreamsLarge() w buildOceanReachableRiverHexKeys, gen-helpers.ts ~8773): `river-coast-streams-q47b-test: 12 pass, 0 fail` (sieroty 0/0/0; krótkie 57+: 47/22/9; G0=78). Log: evidence/q47b-r5-test-q47b-zielony.txt.
- MUTACJA (warunek `isRiverCoastStreamsLarge() ||` usunięty w buildOceanReachableRiverHexKeys, tymczasowo, potem przywrócony; `git diff -- gra/src` puste po przywróceniu): `11 pass, 1 fail`, czerwona G: sieroty 524 (kont s42) + 441 (ziemia s7) + 155 (pangea s7) = 1120. Log: evidence/q47b-r5-test-q47b-mutacja-G.txt. Asercja jest więc nietautologiczna.
- Uwaga: test trwa kilka minut (3 generowania 168x120 przy obciążonej maszynie).

## (2) 40 map „Sieć rzek + dopływy” — kandydat vs baza 4aadd3f01 — ZMIERZONE
Runner: gra/tools/river-network-sections.cjs (sekcja net = dokładnie ta z map-gen-regression-test: 5 seedów 42,123,777,7,2026 × 4 typy kontynenty/pangea/wyspy/ziemia × rivers medium i high = 40 map, rozmiar standardowy 168x120; generujSwiat, `verifyRiverNetworkConnectivity`, `checkTributaryJunctions`). Poziom: rivers=high (maksimum) i medium (jak sekcja testu); high obejmuje poziom maksymalny.
WYNIK:
- baza 4aadd3f01: 40/40 map, sieroty RAZEM 0, naruszenia dopływów RAZEM 0.
- kandydat 46aac1e4a (B włączone): 40/40 map, sieroty RAZEM 0, naruszenia dopływów RAZEM 0.
- kandydat z B WYŁĄCZONYM (`setRiverCoastStreamsLargeOverride(false)`): 20/20 map rivers=medium (5 seedów × 4 typy), sieroty 0, dopływy 0; rivers=high z B wyłączonym NIE_ZMIERZONO (limit czasu; uzupełnia je pomiar B wył. z r4 na 8 mapach: 0 sierot).
Pełna tabela (liczba ścieżek / sieroty / dopływy dla każdej mapy): evidence/q47b-r5-tabela-40-map.md; surowe linie: evidence/q47b-r5-siec-{baza-4aadd3f01,kandydat-46aac1e4a,kandydat-B-wylaczone}.jsonl.
Przykłady (rivers=high, ścieżki baza -> kandydat): pangea s42 64 -> 535; pangea s777 79 -> 713; kontynenty s42 223 -> 401; ziemia s7 66 -> 101; wyspy s42 467 -> 327 (na wyspach mało lądów 57+, a Q40=C zmienia drzewa).
WNIOSEK: regresja sierot z r4 (3779–5585 sierot) USUNIĘTA poprawką weryfikatora; bramka „0 sierot w sieci” i „dopływy domknięte” jest zielona na wszystkich 40 mapach sekcji, tak jak na bazie.

## (3) „Pangea nieregularna” — FAIL 4/5 seedów jest PRZEDISTNIEJĄCY, nie regresja kandydata
Runner: river-network-sections.cjs (sekcja pangea = progi z map-gen-regression-test: 1 masa, dominująca >=0,97, bboxFill<0,87, coast/sqrtA>3,72; standardowy, rivers=medium). Baza 4aadd3f01 i kandydat dają IDENTYCZNE metryki (rzeki nie zmieniają kształtu lądu):
| seed | bboxFill | coast/sqrtA | werdykt (baza = kandydat) |
|---|---|---|---|
| 42 | 0,8833 | 4,130 | FAIL (bboxFill >= 0,87) |
| 123 | 0,8814 | 4,219 | FAIL |
| 777 | 0,8757 | 4,122 | FAIL |
| 7 | 0,8657 | 4,488 | OK |
| 2026 | 0,8742 | 4,148 | FAIL |
Dowody: evidence/q47b-r5-pangea-baza-4aadd3f01.jsonl i q47b-r5-pangea-kandydat.jsonl. Przyczyna to kształt lądu pangei (poza zakresem rzek); NIE naprawiano, progów nie zmieniono. Wniosek dla integracji: ten FAIL w map-gen-regression-test nie blokuje Q47=B (jest identyczny na bazie), ale blokuje zielony wynik całej sekcji — wymaga osobnego tematu (kształt pangei) albo decyzji o progu.

## (4) Zrzuty z Chromium — renderowana gra, OBEJRZANE
Hak: `?civTest=1` + `__nnsMeasureDebug.startGame({seed, mapSize, typSwiata})` (prawdziwa nowa gra), klawisz M (odkrycie całego lądu), klik w minimapę do przesunięcia kamery; bundle zbudowany POZA repo (vite --outDir /tmp, po npm ci --ignore-scripts). Narzędzie: gra/tools/river-chromium-shot.cjs. OGRANICZENIA haka: gęstość świata i udział lądu nie są parametrami haka (rivers „Normalnie”, ląd 30%) — NIE jest to rivers=Dużo; 84x60 nie jest rozmiarem menu (najbliższy „Mały” = 108x74, kontynenty s42). Zrzuty to widok części mapy (min. zoom gry 85% nie obejmuje całego świata 168x120), nie cała mapa.
- evidence/q47b-r5-chromium-ziemia168-s7-krok1.png (Ziemia s7, 168x120, region startowy z odkrytym lądem): rzeki widoczne jako cienkie niebieskie linie po krawędziach heksów; sieć rozgałęzia się i dochodzi do brzegu; krótkie odnogi przy większych biegach wyglądają jak dopływy/odnogi, nie jak artefakty; czytelność OK, ale cienkie linie giną na ciemnym, zalesionym tle poza podświetlonym obszarem.
- evidence/q47b-r5-chromium-ziemia168-s7-mini2.png (wnętrze kontynentu, Ziemia s7): rozległy las bez ŻADNEJ rzeki w widoku (poza jednym krótkim odcinkiem u góry) — wizualne potwierdzenie braku rzek we wnętrzu dużych lądów (patrz (5)).
- evidence/q47b-r5-chromium-maly108-kontynenty-s42-krok1.png (Mały 108x74, kontynenty s42): wiele cienkich niebieskich rzek, część dochodzi do morza po lewej i u góry; krótkie rzeki widoczne obok dłuższych, bez nachodzenia; czytelność dobra na jasnych heksach, słabsza w ciemnym lesie.
- Pozostałe: ziemia168-s7-mini0/1/3/4/5.png (inne regiony; mini0 = górzyste wybrzeże bez widocznych rzek).
NIE_ZMIERZONO: czy konkretna krótka rzeka wariantu B z map Node (84x60 s42 / 168x120 Ziemia s7 rivers=high) jest w kadrze — mapy z haka nie są tymi samymi mapami (inna gęstość/rozmiar), więc zrzuty oceniają czytelność, nie identyfikują strumieni B.

## (5) Metryka: najdalszy punkt lądu od rzeki (heksy po lądzie tej samej masy) — ZMIERZONO
Narzędzie: gra/tools/river-farthest-land.cjs (wielokrotne BFS od heksów z rzeką, rivers=high, lf 0,30; masy bez żadnej rzeki liczone osobno). r2 = 8063aa973 (kandydat r2), kandydat = 46aac1e4a. Log: evidence/q47b-r5-najdalszy-lad.txt.
| mapa | wersja | rzek | najdalej | średnia | p90 | p99 | heksów lądu >5 od rzeki | >8 | masy bez rzeki (heksów) |
|---|---|---|---|---|---|---|---|---|---|
| Ziemia 168x120 s7 (3078 lądu) | r2 | 148 | 8 | 1,20 | 3 | 6 | 68 | 0 | 8 (29) |
| Ziemia 168x120 s7 | kandydat | 101 | 9 | 2,34 | 6 | 8 | 357 | 10 | 8 (29) |
| 84x60 kontynenty s42 (1512 lądu) | r2 | 127 | 6 | 1,22 | 3 | 5 | 8 | 0 | 1 (5) |
| 84x60 kontynenty s42 | kandydat | 100 | 6 | 1,49 | 4 | 5 | 8 | 0 | 1 (5) |
Skutek dla gracza: na Ziemi 168x120 s7 najdalszy punkt lądu od rzeki rośnie z 8 do 9 heksów, średnia z 1,2 do 2,3, a lądu leżącego >5 heksów od rzeki jest 357 pól (11,6% lądu) wobec 68 (2,2%); 10 pól >8 heksów. Na 84x60 s42 różnica niewielka (średnia 1,22 -> 1,49, najdalej bez zmian = 6). Masy bez rzeki to wyłącznie drobne wysepki (<8 pól; 29 i 5 pól) w obu wersjach (nie dotyczy lądów >=8: tam 0 lądów bez rzeki wg river-mouth-gap/r4). Przyczyna (z r4): pętla B kończy po osiągnięciu limitu 7 pól między ujściami, więc r3/r4 ma mniej krótkich rzek niż r2, które limitu nie osiągało — wnętrza dużych lądów częściej bez rzeki. Brak zmiany kodu; informacja do decyzji właściciela.

## (6) Bramki na kandydacie 46aac1e4a (surowe wyjścia, log w scratchpadzie sesji)
- tsc --noEmit: czysto (brak komunikatów, ~40 s).
- logic-test: LOGIC OK (213/213).
- tech-tree-test: 20 pass, 0 fail.
- research-test: PASSED 33 / FAILED 0.
- unit-replace-test: 21/21 (WSZYSTKIE TESTY ZIELONE).
- combat-test: 6/6.
- unit-power-test: 6 pass, 0 fail.
- river-tree-proportion-test --quick: 68 pass / 0 fail (w tym mutacja czerwona).
- river-mouth-gap-enforce-test: 4 pass, 0 fail (kontynenty s42 i pangea s7: worst 7).
- river-coast-streams-q47b-test: 12 pass, 0 fail (po dodaniu G/G0).
- Determinizm: asercja E testu q47b (dwa generowania tej samej mapy identyczne) zielona.

## (7) Czas generowania — informacja, nie bramka (Q54=A)
Systematycznego pomiaru z powtórzeniami NIE wykonano w r5 (maszyna obciążona kilkoma workflowami, loadavg 6–13 na 4 rdzeniach). Pojedyncze przebiegi (z obciążeniem, nieporównywalne rygorystycznie): Ziemia 168x120 s7 r2 103 s vs kandydat 82 s; 84x60 s42 r2 17,3 s vs kandydat 13,2 s (kandydat generuje mniej krótkich rzek niż r2). NIE_ZMIERZONO: rygorystyczny czas baza vs kandydat.

## ZMIANY/COMMIT
Commit 1: asercja G/G0 w gra/tools/river-coast-streams-q47b-test.cjs + nowe narzędzia gra/tools/river-network-sections.cjs, river-farthest-land.cjs, river-chromium-shot.cjs + ten raport. Commit 2: evidence (zrzuty, logi, jsonl). Commit 3 (końcowy): tabela 40 map, jsonl sieci, ten raport w wersji finalnej. Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza/.

## BLOKADY
- Brak blokujących. Nie wykonano: rygorystyczny pomiar czasu (7); rivers=high z B wyłączonym (NIE_ZMIERZONO, patrz (2)); zrzuty z Chromium nie są mapami rivers=Dużo ani 84x60 (ograniczenie haka, patrz (4)).
- Przedistniejące (nie z tego tematu): „Pangea nieregularna” FAIL 4/5 seedów także na bazie 4aadd3f01 (3).

## UWAGI-DLA-ORKIESTRATORA
1. Zapisy gry: nowe zapisy z mapSnapshot wczytują identyczną mapę; stare zapisy bez mapSnapshot dostają inną sieć rzek po wdrożeniu (bez zmian względem r2–r4; temat #282 OLDSAVES-RIVERS). Nie badano ponownie w r5.
2. Zasięg wnętrz: wynik (5) to informacja do decyzji właściciela (11,6% lądu Ziemi s7 leży >5 heksów od rzeki, najdalej 9) — poza zakresem Q47=B; wymagałby osobnej decyzji (rzeki w głębi lądu).
3. Nowe narzędzia w gra/tools tworzą pliki pomocnicze .river-*-bundle/entry (nieśledzone; usunięte po pracy). river-network-sections.cjs obsługuje zmienną RIVERS=high|medium do dzielenia przebiegu na procesy; map-gen-regression-test trwa >30 min, więc „Sieć” i „Pangea” uruchamiane osobno tym runnerem to realna alternatywa (temat MAPREG-SPLIT #281).
4. Zasada testowania (maksimum): sieć 40 map obejmuje rivers=high (maksimum generatora); Chromium: hak nie pozwala na rivers=Dużo (opisane).
5. Hak M (odkrycie lądu) działa także przy ustawieniu fogRevealKeyF=wył. (klawisz F bez efektu w nowej grze) — w grze pod ?civTest=1 F nie odsłania mapy; użyto M.

RUNDY: 5/5 (ostatnia dozwolona)
NASTĘPNY KROK: Evaluator -> Obrona -> Final Control na kandydacie (kod gra/src niezmieniony względem 46aac1e4a; dowody r5 w evidence/); decyzja właściciela o ewentualnej poprawie pokrycia wnętrz lądów i o kształcie pangei (osobne tematy).
DEPLOY/PUSH: NIE WYKONANO
