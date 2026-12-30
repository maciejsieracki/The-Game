# 16-obrona-r2 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Odpowiedź na zarzut 1 Evaluatora rundy 2 (wpis ng-sum-easy w tools/i18n-web-divergence.json) z dowodem na pinie weba 07d2fbd72.
BASE: 6cee989bbcccff52b53060f7cc4f1ad22eb19e16

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ z zastrzeżeniem: uzasadnienie wpisu było błędne i zostało poprawione, ale wpisu NIE usunięto, bo opisuje realne odstępstwo.
   - Błąd w rekordzie: wpis cytował jako dowód web gra/data/ui-params.json:88 i newGameFlow.ts. Oba miejsca na pinie 07d2fbd72 mają „Łatwy” (ui-params.json:88 `"Łatwy",`; newGameFlow.ts:733 `indexOf('Łatwy')`). Ten dowód był więc błędny i został usunięty z uzasadnienia.
   - Dlaczego wpisu nie usuwam: klucz ng-sum-easy jest w porcie używany wyłącznie w wierszu podsumowania „Barbarzyncy” (src-tauri/frontend-v2/src/ui/newGameFlow.ts:2413 `? t('ng-sum-easy')`). Web w tym samym wierszu składa wartość bLabel = 'Latwy' dla barbariansLevel 'latwy' (pin 07d2fbd72, gra/src/ui/newGameFlow.ts:2249 `? 'Latwy'`, wiersz :2292 `['Barbarzyncy', bLabel]`). Port pokazuje więc „Łatwy” tam, gdzie web pokazuje „Latwy”. Odstępstwo jest realne i pasuje do decyzji T4 (poprawa polskich znaków).
   - Selektor trudności nie używa tego klucza: port używa ng-level-easy (newGameFlow.ts:1917, 2441), a pl/newgame.ftl:125 `ng-level-easy = Łatwy` zgadza się z web (ui-params.json:88). Stwierdzenie Evaluatora „po poprawce T4 port = web, więc wpis nie opisuje odstępstwa” jest nieprawdziwe dla tego wiersza.
   - Skutek dla mapowania weba: i18n-overlay.mjs (webPolishMessages) zamienia ng-sum-easy na webValue. Z wpisem web-view ma „Latwy” w wierszu barbarzyńców, czyli zgodnie z webem. Bez wpisu miałby „Łatwy” i rozjechałby się z webem. Selektor trudności (ng-level-easy) nie jest tym mapowaniem objęty.
   - Zmiany: tylko pole `reason` rekordu ng-sum-easy (linia 1526 tools/i18n-web-divergence.json). Pola kind, webValue, value bez zmian. Reason nadal zawiera „decyzja właściciela” (wymagane dla kind diakrytyki) i ma ponad 40 znaków.

## Korekta raportów Operatora (runda 1 T4 i NOTATKA 5, runda 2)

Operatorskie twierdzenie „web ma bez diakrytyków” dla ng-sum-easy było błędne. Stan na pinie 07d2fbd72:
- selektor trudności (ng-level-easy): web „Łatwy” (ui-params.json:88, newGameFlow.ts:733) — bez odstępstwa;
- wiersz podsumowania „Barbarzyncy” (ng-sum-easy): web „Latwy” (newGameFlow.ts:2249, 2292) — odstępstwo, zapisane w rekordzie;
- spr-nie-udalo-sie-odswiezyc: web bez diakrytyków potwierdzone (sciencePicker.ts:1452 `Nie udalo sie odswiezyc drzewka. Zamknij i otworz ponownie.`) — rekord poprawny, bez zmian.
Historycznych raportów 10-operator-r1.md i 14-operator-r2.md nie edytowano; korekta jest tutaj.

## ZMIANY/COMMIT

- src-tauri/frontend-v2/tools/i18n-web-divergence.json: tylko pole reason rekordu ng-sum-easy (1 linia, 1 insertion, 1 deletion).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/16-obrona-r2.md (ten raport).
- Plik 15-evaluator-r2.md (nieśledzony, nie należy do commita) pozostawiono bez zmian.
- Commit: patrz pole commit w StructuredOutput (commit z gałęzi claude-wip/d5-resztki-46 w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46).

## TESTY

- `git diff --check`: bez wyjścia (OK).
- Walidacja JSON (python3 json.load): OK. Rekordów: 156; plural 56 (bez zmian); diakrytyki 2 (bez zmian).
- `node --test tools/i18n-ticket-number.test.mjs` (w src-tauri/frontend-v2): 8/8 pass, 0 fail.
- `node --test tools/i18n-plural.test.mjs` (w src-tauri/frontend-v2): 11/11 pass, 0 fail.
- Nie uruchamiano pełnych bramek R6 (`bramki-przed-push --pelne`) ani cargo: runda obrony dotyczy jednego pola JSON, a zarzut wskazał dwa testy. Cargo nie było potrzebne, więc CARGO_TARGET_DIR nie powstał.
- Nie uruchamiano natywnej aplikacji Tauri ani `npm run build/dev` w gra/. gra/ nietknięte.

## BLOKADY

Brak.

## RUNDY

2/5. Brak limitu.

## NASTĘPNY KROK

Evaluator: ponowna ocena wpisu ng-sum-easy (uzasadnienie poprawione, wpis zostaje, bo opisuje odstępstwo w wierszu „Barbarzyncy”).
Uwaga do rozważenia przez orkiestratora (nie blokuje tej rundy): klucz ng-sum-easy jest współdzielony przez port tylko w wierszu barbarzyńców. Pełna zgodność z webem w tym wierszu wymagałaby osobnego klucza (nowy klucz poza obecną allowlistą, która dopuszcza tylko klucze z odmianą).

DEPLOY/PUSH: NIE WYKONANO
