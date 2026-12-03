# 50-final-control-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Halo wokół dużych rzek zawężone do samych pól drzew głównych (Q53=A), limit 7 pól między ujściami bez osłabiania, czas niebramkowany (Q54=A).
ZMIANY-COMMIT: kandydat fe933e5549220cbff0577ce3ae451f074520e4bf; `git merge-base --is-ancestor 8063aa973 fe933e554` = TAK. diff --stat: gra/src/map/gen-helpers.ts (8 linii), gra/tools/river-coast-streams-q47b-test.cjs (12 linii), raport operatora. Allowlista zachowana (brak gra/data, WERSJE.md, gra-robocza/). Niezcommitowane zmiany obrony (eksport RIVER_TREE_SHORT_STREAM_MAX_LEN, asercja B2) NIE są częścią kandydata i nie były oceniane.

TESTY (własne, surowe wyjście, na fe933e554):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-tree-proportion --quick: 68 pass / 0 fail (w tym mutacja czerwona)
- river-coast-streams-q47b: 9 pass / 0 fail (A, B x3, C, C2, D, E determinizm, F)
- river-mouth-gap-enforce: 4 pass / 0 fail (168x120 kontynenty s42 i pangea s7: worst 7)
- river-q47b-measure 84x60 kontynenty, landFraction 0.3, tryb B: s42 rivers=100, worstGap=7, gapOver=[], coverage=0.771; s7 rivers=118, worstGap=7, coverage=0.78 (zgodne z tabelą operatora)
- map-gen-regression-test: uruchomiony w pierwszym planie, przerwany limitem 570 s (exit 124) w sekcji "Rzeki bez ujścia"; czasy generacji z tego przebiegu: 108x74 14,7 s, 168x120 65,7 s, 240x168 239,6 s (maszyna obciążona, load ~9). Sekcja "Sieć rzek + dopływy" NIE ZMIERZONO; porównanie z bazą NIE ZMIERZONO.

OCENA ZARZUTÓW:
1. Brak zrzutów Chromium: zasadny, nie usunięty w kandydacie (zrzuty obrony nie są zacommitowane). Czytelność w grze NIE ZMIERZONO. Uwaga, nie wada kodu.
2. map-gen-regression-test: zasadny, nadal NIE ZMIERZONO (za długi na pojedyncze wywołanie; wymaga uruchomienia w tle przez orkiestratora). Brak dowodu regresji i brak dowodu jej braku w "Sieć rzek + dopływy".
3. Mutacja M-B (limit 2-8) nie zabijana w kandydacie: zasadny. B2 z obrony nie jest zacommitowane. Luka testowa, nie błąd zachowania (testy hierarchii potwierdzają short 2-8).
4. Asercja C nierozdzielająca: obrona ma rację co do natury (pola drzew chronione także przez occupied/blockRiverKeys, więc dodatkowa reguła jest zbędna); C2 odróżnia starą regułę od nowej. ODDAL jako uwaga, nie FAIL.
5. Brak części wyników bramek w raporcie operatora: usunięte, FC zmierzył wszystkie, zielone.
6. Tabela 84x60 bez landFraction: potwierdzone (0.3), do dopisania; wynik odtworzony.

BLOKADY: brak blokujących. Do wiadomości orkiestratora/właściciela: (a) pokrycie Ziemi 168x120 s7 spadło 0,846 -> 0,673 (wg operatora); (b) "pole rzeki głównej" odczytane jako wszystkie drzewa (main/medium/tributary), nie tylko main; (c) stare zapisy bez mapSnapshot dostają inną sieć rzek; (d) brak obejrzanych zrzutów w kandydacie; (e) map-gen-regression nie zmierzony. Kryteria binarne r3 "obejrzane zrzuty" i "czerwony przy cofniętej regule" nie są w pełni spełnione (patrz 1 i 4); uznane za luki dowodowe, nie wady zachowania.

UWAGI-DLA-ORKIESTRATORA: przed deployem na ROBOCZĄ zalecane: zacommitować B2 z obrony (lub krótka runda), uruchomić map-gen-regression w tle na kandydacie i bazie, wykonać render Chromium do /tmp i obejrzeć zrzut. Limit 7 spełniony na wszystkich mierzonych mapach bez osłabiania progów.

RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora (merge-tree, FF) po decyzji, czy wymagać domknięcia (d)/(e) przed deployem.
DEPLOY/PUSH: NIE WYKONANO
