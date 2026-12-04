# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — obrona Operatora (po rundzie 1, kandydat e236d541c)

STATUS: BLOCK (obrona: zarzuty przyjęte; brak nowego pomiaru w tej rundzie; zero zmian w `gra/src/**` i `gra/data/**`)
DOMAIN: GAME (diagnoza), ograniczona harnessem
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
BAZA: dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main); kandydat e236d541c8b5837882a695ec844bcdedc8ed1c2e
GOAL: rozstrzygnąć ZMIERZENIEM, czy AI przestaje atakować po turze 3 mimo wojny i jednostek przy stolicy gracza (błąd AI), czy to artefakt scenografii setWar/addUnit.

## Odpowiedź na zarzuty Evaluatora

Zasada: brak dowodu = PRZYJMUJĘ. W tej rundzie nie uruchamiano nowych przebiegów harnessu (przebiegi live są długie i wymagają osobnego, zatwierdzonego obejścia zawieszenia endTurn, patrz zarzut 8), więc żaden zarzut nie został obalony pomiarem. Wszystkie zarzuty wymagające nowych danych zostają PRZYJĘTE i wskazują zakres kolejnej rundy.

1. **Brak werdyktu (kryterium binarne): PRZYJMUJĘ.** Runda 1 nie dała werdyktu błąd/artefakt. Raport pozostaje BLOCK. Tabela tur 3–12 nie została zakończona (patrz 2 i 8).
2. **Scenariusz zmierzony tylko do T6: PRZYJMUJĘ.** Pliki `scen-777-t8.json` i `scen-777-t12.json` mają po 6 wierszy (T1–T6); nazwa `t8`/`t12` jest myląca i nie odpowiada zawartości. Okno T6–T12 jest niezmierzone. Nazwy plików zostają zachowane jako surowe wyniki rundy 1, bez przypisywania im długości, której nie mają.
3. **Brak kontroli naturalnej z wojną (≥20 tur): PRZYJMUJĘ.** `ctrl-777-t30.json` (17 wierszy) pokazuje status „neutralni” w każdej turze, 0 ataków, 0 wojen. Nie ma więc bazy porównawczej dla liczby okien/bitew w T3–T30. Karencja/limit wojen nie jest wyjaśniona.
4. **Brak ziarna 4242 i trybu ręcznego (FALA 955): PRZYJMUJĘ.** Nie mierzono. Nie wykonano w tej rundzie.
5. **Przyczyna braku ataku nie ustalona (cel, siła, rozejm, cooldown, tryb obronny, ścieżka, garnizon): PRZYJMUJĘ.** Runda 1 podaje jedynie `meNear=0` od T5 (`scen-777-t12.json`: T5 i T6 `meNear=0`, `att=0`, `aiNear=2`). Nie zebrano `warPlanDiagnostic` / `__lastWarCampaignPlanDiagnostic` ani analizy garnizonu wg `ai-city-garrison.ts`. Brak ataków w T6+ NIE jest wyjaśniony brakiem celu, bo T6+ nie zostało zmierzone (zob. zarzut 6).
6. **Obserwacja 1 jest przedwczesna (jeden ziarno, okno T4–T5): PRZYJMUJĘ, hipotezę wycofuję.** Atak AI w T4 (2 rozkazy) jest zmierzony; w FALI 955 atak był w T3. Różnica nie jest wyjaśniona. Stan wejściowy (`setWar` po endTurn T3) może inaczej ustawiać karencję. Obserwacja 1 zostaje oznaczona jako NIE POTWIERDZONA w obu kierunkach.
7. **Wpisy z `hp=0` w `meNear`: PRZYJMUJĘ.** W `ctrl-777-t8.json` `hp0>=1` w każdej turze; w `scen-777-t12.json` T4 `hp0=1`. Cel ataku AI w T4 (`diffbonus_1_0_new953`) może być martwym wpisem, więc ocena „atak na realną jednostkę” jest NIEPEWNA. W working tree widać niezacommitowaną zmianę harnessu (`gra/tools/ai-war-noattack-diag-live.cjs`, filtr `alive = hp > 0`, osobna lista `deadNear`). NIE została ona zweryfikowana w tej rundzie, więc NIE jest częścią tego commita i nie jest dowodem. Wymaga przebiegu z tą zmianą i kontroli, czy martwe wpisy znikają z `getUnits`.
8. **Zawieszenie endTurn niezdiagnozowane: PRZYJMUJĘ.** Pola `stall` w `scen-777-t12.json` (T6) i `ctrl-777-t30.json` (T17): `inProg=false`, tura się nie zmienia, także bez wojny. Harness dostał tylko zrzut po 120 s, bez usunięcia przyczyny. Przyczyna nie jest ustalona (kandydaci: `canPlayerInitiateEndTurn`, otwarte okno podsumowania). Bez tego przebiegi nie dochodzą do wymaganej długości.
9. **Bundle poza repo (esbuild + patch w scratchpadzie): PRZYJMUJĘ.** Odstępstwo od dispatchu (dispatch wskazywał `vite build` w `/tmp/<własny>`). Bundle nie jest wersjonowany i nie jest dostępny dla Evaluatora. Powtarzalność zależy od niezacommitowanego artefaktu. Dla kolejnej rundy wymagany jest odtwarzalny skrypt budowy w repo (bez `npm run build` w `gra/`) albo jawny opis polecenia esbuild z hashem wejścia.
10. **Poziom maksymalny niepotwierdzony: PRZYJMUJĘ.** Przebiegi użyły `MAX_PARAMS` z harnessu (Trudny, koszty Wysoki, dyplomacja trudna, kultura trudna, barbarzyńcy trudni, rzeki Dużo, civTypesCount 14, mapa Mała, 9 rywali). Nie sprawdzono, czy `generals-max-level.cjs` daje inne wartości. Zgodnie z ZASADĄ TESTOWANIA maksimum musi być potwierdzone albo jawnie uzasadnione w kolejnej rundzie. Do tego czasu NIE rozstrzygam, który poziom jest maksymalny.
11. **Brak mutacji/testu dowodowego: PRZYJMUJĘ.** Wariant „zero zmian w grze” jest zachowany. Artefakt diagnostyczny (zarzuty 1–5) nie został dostarczony, więc wariant nie jest spełniony.

## TESTY

- W tej rundzie NIE URUCHOMIONO nowych przebiegów (brak wyników do podania). Wyniki wyłącznie z rundy 1 (surowe pliki w `data/`).
- Bramki (`tsc`, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, ai-test): NIE URUCHAMIANO, brak zmian w `gra/src/**` i `gra/data/**`.
- Wartości liczbowe z tabeli rundy 1 pozostają bez zmian (`scen-777-t12.json`: T4 2 ataki, T5 `meNear=0`).

## ZMIANY/COMMIT

- Commit obrony zawiera wyłącznie ten plik raportu: `dyspozycje/autobot/runs/R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1/30-obrona-claude.md`.
- NIE dodano niezacommitowanej zmiany `gra/tools/ai-war-noattack-diag-live.cjs` (obecna w working tree przed startem tej rundy, nie zweryfikowana; zob. zarzut 7).

## BLOKADY

- Zawieszenie endTurn (zarzut 8) uniemożliwia dojście do T12 i T20+ w harnessie live.
- Brak odtwarzalnego bundla (zarzut 9) i niepotwierdzony poziom maksymalny (zarzut 10).
- Nierozstrzygnięty status wpisów `hp=0` (zarzut 7).

## RUNDY

2/5 (obrona rundy 1). Werdykt nadal nieosiągnięty.

## NASTĘPNY KROK

1. Naprawa/diagnoza zawieszenia endTurn (bramka `canPlayerInitiateEndTurn` i okno podsumowania) jako osobny temat albo w tej samej rundzie z dowodem.
2. Odtwarzalny skrypt budowy bundla w repo (bez `npm run build` w `gra/`).
3. Potwierdzenie maksimum poziomów (`generals-max-level.cjs`) i wpisu `hp=0` (filtr `alive`) przed pomiarem.
4. Pomiar: scen 777 i ctrl 777 oraz ziarno 4242, do T12 (scen) i do ≥20 tur naturalnej wojny (ctrl), z tabelą tur 3–12 i wartościami `warPlanDiagnostic`.

DEPLOY/PUSH: NIE WYKONANO
