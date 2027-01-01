STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts bez polskich napisów na stałe (K1), EN dodany i testy zielone (K2), typecheck, check, node --test, harness:i18n, check-new-code-en 0 blokad (K3).
ZMIANY/COMMIT: 9961f6163bf6547e5ec1a078ab7bfbda29dd07c4 (gałąź claude-wip/d5-raport-czasow, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-czasow). Baza rundy 6f9071943daaefda4fba3473ff69c6d99f482222. Pliki (allowlista src-tauri/frontend-v2/** + locales/*/ui-misc3.ftl):
- locales/pl/ui-misc3.ftl, locales/en/ui-misc3.ftl: nowe klucze prr-file-prefix (PL civ-perf-raport-, EN civ-perf-report-) i prr-date-locale (PL pl-PL, EN en-US).
- src-tauri/frontend-v2/src/ui/perfReport.ts:84 `new Date().toLocaleString(t('prr-date-locale'))`; :296 `` ?? `${t('prr-file-prefix')}${formatTimestamp()}.txt` ``.
- src-tauri/frontend-v2/tools/i18n-visible-text.allow.json: usunięty wpis "src/ui/perfReport.ts": ["civ-perf-raport-{}.txt"].
- src-tauri/frontend-v2/tools/dom-harness/mutate.mjs: przywrócone bajty z 042e469dbd (cudzysłowy wzorca M6).
- src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs (nowy, ASCII): treść raportu i nazwa pliku w PL i EN.
Commit nie wypchnięty; brak merge, PR, push, deployu; gra/ nietknięte.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. PRZYJMUJĘ — perfReport.ts:296 zawierał literał `civ-perf-raport-${formatTimestamp()}.txt`. Zamieniony na `${t('prr-file-prefix')}${formatTimestamp()}.txt` (plik:linia 296). Klucz w locales/pl/ui-misc3.ftl (`prr-file-prefix = civ-perf-raport-`) i locales/en/ui-misc3.ftl (`prr-file-prefix = civ-perf-report-`). Wpis allow.json dla tego wzorca usunięty (diff: `-  "civ-perf-raport-{}.txt"`). Dowód bramki: `npm run check` EXIT=0 (w tym verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0); `npm run -s harness:i18n` WYNIK: PASS; `node --test tools/i18n-*.test.mjs src/i18n/*.test.mjs` pass 102 fail 0. Odwrócenie overlay (tools/i18n-overlay.mjs) zamienia `${t('key')}` na tekst PL, więc bajty pozostają zgodne z pinem 07d2fbd72 (sha256 6cfdd727…).
2. PRZYJMUJĘ — zmiana cudzysłowów M6 była zbędna. Przywrócono treść z 042e469dbd (`git show 042e469dbd:…/mutate.mjs`, kopia pliku, bez checkoutu). `git diff 042e469dbd -- …/mutate.mjs` daje pusty wynik. Nie uruchamiałem pełnego `harness:mutate` (14 przebiegów harnessu), więc skuteczność M6 nie została wykonana, a jedynie wyprowadzona z kodu: mutate.mjs liczy wzorzec w źródle po odwróceniu overlay, a linia `lines.push(\`${t('prr-build-stamp', …)}\`)` po odwróceniu daje `` `Stempel builda: ${perfDiagnostics().buildStamp}` `` (count=1).
3. PRZYJMUJĘ — data raportu była zawsze pl-PL. Teraz `new Date().toLocaleString(t('prr-date-locale'))` (perfReport.ts:84), PL pl-PL, EN en-US. Wybrałem klucz Fluent zamiast `getLanguage()`: overlay odwraca tylko wywołania t(), więc wywołanie z getLanguage() złamałoby gate bajtowy PL. Dowód: test "EN: header, en-US date…" sprawdza `toLocaleDateString('en-US')` w EN i brak formatu PL; test "PL: header, pl-PL date…" sprawdza `toLocaleDateString('pl-PL')`; 4/4 pass.
4. PRZYJMUJĘ — dodany test src/i18n/perf-report-pl-en.test.mjs (commit 9961f6163b). Moduł perfReport.ts bundlowany przez esbuild z podmianą `../i18n` (core.ts + locales), `../controller/staticCatalog` i `../controller/diagnostics` (stuby). Testy: nagłówek PL i EN, data pl-PL/en-US, stempel "Stempel builda: TEST-STAMP" / "Build stamp: TEST-STAMP", brak "raport" w EN, nazwa pliku buildPerfReportFilename PL `civ-perf-mala-swiat-<ts>.txt` i EN `civ-perf-map-world-<ts>.txt`, klucz prr-file-prefix w obu językach. Wynik: `node --test src/i18n/perf-report-pl-en.test.mjs` pass 4 fail 0. Zakres: funkcja showPerfReportModal (fallback przycisku pobierania) nie jest eksportowana, więc jej wiersz 296 pokrywa tylko gate bajtowy i harness, nie test jednostkowy.
5. DO DECYZJI CZŁOWIEKA — wpisy pl:prr-* / en:prr-* w tools/i18n-nazwy-z-kodu.exceptions.json (14 wpisów, m.in. pl:prr-error, prr-river-main, prr-river-main-medium) zachowują nazwy wewnętrzne (buildScene, riverGenPhase=main) dosłownie, bo PL musi pozostać bajt w bajt z webem (K1). Czy taki wyjątek jest dopuszczalny, rozstrzyga FC/właściciel; wytwór tego sam nie rozstrzyga. Uzasadnienie w polu description każdego wpisu.

TESTY (po zmianach, HEAD 9961f6163b):
- npm run -s typecheck: EXIT=0
- npm run -s check: EXIT=0
- npm run -s test:i18n: pass 7 fail 0
- npm run -s harness:i18n: WYNIK: PASS (czas wall 3229 ms, CPU 3974 ms, budżet 60000 ms; porównanie z innymi tematami nie wykonane)
- node --test tools/i18n-*.test.mjs src/i18n/*.test.mjs: pass 102 fail 0
- node --test tools/i18n/check-new-code-en.test.mjs: pass 122 fail 0
- node tools/i18n/check-new-code-en.mjs --base 042e469dbd --head HEAD: 0 hit(s), 0 warning(s), EXIT=0
- node --test src/i18n/perf-report-pl-en.test.mjs: pass 4 fail 0
- git diff --check (staged) bez błędów.
- Cargo nie uruchamiano; nie tworzono CARGO_TARGET_DIR, więc nie było czego usuwać.
- Nie wykonano npm run build/dev, natywnej aplikacji Tauri ani pełnego harness:mutate.

BLOKADY: brak. Ograniczenie: harness:mutate nie uruchomiony (patrz zarzut 2).
RUNDY: 2/10
NASTĘPNY KROK: Evaluator r3 i Final Control: weryfikacja commita 9961f6163b (zarzut 5 do decyzji FC/właściciela).
DEPLOY/PUSH: NIE WYKONANO
