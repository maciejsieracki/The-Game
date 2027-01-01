# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-SKRYPT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175. Obrona po Evaluatorze r1: odpowiedź na zarzuty 1-4, naprawa tego, co trafne, i dowody. Zakres: tools/** i katalog runu.
ZMIANY/COMMIT: allowlista zachowana. Zmienione: tools/bramki-przed-push.mjs (summarize: gaps.wszystkie, exit 2 dla pustego wyniku w --wszystkie; main przekazuje opts.wszystkie), tools/bramki-przed-push.test.mjs (nowy test „an empty run is exit 2 only in --wszystkie”), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SKRYPT-20261231/10-operator-r1.md (korekta dwóch zdań: M2 i opis exit 2), 12-obrona-r1.md. Commit w worktree claude-wip/d5-bskr (SHA w polu commit raportu). Bez zmian w gra/, bez zmian mapy bramek. git diff --check: rc=0. Nie pushowano, nie mergowano, nie tworzono PR.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — zdanie Operatora „2 przy ... pustym wyniku” było nieprawdziwe dla summarize([]) (gałąź `results.length === 0` zwracała 0; tools/bramki-przed-push.mjs, dawniej ~linia 341). Naprawa: gałąź `results.length === 0 && gaps.wszystkie` zwraca exitCode 2 z komunikatem „WYNIK: --wszystkie nie uruchomilo zadnej bramki (pusta mapa)”; main przekazuje `wszystkie: opts.wszystkie` (tools/bramki-przed-push.mjs, wywołanie summarize przy końcu main). Dowód: test „K2 summary: an empty run is exit 2 only in --wszystkie …” zielony (summarize([], {wszystkie:true}).exitCode === 2; summarize([]).exitCode === 0). Pełna suita tools/**/*.test.mjs: 25/25 plików zielonych. Świadomie NIE zmieniono trybu domyślnego: pusty wynik bez --wszystkie (zmiana bez bramek, np. sama dokumentacja) zostaje rc 0 z „brak bramek dla tych zmian”; opisane w 10-operator-r1.md jako decyzja do potwierdzenia przez właściciela.
2. PRZYJMUJĘ — wpis M2 w 10-operator-r1.md przeformułowany: gałąź „brak narzędzia” w runGate (tools/bramki-przed-push.mjs, wiersz 493, status NIE SPRAWDZONO) zamieniona na ZIELONA → 4 testy czerwone; po przywróceniu pliku (cmp OK) 77/77 zielone. Wynik mutacji zweryfikowany ponownie w tej rundzie.
3. DO DECYZJI CZŁOWIEKA — zarzut dotyczy procesu, nie kodu: czy wymagać powtórzenia pełnego biegu `--wszystkie --bez-dlugich` (koszt cargo: bridge-contract-engine ok. 262 s real, engine-inputs-clippy ok. 49 s). Wytwór tego nie rozstrzyga. Dowód dla zmiany w tej rundzie: zmiana dotyka wyłącznie gałęzi `results.length === 0`, a pełny bieg ma 51 wyników, więc ścieżka nie jest osiągalna; pełnego biegu w tej rundzie nie powtórzono. Plan (bez cargo) po zmianie: `node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --plan --base HEAD` → rc=0.
4. DO DECYZJI CZŁOWIEKA — zarzut jest trafny co do faktu, ale naprawa wykracza poza zakres poz. 175 i wymaga zmiany projektu strażnika. Dowód luki (eksperyment w kopii, przywrócony, cmp OK): usunięcie `node tools/dom-harness/run-k09a-deps.mjs &&` z polecenia bramki frontend-v2-harnesy-kb (tools/bramki-przed-push.map.json, linia ok. 257) zostawia testy K2 zielone 77/77. Przyczyna: kroki bez --pin-dir są zgłoszone jako rozbieżności w map.json (np. linia 717, wzorzec „node tools/dom-harness/run-k09a-deps.mjs”), a test „K2” (tools/bramki-przed-push.test.mjs, ok. linia 746) dopasowuje je po samym tekście; test „K2 pin” (ok. linia 780) sprawdza lokalne łańcuchy tylko dla wzorców z --pin-dir. Próba rozszerzenia testu „K2 pin” na wszystkie rozbieżności (eksperyment, przywrócone) daje czerwień dla „cargo audit --json” w dependency-audit.yml (brak lokalnej bramki i brak opisu w mapie), więc zwykłe rozszerzenie nie wystarcza: wymaga decyzji o modelu strażnika. Nie wprowadzono zmiany.

DODATKOWE ZMIANY I WERYFIKACJA TEJ RUNDY:
- node --test tools/bramki-przed-push.test.mjs: 77/77 (przed obroną 76/76 + nowy test).
- node --test tools/bramki-dlugie.test.mjs: 11/11.
- Wszystkie 25 plików tools/**/*.test.mjs: zielone (25 ok, 0 bad).
- node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --plan --base HEAD: rc=0.
- git diff --check: rc=0.
- Czas CPU/real: nie mierzono w tej rundzie (brak cargo).

BLOKADY: brak technicznych blokad. Pełne bramki frontend-v2 nadal NIE SPRAWDZONE w worktree (brak src-tauri/frontend-v2/node_modules i obiektów pinów), jak w raporcie Operatora; poza zakresem tej obrony.

DECYZJE DLA WŁAŚCICIELA (nie rozstrzygane przez wytwór):
- D-a: czy pusty wynik bez --wszystkie ma zwracać 2 (obecnie 0 dla zmian bez bramek).
- D-b: czy wymagać pełnego biegu --wszystkie po każdej zmianie tools/ (koszt cargo).
- D-c: czy rozszerzyć strażnik K2 o kroki frontend-v2 bez --pin-dir (luka potwierdzona eksperymentem).

RUNDY: 1/10 (obrona r1; bez dalszych rund, jeśli Evaluator przyjmie powyższe)
NASTĘPNY KROK: Evaluator r2 (powtórzenie testów tools/bramki-przed-push.test.mjs i planu; ocena odpowiedzi D-a..D-c przez właściciela) → Final Control → integracja przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
