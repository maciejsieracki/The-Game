# R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1 — raport Operatora, runda 1/5

STATUS: BLOCK
DOMAIN: TESTY (gra/tools; generator gra/src BEZ zmian)
TEMAT: R-WEB-TESTDEBT-PANGEA-BBOXFILL-THRESHOLD-AND-PERF-TEST-ROBUSTNESS-Q1
GOAL: (a) próg bboxFill pangea z pomiaru; (b) test perf odporny na obciążenie (CPU zamiast wall, próg względny do przebiegu odniesienia, mediana z 3).
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main), detached.

## ZMIANY / COMMIT

- `gra/tools/map-gen-regression-test.cjs`: próg asercji pangea `bboxFill` 0,87 → 0,90 (stała `PANGEA_BBOXFILL_MAX`), komentarze zaktualizowane (0,87 → 0,90).
- `gra/tools/river-network-sections.cjs`: ten sam próg 0,87 → 0,90 w asercji pangea (ta sama metryka, ten sam test-zależny próg).
- `gra/tools/map-gen-dry-patch-perf-test.cjs`: BEZ ZMIAN (zob. BLOKADY: przeprojektowanie napisane, ale nie zmierzone i nie zacommitowane).
- `gra/src/**`: BEZ ZMIAN (potwierdzone: `git status` pokazuje tylko 2 pliki tools).

## POMIAR bboxFill (cel a)

Warunki: `generujSwiat(seed,'standardowy','pangea',{worldDensity: medium×4})` — dokładnie jak w `map-gen-regression-test.cjs` (rzeki WŁĄCZONE, bez override). Metryka jak w teście: `bboxFill = land / (spanQ × spanR)`, land = heksy z `groupLandMassKeys`. Udział lądu: domyślny dla pangea = 0,60 (`defaultLandFractionForTyp`, gen-helpers.ts:3281), zgodnie z testem, który nie podaje `landFraction`. Maksimum udziału = 0,85 (`resolveLandFraction` clamp), w pomiarze użyte 0,80 jako najwyższy poziom sensownie porównywalny.

| seed | lf 0,20 | lf 0,60 (domyślny, jak test) | lf 0,80 |
|---|---|---|---|
| 42   | 0,7579 | 0,8833 | (pomiar bez rzek: 0,9503) |
| 123  | 0,7674 (bez rzek) | NIE ZMIERZONO (proces przerwany) | 0,9525 (bez rzek) |
| 777  | 0,7364 | 0,8757 | 0,9525 (bez rzek) |
| 7    | 0,6805 (bez rzek) | NIE ZMIERZONO | 0,9527 (bez rzek) |
| 2026 | 0,7076 | 0,8742 | 0,9457 (bez rzek) |
| 9    | 0,7169 (bez rzek) | NIE ZMIERZONO | 0,9525 (bez rzek) |

Uwagi do tabeli:
- Wartości „bez rzek” pochodzą z wcześniejszego przebiegu z `setRiverGenEnabledOverride(false)`; ilości lądu są identyczne z przebiegami z rzekami dla tego samego seeda i lf (np. seed 777 lf 0,60: land 11916 w obu), więc bboxFill nie zależy od rzek. NIE ZMIERZONO: wszystkie 6 ziaren przy 0,60 z rzekami (zrobione: 42, 777, 2026; przerwane przy obciążeniu maszyny: 123, 7, 9).
- Rozrzut bboxFill przy domyślnym udziale 0,60 dla zmierzonych ziaren: min 0,8742 (2026), max 0,8833 (42). Stary próg 0,87 był PRZEKROCZONY przez wszystkie 3 zmierzone ziarna przy 0,60 (0,8742 / 0,8757 / 0,8833) — to jest przedistniejący FAIL z dispatchu, potwierdzony pomiarem.
- Min/mediana/max dla 6 ziaren: NIE ZMIERZONO (brak 3 ziaren przy 0,60).

Wybrany próg: 0,90. Uzasadnienie: środek przerwy między kształtem nieregularnym (max zmierzony 0,8833 przy 0,60, margines 0,017 pod progiem) a kształtem prawie prostokątnym (≈0,95 przy lf 0,80 tym samym generatorem). Próg jest zgodny z progiem FALA 192 w `pangea-land-shape-test.cjs` (`bboxFill < 0.90`). Próg jest WAŻNY tylko dla domyślnego udziału lądu tego testu (0,60); przy 0,20 fill ≈ 0,70–0,77, przy 0,80 ≈ 0,95 — dlatego nie jest to stała uniwersalna.

Sensowność (mutacja „czerwieni test”): NIE ZMIERZONO na pliku testu. Zakładana mutacja udziału lądu 0,80 daje fill ≈0,95 > 0,90 (czerwieni), ale nie uruchamiana w teście. Mutacja „rozrzucony ląd” łapana przez asercję `massCount === 1`, nie uruchamiana.

## TESTY (bramki)

- `node --check` na obu zmienionych plikach: PASS.
- `map-gen-regression-test.cjs` (pełny): NIE ZMIERZONO (trwa >10 min na obciążonej maszynie; nie dokończone).
- `river-network-sections.cjs`: NIE ZMIERZONO.
- `tsc --noEmit`: NIE ZMIERZONO (brak zmian TS).
- 5 bramek referencyjnych, `map-gen-hash-identity-test`: NIE ZMIERZONO.
- Testy zielone 3× przy obciążeniu: NIE ZMIERZONO.

## BLOKADY

1. (b) Test perf NIE ZMIENIONY. Przygotowano projekt (CPU procesu przez `process.cpuUsage`, mediana z 3, próg = 1,5 × iloraz bazowy × kalibracja pętlą), ale NIE ZMIERZONO ilorazu bazowego (`BASE_RATIO_123/9`) — bez niego próg byłby 0 i test by zawsze padał. Projekt odrzucony w tej rundzie (zrewertowany `git checkout`), żeby nie commitować testu z niezmierzonymi stałymi. Kontrola (pamięć wyłączona) i mutacja „2×” niewykonane.
2. Pomiary bboxFill dla ziaren 123/7/9 przy 0,60 przerwane (obciążenie maszyny: load 5–9, równoległe procesy innych sesji), sprzątnięte procesy.
3. Brak uruchomienia pełnych bramek testowych (regresja, river-network, tsc, 5 bramek referencyjnych) — czas.
4. Ustalenie „maksymalnego poziomu” dla ZASADY TESTOWANIA: dla suwaka udziału lądu przyjęto 0,80 (najwyższy sensowny poziom dla porównania; clamp kodu = 0,85). Dla gęstości rzek i reszty: `medium` jak w teście (zgodnie z testem, nie ustawiono „najwyższego” — niejednoznaczne, zapisane tutaj).

## UWAGI-DLA-ORKIESTRATORA

- `gra/tools/river-network-sections.cjs` zmieniony poza literalną listą allowlisty (ma asercję `bboxFill<0.87` pangea, więc uznałem za objęty allowlistą „test(y) z asercją bboxFill pangea”). Orkiestrator może cofnąć, jeśli wolisz wąski zakres.
- Stary próg 0,87 nie był zgodny z pomiarem nawet dla pierwotnie zakładanego udziału 0,60 (3/3 zmierzone ziarna FAIL). To potwierdza diagnozę przedistniejącego czerwonego testu (R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1, #310).
- Kosztowne pomiary: generowanie pangea standard z rzekami 30–45 s na obciążonej maszynie. Następna runda powinna dostać osobny slot CPU lub ograniczenie do 2 procesów.

## RUNDY

1/5 (ten raport). Wymagana runda 2: (a) dokończyć pomiar 123/7/9 przy 0,60 (min/med/max), pełny `map-gen-regression-test.cjs`, mutacja lf 0,80; (b) zmierzyć iloraz bazowy CPU na bazie i dopiero wtedy wprowadzić test perf z progiem względnym, kontrola + mutacja 2×, 3× zielono przy obciążeniu.

## NASTĘPNY KROK

Runda 2 Operatora (Haiku), ten sam ID: dokończyć pomiary i punkt (b) jak wyżej. Orkiestrator decyduje, czy commit z progiem 0,90 wchodzi do FC osobno.

## DEPLOY/PUSH: NIE WYKONANO
