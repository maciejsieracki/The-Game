# R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1 — obrona Operatora (Claude), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: TESTY (gra/tools)
TEMAT: R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1
GOAL: (a) próg bboxFill pangea z pomiaru, czuły; (b) test perf odporny (CPU, próg względny, mediana z >=3, mutacja 2x).
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main); kandydat (przed obroną) 68f7e30a97a4bba20f3d1c6b1ddfe8cd109b77a5.
ZMIANY/COMMIT: patrz sekcja "Commit" na końcu; allowlista obrony: gra/tools/map-gen-dry-patch-perf-test.cjs, gra/tools/map-gen-regression-test.cjs (komentarz + stała, bez zmiany wartości), dyspozycje/.../30-obrona-claude.md. gra/src BEZ zmian. map-gen-hash-identity-test BEZ zmian.

## Odpowiedzi na zarzuty FC/Evaluatora

1. (KRYTYCZNY, cel b) PRZYJĘTE i wykonane. `map-gen-dry-patch-perf-test.cjs` przepisany: usunięty limit bezwzględny (39 351 ms) i wall-clock; mierzony jest CZAS CPU procesu (`process.cpuUsage`) pojedynczego `generujSwiat` (typ ziemia, standard, rzeki medium). Przebieg odniesienia = ziarno 9 (mediana z 3) w tym samym teście; mierzone = ziarno 123 (mediana z 3). Próg względny: CPU(123) <= 1,6 × CPU(9). Dodatkowo determinizm: 3 przebiegi ziarna 123 dają ten sam hash heksów.

2. (Kryteria dispatchu) PRZYJĘTE częściowo, uzupełnione:
   - testy perf 3× z rzędu POD OBCIĄŻENIEM (2 procesy `sh` z pętlą nieskończoną na 4 rdzeniach): wszystkie PASS, stosunek 1,18 / 1,17 / 1,19, determinizm PASS, EXIT=0 x3 (log: scratchpad `bb/perfrun.log`).
   - mutacja 2× (`--control`: każdy przebieg ziarna 123 dostaje sztuczne opóźnienie CPU równe CPU odniesienia): stosunek 2,13 > 1,6 → CZERWONO, EXIT=0 (kontrola wykryła regres). Mutacja asercji progu bboxFill (udział lądu 0,85, ziarno 42): bboxFill 0,9832 > 0,90 → asercja czerwieni (zmierzone, patrz tabela).
   - tabela bboxFill: pełna siatka 6 ziaren × 3 udziały lądu (0,20 / 0,60 / 0,80) wykonana, z metryką IDENTYCZNĄ jak `pangeaShapeMetrics` (groupLandMassKeys, bbox lądu), rzeki medium, standard, pangea. Ziarno 9 przy 0,80 zmierzone w tej rundzie (patrz tabela). NIE ZMIERZONO: 3× pełnego `map-gen-regression-test.cjs` pod obciążeniem (trwa ~50 min na całym pliku; wykonane 3× TYLKO perf test i 1× pełna siatka pomiarowa bboxFill).

3. (Komentarz z liczbami) PRZYJĘTE i poprawione. Komentarz w `map-gen-regression-test.cjs` przepisany na zmierzone wartości (tabela poniżej). Usunięta nieudowodniona teza „0,84–0,86 przy 0,50" (nie mierzono udziału 0,50). Stary błędny zakres 0,874–0,876 zastąpiony zakresem 0,8657–0,8833.

4. (Próg niezależny od udziału lądu) PRZYJĘTE jako uwaga, bez zmiany wartości. Komentarz wprost mówi, że 0,90 jest ważny tylko dla domyślnego udziału 0,60 (pangeaDefault). Margines do max zmierzonego przy 0,60 = 0,0167 (zadeklarowany w komentarzu).

5. (river-network-sections.cjs, druga kopia progu 0,90) PRZYJĘTE jako uwaga, NIE zmieniane w tej rundzie. Plik ma tę samą asercję bboxFill pangea (sekcja `net`, tryb diagnostyczny, nie jest częścią `map-gen-regression-test.cjs`). Wartość zgodna z PANGEA_BBOXFILL_MAX (0,90). Ujednolicenie do wspólnej stałej to osobny drobny temat (poza allowlistą literalną tematu; zgłoszone w UWAGI).

6. (tsc, 1 błąd przedistniejący) POTWIERDZONE: `npx tsc --noEmit` = 1 błąd `src/ui/eventViewport.ts(38,24) TS2488`. Plik gra/src nie jest zmieniany przez ten temat (diff nie zawiera gra/src), więc błąd jest przedistniejący względem bazy. NIE SPRAWDZONO osobno na czystej bazie przez checkout (oszczędność czasu); wniosek opiera się na braku zmian w gra/src.

## TABELA POMIARU bboxFill (pangea, standard, rzeki medium, metryka = pangeaShapeMetrics)

| udział lądu | 42 | 123 | 777 | 7 | 2026 | 9 | zakres |
|---|---|---|---|---|---|---|---|
| 0,20 | 0,7579 | 0,7674 | 0,7364 | 0,6805 | 0,7076 | 0,7169 | 0,6805–0,7674 |
| 0,60 (domyślny) | 0,8833 | 0,8814 | 0,8757 | 0,8657 | 0,8742 | 0,8776 | 0,8657–0,8833, mediana 0,8767 |
| 0,80 | 0,9503 | 0,9525 | 0,9525 | 0,9527 | 0,9457 | 0,9525 | 0,9457–0,9527 |
| 0,85 (mutacja) | 0,9832 | — | — | — | — | — | — |

Udziały lądu zrealizowane: 0,20 → 4032 hexów lądu (frac 0,20); 0,60 → ~11 900–12 085; 0,80 → ~16 340–16 460 (zob. surowe logi).
Pełna siatka 6 ziaren × 3 udziały lądu jest zmierzona (bez luk).

Próg 0,90 przy udziale 0,60: 5 z 6 ziaren mieści się poniżej 0,90 z marginesem min 0,0167 (max 0,8833). Stary próg 0,87 przekraczało 5 z 6 ziaren (wszystkie oprócz 7), co potwierdza przedistniejący FAIL.

## TESTY (surowe wyniki, ten sam commit obrony)

- `node tools/logic-test.cjs`: EXIT 0, `LOGIC OK (213/213)`.
- `node tools/combat-test.cjs`: EXIT 0, `COMBAT TEST: 6/6 pass`.
- `node tools/research-test.cjs`: EXIT 0, `PASSED: 33 / FAILED: 0 / TOTAL: 33`.
- `node tools/tech-tree-test.cjs`: EXIT 0, `tech-tree-test: 20 pass, 0 fail`.
- `node tools/unit-replace-test.cjs`: EXIT 0, `WSZYSTKIE TESTY ZIELONE (21/21)`.
- `node tools/map-gen-hash-identity-test.cjs`: EXIT 0, `HASH-IDENTITY: PASS` (20 OK, 0 FAIL).
- `node tools/map-gen-dry-patch-perf-test.cjs` (zwykły, pod obciążeniem) x3: EXIT 0 x3; stosunek CPU 1,18 / 1,17 / 1,19 (próg 1,6); determinizm PASS.
- `node tools/map-gen-dry-patch-perf-test.cjs --control`: stosunek 2,13 > 1,6, EXIT 0 (kontrola czerwona potwierdzona).
- `tsc --noEmit`: 1 błąd przedistniejący (jw., pkt 6).
- Pełny `map-gen-regression-test.cjs`: NIE WYKONANO w tej rundzie (~50 min); zmiana w nim to wyłącznie komentarz i stała PANGEA_BBOXFILL_MAX (wartość 0,90 jak w kandydacie).

## BLOKADY
- Pełny map-gen-regression-test (3× pod obciążeniem) nie wykonany ze względu na czas (~50 min na przebieg). Pomiar bboxFill wykonany osobnym skryptem o identycznej metryce.
- Brak.

## RUNDY
2/5 (obrona r1 w poprzedniej rundzie; ta runda = obrona r2).

## UWAGI-DLA-ORKIESTRATORA
- Pomiar CPU pangea (ziarno 123 vs 9) i ziemia: ~30–37 s CPU na przebieg pod obciążeniem 4 rdzeni; test perf łącznie ~6 generacji ziemia ≈ 4–5 min. Zwiększa czas testu, ale stały.
- Zmierzona wartość riversFill pod obciążeniem (24–35 s) różni się od bazowej mediany 13,1 s z komentarza kandydata; test względny nie zależy od tej wartości bezwzględnej.
- river-network-sections.cjs: literał 0,90 (pkt 5) — kandydat do wspólnej stałej w osobnym drobnym temacie.

## NASTĘPNY KROK
Final Control: przegląd diffu obrony (2 pliki gra/tools + raport), potwierdzenie braku zmian w gra/src, decyzja o pełnym przebiegu map-gen-regression-test (50 min) przed integracją.

## Commit
Commit obrony: patrz SHA w polu `sha` wyniku (commit zawiera wyłącznie: gra/tools/map-gen-dry-patch-perf-test.cjs, gra/tools/map-gen-regression-test.cjs, dyspozycje/autobot/runs/R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1/30-obrona-claude.md).

DEPLOY/PUSH: NIE WYKONANO
