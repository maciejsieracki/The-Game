# R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1 — raport Evaluatora (SONNET, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gry)
TEMAT: R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1
GOAL: niezależnie ocenić kandydata ad5803c5c (baza 227ffc9e1c8de8cec8ff3a8dd4273893a4ba0689): wynik diagnozy A/B, bisect, tabela 10 ziaren, allowlista.
ZMIANY/COMMIT: ten raport (jedyny plik tego commita). Kandydat: ad5803c5c.
DEPLOY/PUSH: NIE WYKONANO

## Allowlista
`git diff --name-only 227ffc9e1..ad5803c5c` = 10-operator-claude.md, 6x evidence/ascii-*.txt, evidence/bisect-raw-rounds.txt, evidence/ten-{before,after}.json, gra/tools/pangea-bboxfill-diag.cjs. Zero gra/src, gra/data, istniejących testów, WERSJE.md. OK.

## Odtworzenie (własne, node, bez przeglądarki; medium, standardowy, pangea)
- Kandydat ad5803c5c, 10 ziaren: bboxFill 42=0,8833 123=0,8814 777=0,8757 7=0,8657 2026=0,8742 1=0,8745 2=0,8715 3=**0,8550** 4=0,8731 5=0,8715 (>=0,87: 8/10). Zgodne z raportem z jednym wyjątkiem (ziarno 3, zarzut 1).
- Sekcja `pangea` oryginalnego narzędzia (kopia z gałęzi dispatchów, uruchomiona i usunięta): FAIL na 42/123/777/2026 (0,883/0,881/0,876/0,874), ziarno 7 PASS (0,866); `fails=4`. Narzędzie diagnostyczne daje identyczne wartości (wzór bboxFill/coastRatio zgodny linia w linię).
- 70b559bf6 (przed): 10 ziaren identyczne z ten-before.json (0,8029-0,8321, 0/10 >=0,87).
- 509017412 (po): 10 ziaren identyczne z ten-after.json, w tym ziarno 3 = 0,8588 / 11594 heksów lądu.
- DODATKOWO sprawdzone przeze mnie: 57cc8aded (pierwszy rodzic merge 509017412, tuż przed) ziarna 42, 7 = 0,8321 / 0,8084 = identyczne jak 70b559bf6. Skok następuje więc dokładnie w merge LAND-FRACTION-Q1 (9ae6a5554; gen-helpers.ts +52, generator.ts +4), potwierdzony.
- Ziarno 3 na kandydacie dwa dodatkowe powtórzenia: za każdym razem 0,8550 (stabilne w tym środowisku).
- Poziomy: suwak rzek mierzony na medium (maska lądu nie zależy od rzek wg operatora; rzeki high NIE ZMIERZONO przeze mnie).

## Bramki
- logic-test 213/213, tech-tree-test 20/20, unit-replace-test 21/21 (zgodne z tabelą referencyjną).
- tsc, research-test, combat-test: NIE ZMIERZONO w tym środowisku (brak node_modules: brak modułu `three` i .bin/esbuild; tsc 5.9.3 doinstalowany pokazuje tylko błędy brakującego `three`). Kandydat nie dotyka gra/src, więc wynik nie może się różnić od bazy; luka środowiskowa, nie zarzut.
- Własna mutacja: kandydat nie dodaje testu z asercją (narzędzie bez asercji), więc mutacja testu dowodowego nie dotyczy; weryfikację zastąpiło porównanie narzędzia z surowym wyjściem sekcji (zgodne na 5 ziarnach).

## Zarzuty
1. (drobny, dokładność raportu) Ziarno 3 w tabeli „po": raport/ten-after.json podaje 0,8588 (11594 heksów) i opisuje to jako stan „po"/kandydat, a na kandydacie 227ffc9e1/ad5803c5c wychodzi 0,8550 (12096 heksów); 0,8588 to wynik na 509017412. Raport twierdzi, że kandydat daje liczby identyczne z dc4149b70 — dla ziaren 42/123/777/7/2026 prawda, dla ziarna 3 nie (jest to zgodne ze znanym tematem niedeterminizmu/zmian mapy po 509017412, ale nie jest wyjaśnione). Nie zmienia werdyktu: 8/10 >=0,87 w obu wariantach; średnia „po" 0,8730 → ok. 0,8727.
2. (drobny) Raport podaje coastRatio „po" 4,1-4,5; zmierzone 4,12-4,73 (ziarno 2: 4,7284; ziarno 7: 4,4882). Warunek >3,72 nadal spełniony.
3. (opisowy) Raport opisuje 70b559bf6 → 509017412 jako sąsiednie punkty bisectu, a między nimi jest 8 commitów first-parent (c0f550fe7 … 57cc8aded; dotykają ai.ts, ai-difficulty-bonus.ts, main.ts, newGameFlow.ts). Dzięki mojemu pomiarowi 57cc8aded wiem, że są neutralne dla maski, lecz raport tego nie wykazał (tylko filtr plików). Granica (merge LAND-FRACTION-Q1) jest poprawna.
4. (przyznana przez Operatora, brak dowodu) Skok 0,849→0,822 (idx 42→63; zmiana PlytkieMorze w 6be6be373) nie został wyizolowany; ocena wizualna „bardziej zwarta" oparta na ASCII, bez metryki kształtu poza bboxFill. Werdykt B jest dobrze poparty liczbami (próg skalibrowany na 0,833-0,856, wzrost udziału lądu 0,556→0,593 jest zamierzonym celem commita), ale „B vs A" pozostaje decyzją właściciela o kształcie.
5. (informacyjny) Próg coastRatio był przy wprowadzeniu 3,8 (6f96f0825), dziś 3,72 — raport o tym nie wspomina (próg bboxFill 0,87 jest oryginalny). Brak wpływu na wniosek.

Brak zarzutów blokujących; brak osłabionych testów; brak zmian logiki gry.

## BLOKADY
Brak (luka środowiska dla tsc/research/combat opisana wyżej).
## RUNDY
1/5, Evaluator. Werdykt końcowy należy do Final Control.
## NASTĘPNY KROK
Obrona (HAIKU) odnosi się do zarzutów 1-5 (korekta tabeli ziarna 3 i zakresu coastRatio), potem Final Control.
