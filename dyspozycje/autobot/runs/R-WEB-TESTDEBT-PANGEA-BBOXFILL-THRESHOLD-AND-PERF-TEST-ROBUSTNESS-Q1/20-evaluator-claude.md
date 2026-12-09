# R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1 — raport Evaluatora (Claude), runda 1/5

STATUS: FAIL
DOMAIN: TESTY (gra/tools)
TEMAT: R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1
GOAL: (a) próg bboxFill pangea z pomiaru, czuły; (b) test perf odporny (CPU, próg względny, mediana z >=3, mutacja 2x).
ZMIANY/COMMIT: oceniany kandydat 68f7e30a97a4bba20f3d1c6b1ddfe8cd109b77a5 (baza d16e1d04497b39412922bf79c0cab8e95b3fd1da). Ten raport: jedyny dodany plik.

## Allowlista (git diff --name-only baza..kandydat)
- dyspozycje/.../10-operator-claude.md (OK)
- gra/tools/map-gen-regression-test.cjs (OK, asercja bboxFill pangea)
- gra/tools/river-network-sections.cjs (poza literalną allowlistą; ta sama metryka; patrz zarzut 5)
- gra/src: BEZ zmian (potwierdzone); map-gen-dry-patch-perf-test.cjs: BEZ zmian.

## TESTY (własne, na kandydacie, surowe wyniki)
- tsc --noEmit: 1 błąd `src/ui/eventViewport.ts(38,24) TS2488` (plik nieruszany przez kandydata => identyczny na bazie; punkt odniesienia dokumentu to 0 — odchyłka przedistniejąca, nie z tego diffu; NIE sprawdzano osobno na czystej bazie).
- 5 bramek: logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6 — wszystkie exit 0.
- map-gen-regression-test.cjs (pełny): EXIT=0; sekcja "Pangea nieregularna": PASS (0 fail); rzeki bez ujścia 15061/15061, 144/144; determinizm PASS; poprawność generatora 0 twardych naruszeń; 2 ostrzeżenia wydajności (czasy, nie-blokujące).
- map-gen-hash-identity-test: nie uruchamiany osobno; gra/src bez zmian => generator nie dotknięty.

## Własny pomiar bboxFill (pangea, standardowy, udział lądu domyślny 0,60, rzeki 'high' = maksimum; masses=1 wszędzie)
Odtworzone w tej rundzie: 123 = 0,8814; 7 = 0,8657; 9 = 0,8776. Z raportu Operatora (rzeki medium): 42 = 0,8833; 777 = 0,8757; 2026 = 0,8742.
Rozkład 6 ziaren: min 0,8657 / mediana ~0,8767 / max 0,8833. Margines do 0,90 = 0,0167. Stary próg 0,87 przekraczany przez 5/6 ziaren (wszystkie oprócz seed 7) — przedistniejący FAIL potwierdzony.
Mutacja czułości (pangea, seed 42, landFraction 0,85 = maksimum clampu, rzeki high): bboxFill = 0,9832 > 0,90 => asercja czerwieni. PASS.

## ZARZUTY
1. [KRYTYCZNY] Cel (b) niewykonany: gra/tools/map-gen-dry-patch-perf-test.cjs bez zmian (diff pusty). Nadal limit bezwzględny wall-clock (MEDIAN_BASE_RIVERSFILL_MS×3 = 39 351 ms, linie ~10, 150–155; czas z logu `[civ] mapGen ms`), brak process.cpuUsage, brak progu względnego do przebiegu odniesienia, brak mediany z >=3 powtórzeń, brak mutacji 2x. Operator sam zgłosił BLOCK. Dowód: `git diff --name-only` nie zawiera tego pliku; grep po cpuUsage/hrtime = 0 trafień.
2. [WYSOKI] Brak kryteriów dispatchu: testy nie zweryfikowane "3x z rzędu przy obciążeniu"; brak mutacji w teście (mutacji nie ma w commicie ani w raporcie Operatora jako wykonanej); brak pełnej tabeli pomiaru (3 ziarna z 6 w raporcie Operatora "NIE ZMIERZONO", brak 3 udziałów lądu x 6 ziaren — dispatch wymagał >=6 ziaren x 3 udziały; w kandydacie udział 0,20/0,80 są częściowo "bez rzek"). Moje uzupełnienie obejmuje tylko udział 0,60 (+ mutację 0,85).
3. [ŚREDNI] Komentarz w kodzie niezgodny z pomiarem: map-gen-regression-test.cjs podaje "zmierzone bboxFill przy 0,60 = 0,874–0,876 (seed 777 i 2026 ...)", a faktyczny zakres to 0,8657–0,8833 (seed 42 = 0,8833, seed 7 = 0,8657, seed 123 = 0,8814); stwierdzenie "0,84–0,86 przy 0,50" nie ma pokrycia w tabeli Operatora (brak pomiaru 0,50). Komentarz uzasadniający próg zawiera liczby niepoparte dowodem.
4. [NISKI] Próg 0,90 pozostaje niezależny od udziału lądu (test nie podaje landFraction, ważny tylko dla domyślnego 0,60 — co komentarz sam przyznaje); margines tylko 0,0167 od max zmierzonego (0,8833). Dispatch dopuszczał to ("albo ~0,90"), więc to uwaga, nie wada blokująca.
5. [NISKI] gra/tools/river-network-sections.cjs zmieniony poza literalną allowlistą (zmiana 0,87→0,90 w literale bez stałej, rozjazd z PANGEA_BBOXFILL_MAX — dwie kopie progu). Operator zgłosił to w UWAGACH; interpretacja "test(y) z asercją bboxFill pangea" jest obronna.
6. [INFO] tsc: 1 błąd przedistniejący (eventViewport.ts), odchyłka od punktu odniesienia 0.

## Ocena
Część (a) spełniona merytorycznie (próg 0,90 zielony 5/5 w teście, 6/6 w pomiarze, czuły na mutację), z wadą dokumentacyjną (zarzut 3). Część (b) całkowicie brakuje => kandydat nie spełnia GOAL.

BLOKADY: brak (INFRA OK).
RUNDY: ewaluacja rundy 1/5.
NASTĘPNY KROK: runda 2 Operatora: zrealizować (b) (CPU time, próg względny, mediana >=3, mutacja 2x, 3x zielono pod obciążeniem), poprawić komentarz progu liczbami z pomiaru.
UWAGI-DLA-ORKIESTRATORA: pomiary pangea ~45–80 s/ziarno; regresja pełna ~50 min przy load ~7. Pliki .map-gen-regression-bundle.cjs są ignorowane przez git.
DEPLOY/PUSH: NIE WYKONANO
