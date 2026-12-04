# R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1 — Final Control (Claude)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (pomiar generatora map; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1
GOAL: porównanie generatora map baza dc4149b70 vs kandydat SEED1ND 86932f8fd na sekcjach, tak by Q59 czytał skutek na świat i na czas razem.

ZMIANY/COMMIT: kandydat do integracji 9d1eeec4d (gałąź na bazie dc4149b70). Różnica względem dc4149b70: wyłącznie `gra/tools/map-gen-regression-sections.cjs` (+460) oraz `dyspozycje/autobot/runs/R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1/**` (76 plików evidence + raporty 10, 30). Zero zmian w gra/src, gra/data, WERSJE.md (sprawdzone `git diff --name-only dc4149b70 9d1eeec4d`). Allowlista zachowana.

## Weryfikacja zakresu
- UWAGA: `git merge-base --is-ancestor 86932f8fd 9d1eeec4d` = NIE (merge-base = dc4149b70). To zgodne z dodatkiem dispatchu: gałąź tematu jest na BAZIE dc4149b70, a kandydat 86932f8fd jest tylko mierzonym kodem (Operator przełączał checkout). Naiwny diff 86932f8fd..9d1eeec4d pokazuje kasowanie cudzych evidence i seed-world-* — to artefakt rozbieżności gałęzi, nie zmiana kandydata. Integrować tylko narzędzie + runs/** (nie merge-tree z 86932f8fd jako rodzicem).

## Własne bramki (surowe wyjście, 9d1eeec4d, świeże `npm ci --ignore-scripts`)
- `npx tsc --noEmit`: 0 błędów (brak wyjścia).
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0. Zgodne z punktami odniesienia.
- Testy tematu: `--list` (36 sekcji, w tym warianty :high i metryki per typ/gęstość); `kontrakt` PASS (mutacja czasu → WARN, mutacja poprawności → FAIL, 0 fails); `chat-skarby:high` PASS 70/70 w 119,6 s (zgodne z logiem obrony 117,9–118,3 s).
- Spot-check evidence: SECTION_RESULT w base-high/cand-high zgodne z raportem 30 (czasy:high WARN 2 na obu, determinizm A=B hash 106784aa vs bc6b875c, pangea:high fails=4 na obu, metryki:kontynenty:high@123 167 s); `siec-doplywy:medium:kontynenty` baza 383 s vs kandydat 845,7 s; riversFill 551 165 ms w logu kandydata.
- Maksimum (zasada testowania): rivers=high uznane za maksimum gęstości rzek i zmierzone dla czasy/determinizm/pangea/chat-skarby/metryki kontynenty+pangea (baza vs kandydat). Forest/desert/relief high oraz trudność chat-skarby powyżej Normal: NIE ZMIERZONO.

## Ocena zarzutów Evaluatora i odpowiedzi obrony
1. Kryterium „<10 min” niespełnione (siec-doplywy:medium:kontynenty@123 ~618 s, metryki:kontynenty 801 s): ODDAL (uwaga, nie FAIL). Podział per ziarno został dodany (metryki@seed; siec-doplywy@seed już istniał). Pojedynczej generacji nie da się rozbić narzędziem; przyczyną jest zmierzona regresja kodu kandydata (riversFill @123 ~61 s → ~551 s, powtarzalna: dwa przebiegi + kontrola bazy), a to jest właśnie wynik pomiaru, nie wada narzędzia. Naprawa wymaga zmiany gra/src, wyłączonej z tematu (#294 RIVSLOW). Obrona jest uczciwa i poparta logami.
2. Maksimum tylko medium: PRZYJĘTE przez obronę i zweryfikowane (warianty :high istnieją i dały wyniki). Luki (forest/desert/relief, medium metryki@123) jawnie oznaczone NIE ZMIERZONO — ODDAL jako nota.
3. „±10%” zaniżało rozrzut: PRZYJĘTE i poprawione w raporcie 30 (pangea medium głównych rzek −28%..+33%, high −21%..−24%; kontynenty high ±9%). Raport 10 ma stare sformułowanie; obowiązuje raport 30 — nota dla Q59.
4. Etykiety bez wymiaru czasu: PRZYJĘTE; tabela medium raportu 30 łączy świat i czas. Nota: kandydat NIE łamie żadnej asercji, ale przy rivers=medium wydłuża generację na ziarnie 123 (ziemia @123 riversFill 15 s → 287 s, kontynenty 61 s → 551 s); przy rivers=high 1,7× (41 → 70 s).

Żaden zarzut nie uzasadnia FAIL: narzędzie działa, zakres czysty, liczby odtwarzalne; niespełnione kryterium czasu jest wynikiem merytorycznym tematu.

## Wniosek dla Q59 (tylko fakty)
- Żadna asercja generatora nie zmienia wyniku przez kandydata (przedistniejące czerwone: pangea bboxFill 4/5 i rzeki-sciezki high wyspy seed 777 na bazie).
- Kształt lądu identyczny; sieć rzek na tych samych ziarnach inna (kilka do ~30%).
- Regresja czasu generacji rivers=medium na ziarnie 123: do diagnozy (#294) przed FALĄ SEED1ND.

BLOKADY: brak blokad procesu; kryterium <10 min na `siec-doplywy:medium:kontynenty@123` niespełnione (wymaga zmiany gry). NIE ZMIERZONO: metryki:kontynenty:medium@123, forest/desert/relief high, trudność > Normal.
RUNDY: FC po 2 rundach Operatora/Obrony (5 max).
NASTĘPNY KROK: integracja orkiestratora (narzędzie + runs/** na bazie dc4149b70/main), potem #294 RIVSLOW i Q59.
DEPLOY/PUSH: NIE WYKONANO
