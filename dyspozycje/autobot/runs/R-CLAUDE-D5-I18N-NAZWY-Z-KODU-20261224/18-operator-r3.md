# 18-operator-r3 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd.
RUNDA: 3/5 (poprawka ustaleń Final Control rundy 2, punkty 1–9; to samo ID, ta sama gałąź)
BAZA RUNDY: HEAD `8db48a40c` (gałąź `claude-wip/d5-nazwy-z-kodu`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu`)

## ZMIANY/COMMIT

Commit: pełny SHA podany w polu `commit` wyniku (commit tej rundy, na HEAD `8db48a40c`). Pliki dodane przez `git add` konkretnych ścieżek (bez `git add -A`):

- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/10b-k1-tabela-przed-po-r1.md` (punkt 1)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/18-operator-r3.md` (ten raport)
- `src-tauri/frontend-v2/tools/dom-harness/pix-text-divergence.mjs` (nowy, punkt 2)
- `src-tauri/frontend-v2/tools/dom-harness/pix-text-divergence.test.mjs` (nowy, punkt 2)
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs` (punkt 2: wydzielone sprawdzenie, import; punkt 3: komentarz)
- `src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs` (punkt 3)
- `src-tauri/frontend-v2/tools/dom-harness/k08d-subs.mjs`, `k08e-subs.mjs`, `run-repin-ui2f.mjs` (punkt 3: komentarze D5)
- `src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu-lib.mjs`, `i18n-nazwy-z-kodu.test.mjs`, `i18n-nazwy-z-kodu-tekst.test.mjs`, `i18n-ticket-number.test.mjs` (punkt 3)
- `src-tauri/frontend-v2/src/controller/fieldPower.ts` (JSDoc, punkt 3), `fieldPower.test.mjs`, `localizedError.test.mjs` (punkt 3: komentarze i tytuł testu T10)

Brak zmian w `gra/`, `locales/` (poza odczytem), Rust, workflow. Brak zmian w `WERSJE.md`, manifestach i wpisach `i18n-web-divergence.json`.

## PUNKTY USTALEŃ FINAL CONTROL RUNDY 2

1. **K1 tabela przed/po — NAPRAWIONE.** Kolumny PO (PL i EN) wygenerowano ponownie ze skryptu na `locales/{pl,en}/*.ftl` w `8db48a40c`. Skrypt sprawdził 152/152 kluczy PL i EN: 7 komórek różniło się od `16e13e6a9` (err-field-power-fields, err-field-power-finite, err-field-power-not-number — PL i EN; err-load-no-generation — EN), pozostałe 297 z 304 komórek PO bez zmian. Walidacja metody: przed zapisem skrypt dał 7 różnic i żadnej innej, więc sposób łączenia wierszy i escapowania zgadza się z dotychczasową tabelą. Zaktualizowano nagłówek „PO = …” i podsumowanie. Kolumny PRZED (e7d23da) nietknięte.

2. **B2 — PIX_TEXT_DIVERGENCE — NAPRAWIONE.** Sprawdzenie wydzielono do `tools/dom-harness/pix-text-divergence.mjs` (`pixCountsAsDiff(key, equal)`, mapa `PIX_TEXT_DIVERGENCE` przeniesiona tam z `run-repin-ui3b.mjs`). Reguła: scena z wpisem musi mieć różne PNG (wpis nadal potrzebny), scena bez wpisu musi mieć PNG równe; wpis z równymi PNG jest nieaktualny i liczy się jako różnica. Test `pix-text-divergence.test.mjs` (5 przypadków): bez wpisu i równe → nie różnica; bez wpisu i różne → różnica; z wpisem i różne → nie różnica; z wpisem i równe → różnica (nieaktualny wpis); zawartość mapy (3 klucze siege@360x640). Import w `run-repin-ui3b.mjs` przeniesiony do nagłówka modułu (w pierwszej wersji trafił do szablonu `RUST_TS`, co dało ReferenceError; poprawione i ponownie uruchomione).

3. **Komentarze i nowy kod po angielsku — NAPRAWIONE dla wskazanych plików i dla pozostałych D5-dodanych linii komentarzy z polskimi znakami.** Przepisano po angielsku: `tools/i18n-nazwy-z-kodu-lib.mjs`, `tools/i18n-nazwy-z-kodu.test.mjs` (komentarze, JSDoc, tytuły testów, komunikat asercji), `tools/i18n-nazwy-z-kodu-tekst.test.mjs` (komentarze, JSDoc, tytuły testów, komunikat „missing key”), `tools/dom-harness/k4-dom-expand.mjs` (komentarze i JSDoc), blok D5 w `tools/dom-harness/run-repin-ui3b.mjs`, JSDoc przy `decodePower` w `src/controller/fieldPower.ts`, a także D5-dodane komentarze w `k08d-subs.mjs` (3 linie), `k08e-subs.mjs` (1), `run-repin-ui2f.mjs` (1), `i18n-ticket-number.test.mjs` (1), `fieldPower.test.mjs` (4 komentarze + tytuł testu T10), `localizedError.test.mjs` (JSDoc). Polskie wartości, które są przedmiotem testu (teksty locales, oczekiwane napisy, cytaty tekstu gracza w komentarzach), zostały bez zmian.

   Pozostaje po polsku, świadomie (nie zmieniano):
   - (a) **Teksty logów i komunikaty `message` w kodzie** (`src/controller/fieldPower.ts`, `saveLoad.ts`, `foundFirstCity.ts`, m.in. `Siła pola: ${where} musi mieć dokładnie…`, `Silnik zwrócił odpowiedź…`). Final Control oznaczył to jako decyzję działu: **DO DECYZJI DZIAŁU**.
   - (b) Komentarze pre-existing (sprzed D5), np. nagłówki `k08d-subs.mjs`/`k08e-subs.mjs`, `fieldPower.ts` linie 6–9, 17–18, 62, 70–71, 116–117, nagłówek `run-repin-ui3b.mjs`, tytuły pozostałych testów w `fieldPower.test.mjs` (sprzed D5). Nie są „nowym kodem”.
   - Skan wykrywał linie z polskimi znakami diakrytycznymi (`ąćęłńóśźż`). Komentarze po polsku bez takich znaków tym skanem nie są wykrywane; nie przeglądano ich ręcznie w całym repo.

4. **(decyzja działu) „defense” zamiast „defence” w `err-field-power-fields` EN — NIE ZMIENIANO.** Ustalenie oznaczone przez Final Control jako decyzja działu, więc operator nie rozstrzyga. Przeciw zmianie na „defence”: tekst EN wymienia nazwy pól z kodu (`attack, defense, total`), a pisownia „defence” rozjechałaby się z nazwą pola w danych, co osłabia wartość diagnostyczną komunikatu. Za zmianą: reguła dispatchu o pisowni brytyjskiej w zmienionych tekstach EN. **DO DECYZJI DZIAŁU** (razem z pytaniem, czy nazwy pól mają być widoczne w tekście EN; PL już tłumaczy je na „atak, obrona, suma”).

5. **ui2c — odnotowane.** Harness `run-repin-ui2c` na gałęzi: `różnic=557` (ta sama liczba co na HEAD `8db48a40c`, którą podał Final Control; Final Control podał 560 dla bazy e7d23da). Czerwony od bazy, nie nowa wada. Różnica −3 pochodzi z jawnych wpisów; do raportu integracji.

6. **K3 — rozszerzenie tolerancji, odnotowane (bez zmiany kodu).** `k4DomText` (`tools/dom-harness/k4-dom-expand.mjs`) stosuje wszystkie wpisy `lang: pl`, które nie są `kind: plural`. Obejmuje to 8 starszych wpisów NUMER-ZGLOSZENIA w harnessach ui2c/ui3b/ui3c. Do raportu integracji jako rozszerzenie tolerancji.

7. **K3 — zmienione wpisy plural, odnotowane.** `kcs-trasy-handlowe-z-budynkiem` i `k08d-handel-trasy-handlowe-z-budynkiem` w `tools/i18n-web-divergence.json` (value, webValue, changedWords). Zgodne z wariantem B; rodzaj wpisu nie został osłabiony. Bez zmian w tej rundzie.

8. **K6 / K7 — odnotowane.** Brak zrzutów przed/po dla panelu handlu, panelu porządku i startu (K6 niespełnione; według B1/Q5 nie blokuje). K7 (CI po pushu) poza zakresem agentów, NIE WYKONANO.

9. **Trailery — odnotowane.** `51d03f5a3` i `16e13e6a9` mają trailer `Claude Haiku 5.5`. Historii nie przepisywano (bez rebase, zgodnie z zasadą izolacji). Commit tej rundy ma trailer z dispatchu (`Claude <noreply@anthropic.com>`).

## TESTY

Wszystkie wyniki na worktree po zmianach (przed commitem), Node v22.24.0. Logi w `/tmp/claude-0/s/978716030049/scratchpad/k1r3/`.

- `node --test` wszystkich `*.test.mjs` z `src/` i `tools/` (lista z `find`, jak w CI): **480 / 480 PASS**, RC 0 (`node-test-all.log`). W tym 5 nowych testów `pix-text-divergence.test.mjs`.
- `npm run typecheck`: RC 0.
- `npm run typecheck:harness`: RC 0.
- `npm run check` (import-guard, kopie pinów, manifesty repin, wyjątki r4, kompletność portu): RC 0.
- `npm run harness:i18n` (PL↔EN, jsdom): RC 0.
- `npm run harness:i18n:mutate` (dowód czerwieni): RC 0.
- `git diff --check`: bez uwag.
- Harness `run-repin-ui3b` (Chromium, web 9b019a7d8 z `git archive`):
  - BAZA e7d23da: `różnic=37` (VEC ng 31 + PIX ng 6).
  - HEAD 8db48a40c: `różnic=37` (ta sama struktura).
  - Gałąź po zmianach: `różnic=37`, `PIX_różnych=6`, `asercji_pokrycia=55/55`, `błędów_strony=0`. Trzy PNG siege@360x640 są RÓŻNE i listowane (`odstępstwo tekstu`), więc nie liczą się. Pozostałe 37 różnic to sekcja `ng` (ustawienie „Automatyzacja budowy”, `ng-k4-ustawienia`, `ng-k4-autobuild-wl`), która jest już na BAZIE e7d23da. Nie jest to nowa różnica tej rundy. Liczba jak na BAZIE, więc K4 w zakresie tej rundy zachowany.
- Harness `run-repin-ui2c` (web 86d510c66): `różnic=557` (jak HEAD; baza wg Final Control 560). Bez nowych różnic.
- Harness `run-repin-ui3c` (web 9b019a7d8): **`różnic=0`**, `PIX_różnych=0`, `asercji=14/14`, RC 0. Potwierdza, że poprawka spacji końcowej (`{" "}`) działa (B2 z rundy 2).
- `npm run harness:newgame` (`run-repin-ui2f`, baza `expected-newgame-diffs.json`): **`oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0`**, RC 0.
- Nie uruchamiano natywnej aplikacji Tauri (zakaz z dispatchu). Nie uruchamiano `cargo` (rund bez zmian w Rust). Nie wykonano `npm run build` w `gra/` (zakaz).
- Tymczasowe kopie HEAD i BAZY (`k1r3/head`, `k1r3/base`) służą tylko do porównania; nie są w repo.

## BLOKADY

- Brak blokad technicznych.
- DECYZJE DZIAŁU (nie blokują tej rundy wg Final Control): (a) pisownia i zawartość nazw pól w `err-field-power-fields` EN (punkt 4); (b) teksty logów po polsku w `fieldPower.ts`, `saveLoad.ts`, `foundFirstCity.ts` (punkt 3a).
- K6 (zrzuty przed/po dla trzech ekranów) i K7 (CI po pushu) nie w zakresie agentów (punkt 8).

## RUNDY

3/5 (zużyte: 3; pozostałe: rundy 4 i 5). Po rundzie 5 bez PASS: LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Final Control rundy 3 na tym samym ID i gałęzi, z SHA z pola `commit`. Przy tym: rozstrzygnięcie działu w punktach 3a i 4 (decyzje, nie poprawki operatora). Integracja i READY_FOR_DEPLOY dopiero po Final Control i decyzji działu.

## DEPLOY/PUSH: NIE WYKONANO
