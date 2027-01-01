STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone. Różnice tekstu portu względem weba poprawić W PORCIE, 1:1 jak web przy pinie 07d2fbd72 (CLAUDE.md zasada 13; bez pytania właściciela).
ZMIANY/COMMIT: 3cd8bb19e0 (D5-144b k04c/k04d r4) — pliki: locales/pl/ui-city.ftl, locales/en/ui-city.ftl, src-tauri/frontend-v2/src/ui/cityPanel/k04c-{kultura,model,porzadek,wyzywienie,zamoznosc}.ts, k04d-{gospodarka,kultura,zycie}.ts (komentarze pinu), tools/dom-harness/{run-k04c-units,run-k04d-units,mutate-k04d-units}.mjs, tools/i18n-web-divergence.json. Allowlista zachowana; gra/ nietknięte; git add konkretnych plików; git diff --check czysty.
TESTY:
- run-k04d-units: wektory=81 zielone=81 bledne=0 EXIT 0 (po zmianach; przed zmianami też 81/81).
- run-k04c-units: wektory=85 zielone=85 bledne=0 EXIT 0.
- mutate-k04d-units: przed naprawą SETUP-błąd (exit 2, mutant „z handlu (szac.)” nie znajdował tekstu w porcie — błąd istniał też na HEAD, bo porty nie mają literału); po przepięciu mutanta na rzeczywistą linię portu (k04d-gospodarka.ts:194): mutacje=24 wykryte=24 niewykryte=0 EXIT 0.
- mutate-k04c-units: mutacje=37 wykryte=37 niewykryte=0 EXIT 0.
- i18n-ticket-number.test.mjs: OK; node --test i18n-parity + i18n-overlay: pass 19 fail 0.
- Cargo: NIE uruchamiano w tej rundzie (poza zakresem zarzutów FC r3; zarzut 4 = bramka przed READY_FOR_DEPLOY).
- CARGO_TARGET_DIR: nie tworzono, nic do usunięcia.
BLOKADY:
1. K1 (defenseNeeded) — CZĘŚCIOWO NAPRAWIONE, NIE ZAMKNIĘTE: 
   a) wykonane: pin w komentarzach k04c/k04d (harnessy i src/ui/cityPanel/k04c-*.ts, k04d-*.ts) przepięty z edb8fb56 na 07d2fbd72; trzy rozbieżności z FC przepięte na web 07d2fbd72:
      - „Udział handlu” → „Udział podatku” (web 07d2fbd72 gra/src/ui/cityPanel.ts:6126: `gridDetailRow(g1, 'Udział podatku', ...)`);
      - „30% handlu netto → nauka” → „30% podatku netto → nauka” (ten sam wiersz, `${split.procentNauka}% podatku netto → nauka`);
      - „→ z handlu (szac.)” → „→ z podatku (szac.)” (web 07d2fbd72 cityPanel.ts:6127);
      - „Podział Podatku” (run-k04d-units.mjs:217) — zgodne z web 07d2fbd72 cityPanel.ts:6076 `Podział ${daninaLblGen}` (daninaLblGen=„Podatku”); port (k04d-gospodarka.ts:140) daje tę samą wartość, bez zmiany.
      Port zmieniony: locales/pl/ui-city.ftl:618-620 (k04d-gospodarka-udzial-handlu / -handlu-netto-nauka / -z-handlu-szac) i odpowiedniki locales/en/ui-city.ftl:608-610 (Tax share / % of net tax → science / from tax (est.)). Klucze nazwane „handlu” zostawiono (bez zmiany kodu).
   b) NIE wykonane: numery linii `:NNNN` w komentarzach wektorów (run-k04c-units.mjs, run-k04d-units.mjs) oraz w nagłówkach k04c/k04d-*.ts nadal są z edb8fb56. Funkcje przesunęły się w 07d2fbd72 (pomiar `function <nazwa>` w gra/src/ui/cityPanel.ts):
      buildKulturaDetailCard 3836→4018; buildPorzadekDetailCard 3427→3609; buildRacjeWzrostDetailCard 5474→5663; buildWealthDetailCard 4824→5006; buildTopBarPracaDetailCard 5770→5959; buildTopBarKulturaDetailCard 5949→6138; buildTopBarZywnoscDetailCard 5582→5771; buildTopBarZlotoDetailCard 5824→6013; buildTopBarNaukaDetailCard 5904→6093; religiaSzPunkty 3050→3222; resolveEmpireSnap 1637→1797.
      Nagłówki obu run-*.mjs dostały jawną uwagę „numery :NNNN nie przemierzone do 07d2fbd72”. Wymagane: przemierzyć każdy `:NNNN` do 07d2fbd72 (lub zapisać `07d2fbd72:NNNN` po weryfikacji treści) — to zadanie następnej rundy. Do tego czasu K1 („plik:linia przy pinie 07d2fbd72”) nie jest spełnione dla pozostałych wektorów.
2. i18n-web-divergence.json — NAPRAWIONE: 21 wpisów k04c-*/k04d-* ma reason przywrócony z bazy 606850b355 (diff względem bazy nie zawiera już zmian w kluczach k04c/k04d; pozostałe zmiany w pliku są poza zakresem tej rundy, patrz pkt 5).
3. Zarzut 1 (liczby) — POMIAR, do przeniesienia do raportu zbiorczego: baza 606850b355 → 4c80747fd6 = 391 plików (`git diff --name-only 606850b355 4c80747fd6 | wc -l`); baza → HEAD przed tą rundą = 392; baza → HEAD po commicie 3cd8bb19e0 = 403 (`git diff --name-only 606850b355 HEAD | wc -l`). Katalog runu: 9 plików (4c80747fd6, `git ls-tree --name-only`), 10 plików (HEAD przed commitem raportu r4; ten raport dodaje 22-operator-r4.md, więc po commicie raportu = 11). Miara: liczenie przez `git diff --name-only` / `git ls-tree --name-only`, nie ręcznie.
4. Zarzut 2 (k-odstepstwa.mjs:4 pin 07d2fbd72) — ODDALONY przez FC (stan na HEAD już poprawny); nic nie zmieniano.
5. Zarzut 3 (69 pozostałych zmienionych wpisów i18n-web-divergence.json spoza K04) — DO DECYZJI CZŁOWIEKA; nie ruszano (poza zakresem r4). Liczba kluczy K04 w tym pliku, które były zmienione względem bazy: 21 (wszystkie przywrócone).
6. Zarzut 4 (bramka cargo na scalonym SHA, 45 plików .rs z merge hkbm-fc) — NIE WYKONANO w tej rundzie (wymóg przed READY_FOR_DEPLOY, nie wada r4). Wymaga osobnej bramki cargo z CARGO_TARGET_DIR w worktree, usuwanego po bramce.
7. Uwaga procesowa: trailer commitu — zastosowano Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session zgodnie z atrybucją systemową, a nie wiersz `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu r4. Do decyzji orkiestratora, jeśli dispatch ma pierwszeństwo.
RUNDY: 4/10 (ta runda: 4). Limit 10 nie osiągnięty.
NASTĘPNY KROK: runda 5 (Operator): przemierzyć wszystkie `:NNNN` w run-k04c-units.mjs, run-k04d-units.mjs i nagłówkach k04c/k04d-*.ts do 07d2fbd72 (mapowanie funkcji jak wyżej), potwierdzić wartości względem web 07d2fbd72, uruchomić oba harnessy i mutacje; decyzję o pozostałych 69 wpisach divergence i bramkę cargo zostawić orkiestratorowi.
DEPLOY/PUSH: NIE WYKONANO
