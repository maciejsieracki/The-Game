STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone. Różnice tekstu portu względem weba poprawić W PORCIE, 1:1 jak web przy pinie 07d2fbd72 (CLAUDE.md zasada 13; bez pytania właściciela).
ZMIANY/COMMIT: obrona r4 na bazie 119df797922e5c978e8cd4124467b66039a02d37 (HEAD gałęzi claude-wip/d5-k04cd przed obroną; pełny SHA commita obrony: pole commit w StructuredOutput / `git log -1`). Allowlista: src-tauri/frontend-v2/src/ui/cityPanel/k04c-{kultura,model,porzadek,wyzywienie,zamoznosc}.ts, src-tauri/frontend-v2/src/ui/cityPanel/k04d-{gospodarka,kultura,zycie}.ts, src-tauri/frontend-v2/tools/dom-harness/run-k04c-units.mjs, run-k04d-units.mjs, src-tauri/frontend-v2/tools/i18n-web-divergence.json, locales/pl/ui-city.ftl, locales/en/ui-city.ftl, katalog runu. gra/ nietknięte. Pliki dodawane przez `git add` konkretnych ścieżek. Plik 23-evaluator-r4.md (nieśledzony, napisany przez Evaluatora) NIE jest częścią tego commita.

## Odpowiedzi na zarzuty Evaluatora r4

1. PRZYJMUJĘ — przemierzono wszystkie odwołania `:NNNN` i `:NNNN-MMMM` (230 wystąpień) w run-k04c-units.mjs, run-k04d-units.mjs oraz nagłówkach k04c-*.ts i k04d-*.ts do gra/src/ui/cityPanel.ts @ 07d2fbd72.
   Metoda: mapowanie numerów linii przez hunki `git diff -U0 edb8fb56 07d2fbd72 -- gra/src/ui/cityPanel.ts`. Każde przemapowanie zweryfikowane równością treści linii (po normalizacji spacji) w edb8fb56 i w 07d2fbd72: 226 wystąpień przeszło automatycznie.
   4 linie zmienione treściowo w 07d2fbd72 przemapowano ręcznie, każda w obrębie hunka: 3530→3712 (`@@ -3529,2 +3711,2 @@`, `(obecnie … im wyżej`), 5504→5693 i 5505→5694 (`@@ -5504,2 +5693,2 @@`, Ludność absolutna / Skala epoki), 5515→5704 i 5516→5705 (`@@ -5516 +5705 @@`, wiersz Wyżywienie).
   Kontrola funkcji (07d2fbd72, grep `function` w new.ts): buildKulturaDetailCard 4018, buildPorzadekDetailCard 3609, buildRacjeWzrostDetailCard 5663, buildWealthDetailCard 5006, buildTopBarPracaDetailCard 5959, buildTopBarNaukaDetailCard 6093, religiaSzPunkty 3222, resolveEmpireSnap 1797. Zgodne z zarzutem.
   Usunięto dwie notatki „NIE zostały jeszcze przemierzone” z nagłówków run-k04c/k04d-units.mjs.
   Wynik: run-k04c-units 85/85 EXIT 0; run-k04d-units 81/81 EXIT 0 (szczegóły w TESTY).

2. PRZYJMUJĘ — zmieniono wartości na „podatku” zgodnie z web 07d2fbd72:
   - locales/pl/ui-city.ftl:621 `nauka rośnie o: plony + budynki + % podatku` (web: gra/src/ui/cityPanel.ts:6129 `appendDetailFormula(card, 'nauka += plony + budynki + % podatku')`)
   - locales/pl/ui-city.ftl:623 `Podział podatku → więcej % na Naukę = szybsze tech, mniej złota.` (web: cityPanel.ts:6132, identyczny tekst)
   - locales/en/ui-city.ftl:611 `science grows by: yields + buildings + % of tax`; en:613 `Tax split → more % to Science = faster tech, less gold.` (odpowiedniki pl)
   Klucze nie zmieniono (k04d-gospodarka.ts:196 i :199 bez zmian kodu).

3. PRZYJMUJĘ — port poprawiony do web, a nie udokumentowany jako odstępstwo:
   - locales/pl/ui-city.ftl:544 `Podział { $daninaLblGen }: %{ $HANDEL_ZAMOZNOSC } × podatek netto → wpływ do puli zamożności.` (web: gra/src/ui/cityPanel.ts:5116 `Podział ${daninaLblGen}: %${HANDEL_ZAMOZNOSC_LABEL} × podatek netto → wpływ do puli zamożności.`)
   - locales/en/ui-city.ftl:534 `× net tax → inflow to the wealth pool.`
   Wpis rejestru k04c-zamoznosc-podzial-daninalblgen-handel-za (pl, kind nazwa-z-kodu, webValue „handelNetto”) usunięto z tools/i18n-web-divergence.json (159→158 wpisów): web przy 07d2fbd72 nie zawiera już nazwy z kodu, więc odstępstwo przestało istnieć. Zmiana nie wymaga decyzji właściciela, bo „podatek netto” to zwykłe słowa, a nie nazwa z kodu. Klucz Fluent bez zmian. Brak wpisu k04c-zamoznosc… w tabeli k-odstepstwa.mjs (sprawdzone grep-em).

4. DO DECYZJI CZŁOWIEKA (część: 21 wpisów w commicie r4 — ODRZUCAM; część: 69 pozostałych — DO DECYZJI CZŁOWIEKA)
   a) ODRZUCAM zarzut, że commit 3cd8bb19e0 zmienił 21 wpisów spoza K04C/K04D. Dowód: `git diff --numstat 3cd8bb19e0^ 3cd8bb19e0 -- src-tauri/frontend-v2/tools/i18n-web-divergence.json` = 21/21; wszystkie 21 zmienionych kluczy (parent→HEAD) to klucze k04c-* i k04d-* (pole reason). Na HEAD te 21 kluczy ma reason identyczny z bazą 606850b355 (base→HEAD: 0 zmian w kluczach K04C/K04D).
   b) Pozostałe różnice tej tabeli względem bazy 606850b355 (72 wpisy: 69 z samym reason plus 3 z pełnym zestawem pól, klucze edpl-*, k04b-*, k05b-*, k06b-*, k08c-*, k08d-*, k08e-*, k09a-*, kcs-*, mlo-*, ng-*, pbe-*, sld-*, smpl-*, ucss-*, urc-*) NIE pochodzą z 3cd8bb19e0. Pochodzą z commitów 2fa49e36d7 (scalenie hkbm-fc, r2) i 58e129a302 („D5 hkb r8 (operator): poprawione odwołania do REJESTR-RUST.md:4233 (pozycja 4 = D5-41 → D5-44, bez „poz. 44” …)”).
   c) Sprzeczność intencji, której wytwór nie rozstrzyga: baza 606850b355 ma 90 reasons z „poz. 44”, 0 z „4233”; HEAD ma 72 reasons z „REJESTR-RUST.md:4233 (pozycja 4, …)” i 21 z „poz. 44” (klucze K04, przywrócone do bazy w r4). Commit 58e129a302 świadomie usunął „poz. 44”. Wybór jednej formy odwołania do rejestru wymaga decyzji orkiestratora/właściciela.
   d) Nie przywrócono 69+3 wpisów do bazy, bo cofnęłoby to korektę 58e129a302 z innej gałęzi, poza zakresem tematu. Decyzja: DO DECYZJI CZŁOWIEKA (forma odwołania w reason: „poz. 44” z bazy czy „REJESTR-RUST.md:4233”; wymaga ujednolicenia dla K04 i reszty pliku).

5. PRZYJMUJĘ — potwierdzam: `git cat-file -t 119df79792a1f0e3b2d9c4e6f0a8b7c5d3e2f1a0` zwraca „fatal: could not get object info”. Prefiks 119df79792 = 119df797922e5c978e8cd4124467b66039a02d37 (HEAD przed obroną; commit raportu r4 na kodzie 3cd8bb19e0). Oceniany commit r4 to 119df797922e5c978e8cd4124467b66039a02d37. Korekta dispatchu należy do orkiestratora; obrona nie zmienia dispatchu.

6. ODRZUCAM jako defekt rundy 4 — bramka cargo nie jest wymogiem tej rundy (GOAL i K1–K4 dispatchu r4 nie obejmują cargo; Evaluator sam wskazuje, że to „wymóg przed READY_FOR_DEPLOY, nie wada r4”). Cargo nie uruchamiano; CARGO_TARGET_DIR nie utworzono, nic do usuwania. Wymóg przenoszony do NASTĘPNY KROK orkiestratora.

## Dodatkowe ustalenia (poza zarzutami)
- Trailery commita: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja systemowa wskazuje `Claude Haiku 5.5`. Użyto wersji z dispatchu (jawne polecenie w tym zadaniu). Do decyzji orkiestratora, tak jak w r4 pkt 7.
- Formuła Nauki w porcie („nauka rośnie o: … % podatku”) jest tłumaczeniem formuły webowej `nauka += …`, tak jak przed tą rundą; nie zmieniano tego.

## TESTY (worktree claude-wip/d5-k04cd, frontend-v2 node_modules z npm ci)
- run-k04c-units: wektory=85 zielone=85 bledne=0 jsdomErrors=0, EXIT 0
- run-k04d-units: wektory=81 zielone=81 bledne=0 jsdomErrors=0, EXIT 0
- mutate-k04c-units: mutacje=37 wykryte=37 niewykryte=0, EXIT 0
- mutate-k04d-units: mutacje=24 wykryte=24 niewykryte=0, EXIT 0
- node --test (i18n-*.test.mjs, k-odstepstwa.test.mjs, check-dom-harness-ci.test.mjs, i18n-nazwy-z-kodu*): pass 134, fail 0
- npx tsc --noEmit -p . (frontend-v2): EXIT 0
- git diff --check: czysty
- Cargo: NIE URUCHAMIANO (pkt 6)

## BLOKADY
1. Pkt 4d: decyzja człowieka o formie odwołania do rejestru w reason (poz. 44 vs REJESTR-RUST.md:4233) dla K04 i pozostałych wpisów tabeli i18n-web-divergence.json.
2. Bramka cargo na scalonym SHA: nie wykonana w tej rundzie; wymóg przed READY_FOR_DEPLOY.

RUNDY: 4/10 (obrona r4; numeracja bez zmian)
NASTĘPNY KROK: Evaluator r5 na commicie obrony r4 (sprawdzić pkt 1–3 i 5 na nowym SHA; ocenić pkt 4d). Orkiestrator: decyzja właściciela pkt 4d, korekta SHA w dispatchu, bramka cargo przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
