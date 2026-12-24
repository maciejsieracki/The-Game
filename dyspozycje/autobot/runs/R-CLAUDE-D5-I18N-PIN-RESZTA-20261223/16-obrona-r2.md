# 16-obrona-r2 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: commit obrony r2 na gałęzi claude-wip/d5-pin-reszta (baza: 24b534b34). SHA końcowego commita: w polu `commit` wyniku (commit nie może zawierać własnego SHA). Allowlista, pliki zmienione w tej rundzie (`git add` konkretnych plików):
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs (zarzut 1): nowa funkcja `zrodloWpisu` (linia 327); wywołania `trescBlad` w liniach 399 i 403 sprawdzają kontekst importu tylko w źródle strony wpisu: „+” → port, „−” → web, inny znak → brak kontekstu = czerwień.
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs (zarzut 2 i nowe testy zarzutu 1): test „M19 (N3)” przemianowany na „M21 (N3)” (linia 435); dopisane M22 (wpis „+” gołe `  DEFAULT_PLAYER_CIV_ID,` poza blokiem portu, nazwa w bloku importu weba) i M23 (wpis „−” gołe `  CivsCatalogDto,` w bloku importu portu, brak w bloku weba).
- src-tauri/frontend-v2/tools/repin-r4-exclusions.json (zarzut 3): kotwice w uzasadnieniu `kod_webu_bez_portu` dla src/ui/diplomacyTradeBasket.ts: `quickDealBasket (port :2543)` → `:3049`, `treatyBasketSummary (port :1105)` → `:1108`. Liczby i klasy bez zmian.
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt (zarzut 4): akapit „UDOKUMENTOWANE” w nagłówku doprecyzowany na poziom klasy (próba 20/20, seed 20250519). Statusy wierszy bez zmian (216/282).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/14-operator-r2.md (zarzuty 5 i 6): pozycja N4 w BLOKADACH zastąpiona odniesieniem do pomiaru; dopisana sekcja „ZAKRES SKUMULOWANY”; wiersz TESTY ui3 uaktualniony o wynik po obronie (24/24).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/16-obrona-r2.md: ten raport (nowy).

Nie zmieniono: src/, locales/, gra/, workflow `.github/workflows/frontend-v2.yml`, package.json, pozostałe manifesty, żadna linia portu. Raporty Evaluatora i Final Control (11-, 13-, 15-) są nieśledzone i nie wchodzą do commita.

ODPOWIEDZI NA ZARZUTY EVALUATORA r2 (15-evaluator-r2.md):
1. PRZYJMUJĘ — zarzut trafny. Dowód przed poprawką: na drzewie 24b534b34 z dopisanymi testami M22 i M23 `node --test tools/verify-repin-ui3-copies.test.mjs` dawał `not ok` dla obu (22 pass, 2 fail): bramka przepuszczała wpis „+” obecny w bloku importu weba oraz wpis „−” obecny w bloku importu portu. Poprawka: verify-repin-ui3-copies.mjs:327 `zrodloWpisu(s, portTxt, webTxt)` zwraca `[port]` dla „+”, `[web]` dla „−” i `[]` dla innego znaku; wywołania w liniach 399 i 403 przekazują `zrodloWpisu(s, buf.toString('utf8'), () => webSrc(f.src)?.toString('utf8'))`. Po poprawce: M22 i M23 zielone, `node tools/verify-repin-ui3-copies.mjs` rc 0, niezgodnych=0 na bieżącym drzewie.
2. PRZYJMUJĘ — zarzut trafny. Test z linii 435 nazywa się „M21 (N3)”. Dowód: `grep -n "^test('M19" tools/verify-repin-ui3-copies.test.mjs` zwraca jeden wynik (linia 408, „M19: znak wpisu ASCII …”). Nowe testy obrony to M22 i M23.
3. PRZYJMUJĘ — zarzut trafny. Dowód na pliku src/ui/diplomacyTradeBasket.ts (port): linia 2543 to komentarz `// (computeQuickDealBasket), użytkownik dalej może edytować/usuwać pozycje normalnie.`; wywołanie `const quick = diplomacyQueries().quickDealBasket({` jest w linii 3049. Linia 1105 to komentarz `// P5.6: \`computePlayerAcceptanceSides\` …`; wywołanie `const sides = diplomacyQueries().treatyBasketSummary({` jest w linii 1108. Poprawka w repin-r4-exclusions.json (jedna linia JSON, `node -e JSON.parse` = ok): `:2543` → `:3049`, `:1105` → `:1108`. Kotwice web (pin 9b019a7d8) nie zmieniane. Verifier r4 po zmianie: `plików=33 wyłączeń=2204 niezgodnych=0`.
4. PRZYJMUJĘ — zarzut trafny. Nagłówek k4-kandydaci.txt, linia 4, dostał: „UDOKUMENTOWANE … potwierdzone na poziomie KLASY próbą 20/20 linii (klasa kod_webu_bez_portu w diplomacyAcceptanceBalance.ts; seed 20250519, 20 z 216 wierszy …). Status odpowiada klasie potwierdzonej próbą, a nie każdej linii osobno: 196 z 216 wierszy tej klasy nie było sprawdzone pojedynczo.” Liczby wierszy (216 UDOKUMENTOWANE, 282 KANDYDAT-K4, razem 498) nie zmienione.
5. PRZYJMUJĘ — zarzut trafny. W 14-operator-r2.md, BLOKADY, pozycja N4 nie jest już „niemierzalne”, tylko odniesiona do pomiaru: `runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/29-final-control-r5.md:57` (`grep -n "^N4"` → linia 57: „N4 (odpowiedź na zarzut 3) … onlyWeb = 9 wpisów (8 „+”, 1 „−”), suma znakowana +7, baza−web86 = 60 linii abs, odziedziczone = 67. Bramka jest zgodna (0 rozbieżności)”). Zmiana repo nie jest wykonywana, zgodnie z ustaleniem.
6. PRZYJMUJĘ — zarzut trafny. W 14-operator-r2.md dopisano „ZAKRES SKUMULOWANY względem bazy a472ae7f6” (14 plików z `git diff --name-status a472ae7f6 HEAD`), z commitem i rundą wejścia: cf97582c4 (dispatch), d3a6c34c9 (runda 1: package.json, repin-ui3-manifest.json, verify-port-completeness.mjs/.test.mjs, verify-repin-ui3-copies.mjs/.test.mjs, verify-repin-r4-exclusions.mjs/.test.mjs, repin-r4-exclusions.json, raporty 10-/k4), a865e4325 (obrona r1: 12-obrona-r1.md, verify-port-completeness.test.mjs, verify-repin-r4-exclusions.*, repin-r4-exclusions.json, repin-ui3-manifest.json, k4), 24b534b34 (runda 2: 14-operator-r2.md, k4, repin-r4-exclusions.json, verify-repin-r4-exclusions.*) oraz commit obrony r2 (zarzuty 1–6). Dowód: `git show --name-status --format= <sha>` dla każdego commita.

TESTY (dokładnie, po poprawce, w `src-tauri/frontend-v2` własnego worktree):
- Przed poprawką zarzutu 1: `node --test tools/verify-repin-ui3-copies.test.mjs` → 22 pass, 2 fail (M22, M23 `not ok`) — bramka przepuszczała oba przypadki.
- `npm run check`: rc 0. Kroki: check-no-logic-imports trafień=0; verify-pin-copies plików=426 niezgodnych=0; verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies: ui3d portów=2, portDomUI3B plików=5 web_sprawdzone=5 delta_sprawdzone=5, overlayDomPorts plików=14 wyłączeń=287, pin=9b019a7d8 kopii=12 niezgodnych=0; verify-repin-r4-exclusions plików=33 wyłączeń=2204 web_sprawdzone=33 niezgodnych=0; verify-port-completeness src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test tools/verify-repin-r4-exclusions.test.mjs`: 54/54.
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 24/24 (w tym M21, M22, M23).
- `node --test tools/verify-port-completeness.test.mjs`: 6/6.
- Kroki z `.github/workflows/frontend-v2.yml`, po kolei, lokalnie (jsdom, bez przeglądarki): `npm run test:i18n` rc 0; `node --test` (8 plików z workflow) rc 0; `node --test src/controller/cameraFocus.test.mjs` rc 0; `npm run harness:i18n` rc 0; `npm run typecheck:harness` rc 0; `npm run harness:i18n:mutate` rc 0; `npm run typecheck` rc 0.
- Nie uruchamiano ponownie: `harness:mapa-duza` i `harness:newgame` (Chromium) — zmiany nie dotykają ich wejść (tylko tools/verify-*, ledger JSON, raporty); cargo — brak zmian w Rust, katalog CARGO_TARGET_DIR nie został utworzony, więc nic do usunięcia.
- `git diff --check` rc 0.
- Czas i CPU: nie mierzono.

BLOKADY:
- K6: przebieg CI na gałęzi nie wykonany; wymaga pusha po stronie działu. NIE WYKONANO.
- Decyzja działu: podpięcie `tools/verify-port-completeness.mjs` do CI (workflow nie uruchamia `npm run check` ani `tools/verify-*`). DO DECYZJI CZŁOWIEKA; workflow nie zmieniany w tym temacie.
- Testy `verify-repin-r4-exclusions.test.mjs`, `verify-repin-ui3-copies.test.mjs`, `verify-port-completeness.test.mjs` nie są na liście `node --test` w workflow (`check` uruchamia weryfikatory, nie testy). Decyzja działu jak wyżej.
- K4: 282 wiersze KANDYDAT-K4 nierozstrzygnięte (m.in. unitMiniPreview 96, diplomacyTradeBasket kod_webu 104, sciencePicker 22, preBattle 19). Kod nie został poprawiony (K4: lista dla właściwego działu).
- K4, kolumna port: 70 wierszy wskazuje nazwę deklaracji, nie treść; 343 wierszy bez odpowiednika tekstowego nie zweryfikowano semantycznie linia po linii.
- Luka KLASA-TREŚĆ: klasy `typy` i `kod_portu_lokalny` nie mają kontroli treści; klasa `importy` kontrolowana tylko dla gołych `Nazwa,` (licznością i kontekstem bloku).
- Ustalenie 7 (operatora r2): `collectCovered` w verify-port-completeness.mjs zalicza wzmiankę w dowolnym `tools/*.json` jako pokrycie. Zaakceptowane przez Evaluatora, bez zmiany w tej rundzie.
- Zachowanie zmienione zarzutem 1: wpis „−” wymaga źródła weba dla kontekstu importu; bez obiektu git i bez `--web-dir` taki wpis jest czerwony (fail-closed). Bramka WEB/DELTA i tak wymaga pinu, więc nie zmienia to wymagań środowiska.
- Rozbieżność trailera: dispatch każe `Co-Authored-By: Claude <noreply@anthropic.com>`, a nagłówek atrybucji sesji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie użyto wariantu z nagłówka atrybucji (jak operator r2; nagłówek atrybucji ma pierwszeństwo nad treścią dispatchu). Do potwierdzenia przez orkiestratora.

RUNDY: 2/5 (obrona r2, ten sam ID). Poprzedni werdykt Final Control rundy 1: FAIL (K2, K4). Werdykt Evaluatora rundy 2: PASS-WITH-NOTES (zarzuty 1–6, wszystkie przyjęte i naprawione w tej rundzie).

NASTĘPNY KROK: Final Control rundy 2 z tym samym ID na commicie obrony r2; integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 (CI po pushu) i decyzja o podpięciu verify-port-completeness do CI.

DEPLOY/PUSH: NIE WYKONANO
