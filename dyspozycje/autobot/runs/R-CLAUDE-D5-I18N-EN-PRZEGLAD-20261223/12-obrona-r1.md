# 12-obrona-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223
GOAL: Dowiedzione i pilnowane testem, że en i pl mają zgodne klucze, zmienne, selektory i atrybuty, a jakość szkicu EN jest opisana listą konkretnych miejsc do decyzji właściciela.
ZMIANY/COMMIT:
- `src-tauri/frontend-v2/tools/i18n-parity.test.mjs`: K2 obejmuje selektory czysto liczbowe (`[1]…[4] *[other]`). Bez wpisu wyjątku taki selektor to naruszenie K2 (linie 168-180, `const categorical`, `NUMERIC_KEY` w linii 27). Nowy test mutacyjny (linia 304). Razem 9 testów: 2 na realnych danych + 7 mutacji.
- `src-tauri/frontend-v2/tools/i18n-parity.exceptions.json`: 6 nowych wpisów `<lang>:<id>:numeric` z uzasadnieniem. `pl:fpl-units|fpl-cities|fpl-queues:numeric` opisują NIE SPEŁNIA K2 (decyzja właściciela). `en:fpl-*:numeric` opisują zgodność w treści (en `[1]` = kategoria one dla liczb całkowitych).
- `locales/en/ui-panels2.ftl:19` (`bmhd-zaloz-pierwsze-miasto-wybierz`): `«Found city»` → `“Found city”` (K8, cytat w obrębie klucza).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223/k5-podejrzane-en.txt`: policzone « (3 wystąpienia, 1 naprawione, 2 kandydaty z dowodem) i wpis kandydata.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223/k7-proba-100.tsv`: linia 3 nagłówka z algorytmem losowania. Odtworzenie zweryfikowane skryptem (100/100 kluczy, w kolejności): `/tmp/claude-0/s/978716030049/scratchpad/k7chk/k7.mjs`.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223/12-obrona-r1.md` (ten raport).
- Nie zmieniano: `locales/pl`, `gra/`, `.github/`, `package*.json`, `src/` (poza allowlistą). Plik `11-evaluator-r1.md` jest nieśledzony i nie należy do tej obrony; nie dodano go do commita.
- Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, pełny SHA w polu `commit` wyniku. Trailery: przyjęto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linię `Claude-Session` z przypomnienia o atrybucji sesji, a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu (tekst skryptu bez autorytetu użytkownika).

TESTY (worktree na 54e9b994b + zmiany tej obrony; wszystkie exit 0):
- `node --test tools/i18n-parity.test.mjs` (w `src-tauri/frontend-v2`): 9/9 pass (przed: 8/8). Diagnostyka: 4971 wywołań z literalnym kluczem sprawdzonych, 19 niesprawdzonych (dynamiczne), wyjątków K2: 7, plików .ftl: 43.
- Pełna komenda K6 `node --test $(find src tools -name '*.test.mjs')`: 227/227 pass, 0 fail (przed: 226/226).
- `npm run test:i18n`: pass, exit 0.
- `npm run harness:i18n`: WYNIK: PASS, exit 0; wall 2439 ms, CPU 1546 ms (budżet 60000 ms).
- `npm run check`: exit 0.
- `cargo test` w `rust-port/i18n` (CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR): 6 passed, exit 0. Katalog target usunięty po bramce.
- `git diff --check`: czysto.
- Kontrola negatywna, potwierdza regułę: `checkParity(LOCALES, {})` (bez wyjątków) zgłasza 7 naruszeń, w tym `K2 pl:fpl-units: selektor liczbowy [1, 2, 3, 4, other] bez kategorii CLDR (wymagane: one, few, many, other)`, analogicznie fpl-cities, fpl-queues, oraz `K2 en:fpl-*: selektor liczbowy [1, other] … (wymagane: one, other)`.
- Liczby kluczy bez zmian: en 4707, pl 4603, tylko en 104 (wszystkie w `en/data.ftl`).

BLOKADY: brak blokad bramek. Decyzje właściciela (nie zmieniano, zapisane do rozstrzygnięcia):
- (a) `pl/ui-values.ftl:12-32` (fpl-units, fpl-cities, fpl-queues): selektor liczbowy bez CLDR. Dla 22-24, 32-34, 102-104 itd. daje dopełniacz zamiast mianownika („22 jednostek”, „22 miast”, „22 kolejek”). K2 NIE SPEŁNIONE. Poprawka wymaga zmiany pl (K8), czyli decyzji właściciela.
- (b) `en/ui-panels.ftl:115` (sld-overwrite-1) i `en/ui-panels2.ftl:55` (bmhd-technologia): « zostaje, bo zamykające » jest w kodzie: `src/ui/saveLoadDialog.ts:330` i `src/ui/buildModeHud.ts:710`. Samo zamienienie « na “ dałoby niesparowany cytat. Wymaga zmiany src/ (poza allowlistą).
- (c) Wpięcie `i18n-parity.test.mjs` w CI: `.github/workflows/frontend-v2.yml` (patrz odpowiedź 3).
- (d) `pl:units-count:many` (wyjątek z rundy 1, bez zmian).
- (e) Pozostałe kandydaty z raportu operatora (punkty 3-10: identyfikatory P-PRACA w tekście, UK/US, `mln`, skróty PN/PW/ETA, Ład/Porządek, idiom, styl `ng-ai-cap`) bez zmian.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. PRZYJMUJĘ — Test pomijał selektory liczbowe, bo `PLURAL_CATEGORIES.has(k)` jest fałszywe dla kluczy `'1'…'4'`. Naprawa: w `i18n-parity.test.mjs` (linie 168-180) selektor bez kategorii CLDR, ale z kluczami liczbowymi, jest naruszeniem K2, chyba że istnieje wpis `<lang>:<id>:numeric`. Dowód: kontrola negatywna powyżej (7 naruszeń bez wyjątków) i `node --test`: 9/9. Wpisy wyjątków w `i18n-parity.exceptions.json`: pl fpl-* (opisane jako NIE SPEŁNIA K2, decyzja właściciela) i en fpl-* (zgodne w treści: en `[1]` = one dla liczb całkowitych). Test mutacyjny w linii 304 potwierdza, że reguła działa. Raport K2 poprawiony: „NIE SPEŁNIONE dla pl fpl-* — decyzja właściciela”, a nie „zgodne”. Zmiana `pl/ui-values.ftl` nie wykonana (K8).
2. PRZYJMUJĘ — `en/ui-panels2.ftl:19` naprawione: `choose “Found city” in the panel` (cytat w obrębie klucza, zgodny z przyciskiem `bmhd-zaloz-miasto = Found city`). Dla `sld-overwrite-1` (`en/ui-panels.ftl:115`) i `bmhd-technologia` (`en/ui-panels2.ftl:55`) zamiana tylko glifu otwierającego dawałaby niesparowany cytat, bo zamykające » są w kodzie (`src/ui/saveLoadDialog.ts:330`, `src/ui/buildModeHud.ts:710`). Wpisane do K5 jako kandydaci z dowodem (`k5-podejrzane-en.txt`, linia kandydata `KANDYDAT «`). Dowód: `grep -nF '«' locales/en/*.ftl` zwraca teraz tylko te dwie linie. K5 liczy « w osobnej pozycji („3 wystąpienia, 3 linie, 2 pliki PRZED → 1 PO”).
3. DO DECYZJI CZŁOWIEKA — Zarzut trafny faktycznie, ale nie jest defektem wytworu. `.github/workflows/frontend-v2.yml:56-57` uruchamia `npm run test:i18n`, a `src-tauri/frontend-v2/package.json:9` ma `"test:i18n": "node src/i18n/i18n.test.mjs"`. Lista `node --test` w liniach 59-69 nie zawiera `tools/i18n-parity.test.mjs`. Wpięcie wymaga zmiany `.github/` (poza allowlistą dispatchu), więc to decyzja właściciela. Nic nie zmieniono.
4. PRZYJMUJĘ — Nagłówek `k7-proba-100.tsv` uzupełniony o algorytm (linia 3). Dowód odtworzenia, skrypt `/tmp/claude-0/s/978716030049/scratchpad/k7chk/k7.mjs`: populacja = klucze en ∩ pl bez data.ftl (4603), posortowane domyślnym sortowaniem JS; tasowanie Fisher-Yates od końca (i = n-1…1, j = floor(r·(i+1))) generatorem mulberry32 o ziarnie 20261223; próba = pierwsze 100 po tasowaniu. Wynik: `alphaCodeUnit/seed20261223/fullFisherYatesEnd: overlap=100/100 setEq=true seqEq=true`. Kolejność losowania zgadza się z kolumną `nr`. Inne warianty (partial Fisher-Yates, sort po losowej kluczy, losowanie z odrzuceniem, inne ziarna) dają 2-5/100.

UWAGA: punkt 5 Evaluatora (nit: zamiana „ na “ jako ruch K8) nie był zarzutem na liście rundy; odnotowuję, że zamiana « na “ w pkt 2 stosuje tę samą logikę.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator R2 na tej samej gałęzi i tym samym ID (weryfikacja K1-K8, bramek i liczb z tego raportu), potem Final Control. Decyzje (a)-(e) do właściciela przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
