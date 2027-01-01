STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K01A-K03-20270101
GOAL: Poz. 169: naprawić czerwone run-k01a i run-k03-units (pozostałość D5-144) albo nazwać przyczynę i właściciela.
ZMIANY/COMMIT: commit 1e378fab97d96ecac0911f05cbda02d6e28204e5 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k01a, gałąź claude-wip/d5-k01a, baza 4db1d7d9c6). Allowlista zachowana. Zmienione pliki (8 wstawień, 6 usunięć):
  - .github/workflows/frontend-v2.yml (komentarz kroku „K-series harnesses”, linie 243-244)
  - src-tauri/frontend-v2/tools/dom-harness/run-k03-units.mjs (linia 36, komunikat użycia)
  - src-tauri/frontend-v2/tools/dom-harness/run-k01a.mjs (linia 111, komunikat błędu)
  - src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (nagłówek, linie 4-6)
  Brak zmian w kodzie logiki, w gra/ i w pinach. Plik 11-evaluator-r1.md pozostaje nieśledzony (nie dodany do commita).
TESTY:
  - node --check: run-k03-units.mjs, run-k01a.mjs, k-odstepstwa.mjs — OK.
  - import k-odstepstwa.mjs (ODSTEPSTWA, 10 wpisów) — OK.
  - actionlint .github/workflows/frontend-v2.yml — OK (bez uwag).
  - git diff --check (przed commitem) — OK.
  - tools/i18n/check-new-code-en.mjs --base 4db1d7d9c6 — 0 trafień, 0 ostrzeżeń, 8 dodanych linii w 4 plikach, 1 commit własny.
  - Nie uruchamiano ponownie harnessów run-k01a i run-k03-units ani cargo: zmiany dotyczą wyłącznie komentarzy i tekstów komunikatów, bez wpływu na wynik porównania. Czerwień/zieleń z rundy 0 nie była w tej rundzie re-mierzona.
  - Cargo: nie użyto, katalog CARGO_TARGET_DIR nie powstał (nic do usunięcia). npm ci: nie wykonano (nie było potrzeby).
BLOKADY: brak techniczny. Uwaga: zarzut 4 pozostaje zgodnie z ustaleniem Evaluatora (bez zmiany klucza).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator r2 — weryfikacja commitu 1e378fab97 względem zarzutów 1-5 (plik:linia wyżej).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — komentarz nad krokiem „K-series harnesses (jsdom, pin-manifest)” twierdził, że wszystko przechodzi przy pinie edb8fb56. Poprawka: frontend-v2.yml linie 243-244 dopisują wyjątek: run-k03-units i run-k01a używają web 9b019a7d8 (repin UI-3-E), referencja w $web9b_dir (linie 258-263 były już opisane). Dowód: `sed -n 243,246p .github/workflows/frontend-v2.yml` pokazuje „Exception: run-k03-units and run-k01a use web 9b019a7d8”; actionlint OK.

2. PRZYJMUJĘ — run-k03-units.mjs:36 miał „z edb8fb56”. Poprawka: „z 9b019a7d8”. Dowód: linia 36 `Uzycie: node tools/dom-harness/run-k03-units.mjs --pin-dir <katalog z gra/src i gra/data z 9b019a7d8>`; node --check OK.

3. PRZYJMUJĘ — run-k01a.mjs:111 podawał „markery 86d510c66”, a warunek REPINNED (linia 109) obejmuje K_REV_WEB (86d510c66) i K_REV_WEB3 (9b019a7d8). Poprawka: komunikat podaje obie rewizje markerów: „markers 86d510c66 or 9b019a7d8 — --sel-pin-dir <pin dir of edb8fb56> is required …”. Komunikat przepisano też na angielski, żeby bramka języka nie zgłosiła zmienionej linii z polskimi znakami (bramka: 0 trafień). Dowód: linia 111; node --check OK.

4. ODRZUCAM — klucz `kcs-zdrowie-dodaje-do-wzrost` nie jest zmieniany. Dowód: k-odstepstwa.mjs:30 ma ten sam klucz co wpis rejestru tools/i18n-web-divergence.json:1451 (`"key": "kcs-zdrowie-dodaje-do-wzrost"`) i użycie w src/ui/cityPanel/k03-cards.ts:129 (`tx('kcs-zdrowie-dodaje-do-wzrost')`). Zmiana klucza rozjechałaby tabelę z rejestrem (wymaganie nagłówka k-odstepstwa.mjs). Klucz zawiera wyłącznie ASCII, więc bramka języka go nie zgłasza; wynik bramki: 0 ostrzeżeń.

5. PRZYJMUJĘ — nagłówek k-odstepstwa.mjs:4-6 podawał „pin 07d2fbd72”. Poprawka: „referencja pinu zależy od harnessu (np. run-k03-units: web 9b019a7d8; patrz komentarz przy wpisie w ODSTEPSTWA i krok CI „K-series harnesses”)”. Stary identyfikator 07d2fbd72 został usunięty z pliku (grep: brak trafień). Dowód: `grep -n 07d2fbd72 src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` — pusto; import modułu OK.

## Uwagi
- Zmiany dotyczą wyłącznie komentarzy i komunikatów; nie zmieniają wyniku run-k01a ani run-k03-units.
- Bramka „mutacja czerwieni” (K3) i pełny bieg CI nie były w tej rundzie uruchamiane.
- Raport nie jest dodany do commita; plik leży w worktree tematu.
