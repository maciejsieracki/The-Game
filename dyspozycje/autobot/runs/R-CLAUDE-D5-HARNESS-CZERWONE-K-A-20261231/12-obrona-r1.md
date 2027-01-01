STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231
GOAL: Poz. 144: naprawić czerwone harnessy run-k01a..k05b z tools/dom-harness-ci-exceptions.json, wpiąć do CI i usunąć wyjątki. Czerwień wynikająca z różnicy zachowania gry: opisać i zgłosić, nie zmieniać oczekiwań na ślepo.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hka, gałąź claude-wip/d5-hka, baza 6fae60f752 (commit obrony: zob. `git log -1 claude-wip/d5-hka`). Allowlista: src-tauri/frontend-v2/tools/dom-harness/{run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs, mutate-k01b-k02-styles.mjs (nowy)}, .github/workflows/frontend-v2.yml (komentarz kroku K-series B), katalog runu. Brak zmian w gra/ i src/ (produkcyjny port nietknięty: 0 zmian w k01b-*.ts, k02-styles.ts, k05a-fundament.ts). Nie pushowano.

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):
1. PRZYJMUJĘ — tabela plik:linia dla wszystkich czerwonych harnessów uzupełniona w sekcji „K1” poniżej (7 pozostających + stan run-k03). Dowód: sekcja K1.
2. PRZYJMUJĘ — dodano mutanty dla run-k01b (11) i run-k02-styles (7), mutacja = kopia pliku portu, podmiana jednego unikalnego fragmentu, harness, przywrócenie z kopii (cmp/Buffer.compare). Wynik przy pinie 9b019a7d8: `mutacji=18 zabitych=18 przezytych=0` (mutate-k01b-k02-styles.mjs, pin B). Pierwsze przebiegi ujawniły przeżycia: 4× k01b-f (skarb, brutto, nauka, zam), k01b-r-mult-koszt, k01b-r-sign-zero, k01b-r-eta-arg. To była luka pokrycia harnessu, nie równoważność: losowa pula argumentów dawała dla estimateHandelChips widok null (wynik `zero` po obu stronach), a queueItemOwnEta nie miała dodatnich par koszt/praca z ceil różnym od ceil((koszt-1)/praca). Naprawiono dodając jawne scenariusze SCEN w run-k01b.mjs (estimateHandelChips z realnym CityView i podziałem, formatBuildingUpkeepGridValue, wyzwienieSummaryLabel z ownerEra 3 i 5, queueItemOwnEta [10,3],[7,2], formatBuildingYieldDetailValue [5,-5,2]). Po zmianie pin B nadal ZIELONE, pin A nadal CZERWONE (F). Dowód: /tmp/claude-0/s/978716030049/scratchpad/mut-k01b-k02-r2.log (ostatni przebieg) oraz post4-k01b-pinB.log / post4-k01b-pinA.log.
3. PRZYJMUJĘ — run-k01b.mjs:4-7 i :59 zmienione na 9b019a7d8 (dodany wiersz „R2 (K-A): referencja zmieniona…”). Dowód zmiany referencji: pin A (edb8fb56) `WYNIK: CZERWONE: F`, EXIT 1; pin B (9b019a7d8) `WYNIK: ZIELONE (X,E,F,P,N,J)`, EXIT 0 (pliki: base-run-k01b-pinA.log, base-run-k01b-pinB.log).
4. PRZYJMUJĘ — run-k02-styles.mjs:4-8 i :52 na 9b019a7d8 (zakres pinu 2031–3092, stałe 1838–1856, zgodnie z OST=83 w kodzie). Dowód: pin A `RÓŻNICA: CSS po 2. wywołaniu`, EXIT 1; pin B `asercji=14 różnic=0 długośćCSS pin=105748 v2=105748`, EXIT 0 (base-run-k02-styles-pinA/B.log).
5. PRZYJMUJĘ — run-k05a-units.mjs:4-5, :15-16 (PIN_DIR), :33 (usage) na 9b019a7d8. Dowód: pin A `roznic=53`, EXIT 1; pin B `porownan=6136 roznic=0`, EXIT 0 (base-run-k05a-units-pinA/B.log). Pozostało: komunikat w mutate-k05a-units.mjs (linia ~19 „z edb8fb56”) nie zmieniony — nieblokujący, do osobnej poprawki.
6. PRZYJMUJĘ — komentarz frontend-v2.yml:221-224 przepisany: pięć harnessów pinowych w kroku B (run-k08c-wiring, run-k08c-podzial-pin, run-k01b, run-k02-styles, run-k05a-units) na repin-ui3-9b019a7d; pozostałe bez pinu. Uwaga: run-k08c-wiring również przyjmuje --pin-dir (linia 237), więc stare zdanie „Wiring harnesses take no pin” było nieprawdziwe. actionlint EXIT 0.
7. PRZYJMUJĘ (uwaga nieblokująca) — ograniczenie pokrycia k05a: atrapa brandAssets (run-k05a-units.mjs, stub z sztucznymi SVG) ukrywa realny kod ikon portu. Wynik 0 różnic dotyczy jednostek, które nie renderują ikon; zapisane jako ograniczenie: „k05a nie weryfikuje renderu ikon brandAssets (stub); ikony niezmierzone”.

BLOKADY / CZERWONE HARNESSY (K1 — plik:linia; referencja pin B 9b019a7d8, o ile nie zaznaczono inaczej):
- run-k01a: EXIT 2 — wymaga --sel-pin-dir. Przyczyna: harness, nie gra. run-k01a.mjs:111-112 — markery portu „86d510c66” (PIN_ID z portu, linia ~106) trafiają w gałąź REPINNED, a sel = pin. Harness odwołuje się do przestarzałej referencji (86d510c66/edb8fb56), a CI używa 9b019a7d8. Nie naprawiono w tej rundzie (wymaga przepięcia markerów K01A na 9b019a7d8). Sprawdzone: z --sel-pin-dir=pinB nadal EXIT 2 (k1-k01a-pinB.log).
- run-k03-units: EXIT 1, pin B `asercji=34 roznic=7` (pin A: 11). Rozjazd karty/tekstu: buildGrowthProgressTooltipCard (port k03-cards.ts:64 → k08e-magazyn.ts:43; pin cityPanel.ts:1681; ROZNICA „nakarmione, tempo > 0”), buildZdrowieDetailCard (port k03-cards.ts:100; pin :3675; 2 różnice), buildSurowceDetailCard (port k03-cards.ts:137; pin :3811), buildHandelDetailCard (port k03-cards.ts:390; pin :11187; 2 różnice). Klasyfikacja: różnica treści/DOM portu względem pinu — nie błąd harnessu (harness porównuje wyjścia obu stron). Do decyzji po analizie pozycji w rundzie 2; oczekiwań nie zmieniano.
- run-k04b-units: EXIT 1, pin B `PRZYPADKI=98 OK=94 ROZNICA=4`. (a) appendRecruitMilitaryResourceStrip, epoka 9 bez nazwy: pin cityPanel.ts:6306, port k08b-deps.ts:21 / k08b-purchase.ts:60. (b) appendBuildActionButtons, brak wpięcia zakupu: pin :6396, port k04b-queue.ts:97 (appendBuildActionButtonsK04b). (c) renderSurowce compact=false i compact=true, brak hooka: pin :3756, port hook k07b-p1.ts:101 (`renderSurowce` dep) i wywołanie k07b-p1.ts:687. Klasyfikacja: różnica zachowania portu (brak wpięcia), nie harnessu.
- run-k04c-units: EXIT 1, pin B `wektory=84 zielone=80 bledne=4`. (a) kult:zasieg — oczekiwano „+2 pierścieni” (harness run-k04c-units.mjs:212, pin :3890); port emituje `tx('k04c-kultura-borderradius-pierscieni')` k04c-kultura.ts:68 → „+2 pierścienie”. (b) kult:brak-religii — harness :229 oczekuje tekstu z pinu :3978-3979; port emituje `tx('k04c-kultura-brak-danych-silnika-hak')` k04c-kultura.ts:153. (c) zam:wzor-rownowaga — harness :245 (pin :4899; tekst pin cityPanel.ts:4992); port k04c-zamoznosc.ts:114 (`k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w`). (d) zam:szczescie-mechanika — harness :246 (pin :4921, „cap epoki”/„floor(...)”); port k04c-zamoznosc.ts:135-136 (`k04c-zamoznosc-szczescie`, „limit epoki”/„⌊…⌋”). Klasyfikacja: różnice tekstu portu względem pinu/web (DO DECYZJI co do wzorca: „+pierścieni” vs „+pierścienie”, „cap epoki” vs „limit epoki”). Oczekiwania harnessu nie zmieniono bez zgody właściciela — patrz „DO DECYZJI” niżej.
- run-k04d-units: EXIT 1, pin B `wektory=80 zielone=79 bledne=1`. kult:granice — harness run-k04d-units.mjs:237 (pin :5968, tekst pin cityPanel.ts:6076 „pierścieni wokół miasta”); port k04d-kultura.ts:52 (`k04d-kultura-borderradius-pierscieni-wokol`) → „pierścienie wokół”. Klasyfikacja jak w k04c (rozjazd tekstu portu względem pinu).
- run-k05b-dto: EXIT 2 — BŁĄD HARNESSU, nie gry. TypeError „Cannot read properties of undefined (reading 'font_scale')” w bundlu k05a-fundament.js:4722 (k1-run-k05b-dto-pinB.log). Przyczyna: run-k05b-dto.mjs:48-52 stub `uiParamsStub` zwraca `export const UI_PARAMS = {};`, więc UI_PARAMS.panel_miasta.font_scale jest odczytem z undefined. Port importuje `../uiParams` (k05a-fundament.ts:12). Naprawa (plan rundy 2): stub z JSON-em pinu (gra/data/ui-params.json), jak w run-k05a-units.mjs:245-246. Nie naprawiono w tej rundzie.
- run-k05b-units: EXIT 1, pin B `porownan 384, różnic 12`. (a) buildTopBarZlotoDetailCard v=0..3: port k05b-podzial.ts:185, pin cityPanel.ts:5924. (b) _legacyBuildUnitDetailCard:lucznik i :woz v=0..3: port k05b-jednostki.ts:91, pin cityPanel.ts:7956-8004 (wywołanie pinu :8004). Klasyfikacja: różnica treści portu względem pinu (do analizy w rundzie 2). Stałe HANDEL_PCT_STEP: na pinie B wzorzec ekstrakcji działa (run-k05b-units.mjs:146 nie zgłasza błędu); błąd „cities.ts:552” z pinu A dotyczy wyłącznie edb8fb56.

DO DECYZJI CZŁOWIEKA (tylko zakres/intencja, nie web):
- Czy teksty portu K04C/K04D („+2 pierścienie”, „limit epoki”, „⌊…⌋”) mają zostać zrównane z pinem 9b019a7d8 (zmiana portu, nie harnessu), czy oczekiwania harnessu mają przyjąć wariant portu? Wytwór nie rozstrzyga tej intencji. Zgodnie z dispatchem oczekiwań nie zmieniono.

TESTY (dokładne wyniki):
- Pin A = edb8fb56 (git archive), pin B = 9b019a7d8 (git archive), katalogi poza repo w scratchpad (pinA/, pinB/).
- run-k01b: pin A EXIT 1 (CZERWONE F); pin B EXIT 0 (ZIELONE X,E,F,P,N,J; F: nazwy 64, fn 49, stale 10, przypadki 1695, różnice 0, ADAPT-2 32).
- run-k02-styles: pin A EXIT 1; pin B EXIT 0 (asercji 14, różnic 0).
- run-k05a-units: pin A EXIT 1 (roznic=53); pin B EXIT 0 (porownan 6136, roznic 0).
- mutate-k01b-k02-styles.mjs --pin-dir pinB: mutacji=18 zabitych=18 przezytych=0 (EXIT 0).
- mutate-k05a-units.mjs (runda 1, bez zmian): 83/83 zabite (pin B).
- node tools/check-dom-harness-ci.mjs: EXIT 0 (40 plików z CI; 37 poza CI z wejściem).
- node --test tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
- npm run check: EXIT 0 (verify-port-completeness src=304, wyjątków=1; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0).
- node --test tools/*.test.mjs: tests 215, pass 210, fail 0, EXIT 0.
- actionlint .github/workflows/frontend-v2.yml: EXIT 0.
- git diff --check: EXIT 0.
- Cargo: nie używano, brak katalogu .target do usunięcia.
- Nie uruchamiano npm run build/dev w gra/, nie uruchamiano Tauri.

BLOKADY:
1. Temat nie jest zamknięty: 7 z 10 harnessów nadal w exceptions.json (k01a, k03, k04b, k04c, k04d, k05b-dto, k05b-units). Zgodne z K1 (przyczyna z plik:linia podana), ale K-A/poz. 144 nie jest ukończona.
2. Usunięty z CI: run-k01b, run-k02-styles, run-k05a-units (wpięte w krok B na pinie 9b019a7d8; zielone; mutacje zabite).
3. Procedura: pin 9b019a7d8 stał się referencją trzech wpiętych harnessów — zmiana referencji odnotowana w nagłówkach.
4. Sprzątanie: w katalogu głównym pozostał plik /gate-check.log utworzony przez pomyłkę w poleceniu (zmienna $S pusta). Usunięcie zablokowane przez zabezpieczenie (poza worktree, nie usuwano). Do ręcznego usunięcia przez właściciela; nie ma wpływu na repo.
5. Nie zmieniano oczekiwań w żadnym harnessie czerwonym.

RUNDY: 1/10 zużyta w Evaluatorze (r1); ta odpowiedź = runda 1 obrona, numer kolejnej rundy: 2/10 po ponownym Evaluatorze.
NASTĘPNY KROK: Evaluator r2 (ten sam ID): zweryfikować mutate-k01b-k02-styles (pin B, 18/18), scenariusze SCEN w run-k01b.mjs (pin A nadal CZERWONE F, pin B ZIELONE), komentarz frontend-v2.yml. Operator r2 (jeśli Evaluator wymaga): k05b-dto (stub UI_PARAMS z ui-params.json pinu), k01a (przepięcie markerów na 9b019a7d8), analiza różnic k03/k04b/k04c/k04d/k05b-units po stronie portu (plik:linia przy każdej pozycji).
DEPLOY/PUSH: NIE WYKONANO
