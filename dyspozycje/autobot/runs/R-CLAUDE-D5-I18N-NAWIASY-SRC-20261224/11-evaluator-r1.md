# 11-evaluator-r1 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni się na bazie; manifesty i ledgery zgodne (N1–N7 z 00-dispatch).
OCENIANY COMMIT: 95584ec1dbdeae53f5e4075746cbef0d1f16f04c (gałąź claude-wip/d5-nawiasy-src; kod i locales w 12c0154e0, raport Operatora w 95584ec1d). Baza 305c800a754a2b439a1fb58925d47876b01a94d8.
WORKTREE OCENY: /tmp/claude-0/s/978716030049/scratchpad/eval-18N-NAWIASY-SRC-20261224-r1 (świeży, detached, usunięty po ocenie).

## ZMIANY/COMMIT

- Diff vs baza: 61 plików, 494 wstawień / 258 usunięć (w tym 3 pliki runs/ i 58 plików kodu/locales/tools).
- Allowlista: OK. Wszystkie zmienione ścieżki mieszczą się w: locales/{pl,en}/**, src-tauri/frontend-v2/src/ui/** (tylko składanie tekstu z listy), src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs, src-tauri/frontend-v2/tools/{i18n-web-divergence.json, dom-harness/k4-dom-expand.mjs, i18n-ticket-number.test.mjs}, runs/<ID>/.
- Poza allowlistą: brak. Nie zmieniono gra/, Rust, workflow, tools/ w katalogu głównym, WERSJE.md, src/ui/cityAttack*.ts (poz. 67 nietknięta).
- Manifesty: tools/pin-manifest.json, tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json — 0 linii diffu (N6 nie wykonane, patrz BLOKADY).
- git diff --check (baza..commit): czysto.

## TESTY (własny pomiar w świeżym worktree, npm ci OK)

| Bramka | Wynik |
|---|---|
| typecheck | rc 0 |
| test:i18n | rc 0 |
| check | rc 1 (patrz BLOKADA 1) |
| i18n-cudzyslowy.test.mjs | 8/8 pass |
| mutacja: sld-existing z `(` bez `)` (pl/ui-panels.ftl:113) | rc 1, „\"(\" is never closed”; plik przywrócony |
| harness:i18n | PASS |
| harness:newgame | rc 0 (nieoczekiwane=0) |
| verify-port-completeness | rc 0 |
| check-no-logic-imports | OK (plików=344, trafień=0) |
| verify-pin-copies | niezgodnych=2 (powerOverlayHud.ts, cityCaptureNotice.ts) |
| verify-repin-ui2-copies | niezgodnych=4 (K-bloki k06b, k07a, k07b:397, k08e-karty-b) |
| verify-repin-ui3-copies | niezgodnych=14 z 12 kopii/3 bloków/8 deps |
| verify-repin-r4-exclusions | niezgodnych=18 z 33 plików |
| node --test (77 plików, 704 testy) | 695 pass, 8 fail: 626, 640, 641, 645, 647, 670, 680, 693 |
| repin-ui2c (web --web-dir git archive 9b019a7d8) | różnic=0, 752 wektory |
| repin-ui3c | różnic=0, PIX 0, asercje 14/14 |
| repin-ui3b | różnic=0, PIX 9, asercje 55/55; grupa ng ma 30 surowych różnic zadeklarowanych w rejestrze, BAZA-ODSTEPSTW 39/39, nieoczekiwanych=0 |
| repin-ui3d | różnic=0, PIX 0, asercje 40/40 |
| N1 skan nawiasów (wartości wieloliniowe, bez zawartości { }) | PL 0, EN 0 niezbilansowanych |
| N5 klucze | 30 usuniętych kluczy nie jest używanych w src/ ani tools/; parytet PL↔EN zachowany (pl-only 0; en-only 362 jak w bazie) |
| N2 PL spot-check (kod bazowy vs nowy, składanie ręczne) | zgodne: bmhd-zakres-0-max-ulepszenia + bmhd-to-nie-jest-ten, k07a-fundament-wplyw-do-puli, dabe-baza, hctp-yield-detail, dtbt-limit, dnml-ilosc-max, sld-existing, pre-battle |
| N2 „Za malo zlota” | web pin 07d2fbd72, gra/src/ui/cityPanel.ts:8996 ma to samo brzmienie; zostawienie zgodne z dispatchem |

Uwaga o bazie: zielone bramki bazy (EXIT 0 we wszystkich pozycjach) biorę z raportu Operatora, scratchpad/nawiasy/base/summary.txt. Nie powtarzałem pomiaru bazy.

Sweep po pozostałych wzorcach (dispatch: „poszukaj pozostałych”): znaleziono tylko nawiasy otwierane i zamykane w kodzie (k06b-jednostki.ts:172, k08b-owned.ts:44, hexTileYieldSection.ts:127, k08d-wealth.ts:166, k04c-zamoznosc.ts:125). To nie są rozdzielone pary, więc nie należą do klasy z dispatchu. Nie znaleziono nowych przypadków rozdzielonego nawiasu ani dwukropka doklejanego po t().

## BLOKADY

1. Bramka check czerwona (N6, dispatch: manifest i ledgery dla zmienionych plików). Exit 1 na verify-pin-copies, verify-repin-ui2-copies, verify-repin-ui3-copies i verify-repin-r4-exclusions. Operator sam to zapisał. Pozostałe weryfikatory check (verify-port-completeness, check-no-logic-imports) przechodzą, a check kończy się na pierwszym błędzie (&&).
2. Osiem czerwonych testów node --test (626, 640, 641, 645, 647, 670, 680, 693). To skutek BLOKADY 1: kontrole sha kopii pinu, ledger r4 i mutacje K2 w diplomacyTradeBasket.ts.
3. Odstępstwo od N3 nieuzgodnione: stałe PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP zostały z polskim literałem, dispatch wymagał kluczy i tłumaczenia.
4. N7 (CI po pushu): NIE WYKONANO — zgodnie z zakazem pushu. Nie jest to powód DECISION_REQUIRED.

## RUNDY

1/5. Ostatni werdykt: FAIL (wada w zakresie tematu: N6 i czerwone bramki check/node --test). Zużyte rundy: 1.

## USTALENIA (dla Obrony / Operatora r2)

1. tools/pin-manifest.json (brak zmian; 0 diffu) + src-tauri/frontend-v2/src/ui/powerOverlayHud.ts:195 i src/ui/cityCaptureNotice.ts:196 — dwa pliki są bajtowymi kopiami pinu edb8fb56, a zmieniono w nich wywołania t(). Oczekiwana poprawka: decyzja właściciela opisana w 10-operator-r1 pkt 7.1 (A: wpisy usunięte z manifestu z uzasadnieniem; B: przywrócenie kompozycji). Do wyboru jedna z dróg, bez niej check = 1.
2. Ledger K-bloków (tools/repin-ui2g-kblocks-manifest.json, *-subs.mjs) — src/ui/cityPanel/k06b-kolejki.ts:249-250, k07a-fundament.ts:455, k07b-p1.ts:507, k08e-karty-b.ts:227 nie mają podstawień LINE_SUBS ani zaktualizowanego bloku. Oczekiwana poprawka: LINE_SUBS w k06b/k07a/k07b/k08e-subs.mjs z uzasadnieniem albo przebudowa bloku zachowująca strukturę linii; verify-repin-ui2-copies = 0.
3. verify-repin-ui3-copies (14 niezgodności) i verify-repin-r4-exclusions (18 z 33 plików) — tools/repin-ui3-manifest.json i tools/repin-r4-exclusions.json bez zmian. Dotyczy m.in. armyMergePanel.ts:247 (kopia bajtowa pinu 9b019a7d8), empireDetailPanel.ts (sha portu DomUI3C), hexContextTooltip.ts, buildModeHud.ts:607 (bmhd-zakres bez wpisu webValue), armyStackHud.ts, postBattleSummary.ts, saveLoadDialog.ts, unitCardStatus.ts, diplomacyTradeBasket.ts. Oczekiwana poprawka: wpisy z klasą i uzasadnieniem (wzorzec cudzyslowy-SRC, sekcja E), aktualne sha/bytes; check = 0 i node --test 704/0 albo jawnie uzasadnione zmiany testów 626/645/647/670/693.
4. src-tauri/frontend-v2/src/ui/diplomacyAcceptanceBalance.ts:26-36 — stałe PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP trzymają polski tekst bez klucza, wbrew N3. Fakty łagodzące: renderowanie używa już kluczy dabe-exchange-tooltip i dabe-relation-tooltip (diplomacyAcceptanceBalance.ts:90 i :117, PL i EN obecne w locales), więc EN gracz nie widzi tego PL. Oczekiwana poprawka: albo jawna decyzja właściciela zapisana w raporcie i w ledgerze (uzasadnienie: nakładka i18n wymaga literału), albo zmiana overlay (tools/i18n-overlay.mjs spoza allowlisty, wymaga zgody).
5. src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs:221-232 — test „K4 w DOM: value zamieniane na webValue, także dla klucza ze zmienną Fluent” karmi expandDivergence wartościami z rejestru (`${zakres.value}`, `${praca.value}`, linia 225), więc nie sprawdza już częściowego dopasowania fragmentu, które nazwa testu opisuje. Oczekiwana poprawka: fixture z fragmentem nowego tekstu (np. początek zdania) albo zmiana nazwy testu.
6. src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs:14-24 — dodano postać `&quot;` dla każdego wpisu rejestru z `"` (QUOTED_FORMS, linia 21). Operator uzasadnił to potrzebą repin-ui3c i repin-ui3c przechodzi z różnic=0, więc ryzyko jest niskie. Oczekiwana poprawka: wpis uzasadnienia w ledgerze albo komentarz z dowodem, że żaden inny węzeł DOM nie jest maskowany (nit).

Poza ustaleniami (zgodnie z dispatchem, nie wady): „Za malo zlota” zostaje jak w webie (pin 07d2fbd72); PL „Istniejące sejwy” z wielokropkiem przeniesionym do argumentu names — tekst bez zmian.

## NASTĘPNY KROK

Operator r2 w tej samej gałęzi i z tym samym ID: punkty 1–3 (manifesty, ledgery, LINE_SUBS, check = 0), punkt 4 (decyzja właściciela albo zapis odstępstwa), punkty 5–6 (test K4, uzasadnienie tooling). Następnie Evaluator r2 z ponownym pomiarem check i node --test. Push, PR, merge i deploy pozostają zakazane.

RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
