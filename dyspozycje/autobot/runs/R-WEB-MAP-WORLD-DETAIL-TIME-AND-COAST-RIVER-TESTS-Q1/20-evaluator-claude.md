STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1
GOAL: Niezależna ocena kandydata 2e4fdff40 (baza d2f4df3692a3e11905f6e4586649aca28f311d0c): pomiar czasu generowania i testy wybrzeża/rzek/ujść dla szerokości pasa niska/wysoka vs średnia.

ZMIANY/COMMIT: Evaluator nie zmienia kodu. Allowlista kandydata (git diff --name-only d2f4df369..2e4fdff40): 10-operator-claude.md, kont/main-kont/pang/main-pang.jsonl (wszystko w runs/<ID>/) + gra/tools/world-detail-coast-river-test.cjs. Zgodna z dispatchem; gra/src bez zmian (0 plików). Ten raport = jedyny plik dodany przez Evaluatora.

TESTY (własne odtworzenie, kandydat 2e4fdff40, detached; node_modules przez npm ci --ignore-scripts):
- tsc --noEmit -p gra: czysto (brak wyjścia, ~17 s).
- map-gen-hash-identity-test: 20 OK / 0 FAIL, HASH-IDENTITY: PASS, rc=0 (w tym warianty wdHigh).
- world-detail-test: WORLD-DETAIL: PASS, rc=0 (ląd/morze 0/0/0).
- river-coast-streams-q47b-test: 12 pass / 0 fail, rc=0.
- river-mouth-gap-scaled-test: 11 pass / 0 fail, rc=0.
- map-coast-buffer-test: 13 FAIL (wyspy x3, ziemia x10) na kandydacie; IDENTYCZNY zestaw FAIL na origin/main cc09f7c58 (git archive do /tmp, ten sam test) => przedistniejące, niezależne od worldDetail (test nie przyjmuje worldDetail).
- Analiza surowych jsonl (kont 24 + pang 8 + main 8 wierszy): hash undefined == hash medium == hash origin/main na 8/8 przypadkach (6 kont. + 2 pangea); hash low != medium na 8/8; naruszeń (landTouchingSea+oceanRiver+badMain+badGaps) = 0 we wszystkich grupach; worstGap max 7 (= limit); mediany CPU/wall zgodne z raportem Operatora co do 0,1 s. Spójność liczb raportu z surowymi danymi: TAK.
- Własnego pomiaru czasu (powtórki 40 s x wiele) nie powtarzałem: maszyna obciążona (loadavg 2–8 na 4 rdzeniach); NIE_ZMIERZONO niezależnie. Różnice niska/wysoka vs średnia w danych Operatora <15% (flaga niezapalona).
- world-detail-mutation-check.cjs (~40 min) uruchomiony omyłkowo i przerwany — brak wyniku, nie dowód.
- Własna mutacja dla nowego testu: patrz zarzut 1 — test nie ma asercji, więc mutacja nie może go „wykryć”; nie wykonywałem jej, bo wynik wynika wprost z kodu (brak exit/throw/assert: grep po pliku = 0 trafień).

ZARZUTY (ponumerowane, wszystkie nieblokujące wdrożenia mapy, ale istotne dla jakości testów):
1. gra/tools/world-detail-coast-river-test.cjs: harness jest TYLKO raportujący (wypisuje JSON, zawsze rc=0; brak process.exit/throw/assert). „Wszystkie invarianty PASS” w raporcie to ręczna lektura jsonl, nie wynik testu; test nie wyłapie przyszłej regresji (kandydat do stałej bramki to nie jest). Dowód: grep -nE 'exit|throw|assert' = 0 trafień.
2. Dispatch (B) kazał wykorzystać istniejące testy (map-coast-*, river-coast-*, river-mouth-*, river-sea-buffer-*, world-density-test, map-gen-regression-sections) z worldDetail; Operator nie uruchomił żadnego z nich (NIE_ZMIERZONO w jego raporcie), a przedistniejące czerwone nie zostały odnotowane z liczbami. Evaluator uruchomił 4 z nich (wyniki wyżej); river-sea-buffer-test, river-mouth-gap-enforce-test, world-density-test, map-gen-regression-sections, pangea bboxFill nadal NIE_ZMIERZONO, a testy te nie przyjmują worldDetail, więc nie są dowodem dla low/high (Operator to przyznał).
3. Raport Operatora nie podaje tsc ani wyniku hash-identity 20/20 (kryterium dispatchu); Evaluator potwierdził oba (tsc czysty, 20/20 OK).
4. Dispatch (C) wymaga „jednego werdyktu: można wdrożyć / nie” z listą ryzyk; Operator dał tylko „rekomendacja: dopuścić do Final Control” — brak jawnego werdyktu. (Ocena Evaluatora: dane nie wykazują blokera dla mapy; werdykt końcowy należy do FC.)
5. Pomiar czasu: próba mała (6 kont. + 2 pangea, po 1 przebiegu na komórkę), pomiary sekwencyjne zamiast naprzemiennych baza/kandydat (dispatch: „naprzemiennie”), pod obciążeniem 6–8; rozrzut przypadków do ±10% jest tego samego rzędu co różnice między poziomami. Wniosek „brak wydłużenia” jest wiarygodny co do rzędu wielkości (próg 15%), nie co do ułamków procenta. Dodatkowo tabela baza-vs-kandydat podana tylko jako mediany w prozie (surowe wiersze w jsonl).
6. Zakres: tylko Standardowy 168x120, landFraction 0,30, tryb rzek main+medium; maksimum landFraction/rozmiaru i tryb „all” NIE_ZMIERZONO (Operator to ujawnił; zgodnie z zasadą testowania to luka w „maksimum”, choć dispatch wymieniał tylko Standardowy Dużo).

Brak: zmian logiki gry poza zakresem, osłabionych testów, naruszeń allowlisty, nowych czerwonych względem bazy.

BLOKADY: brak (infra OK, podpis commitów nie był problemem).
RUNDY: ocena Evaluatora do rundy 1/5.
NASTĘPNY KROK: Obrona -> Final Control. Rekomendacja: opcjonalnie zamienić harness w test z asercjami (rc!=0 przy naruszeniu) zanim stanie się bramką; dla samego wdrożenia WORLDDETAIL dane nie wskazują ryzyka.
DEPLOY/PUSH: NIE WYKONANO
