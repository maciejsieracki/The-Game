STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts miał polskie napisy na stałe; przeniesione na klucze Fluent (PL i EN). Obrona r1: naprawa zarzutów 1 i 2 Evaluatora, odpowiedź na zarzut 3.
ZMIANY/COMMIT: commit e9efcf7750 (gałąź claude-wip/d5-raport-czasow, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-czasow). Pliki w commicie (git add konkretnych plików): src-tauri/frontend-v2/tools/dom-harness/mutate.mjs (wpis M6), src-tauri/frontend-v2/src/main.ts (odświeżanie chipa). perfReport.ts NIEZMIENIONY (bajtowo zgodny z ledgerem R4). Brak zmian w gra/, Rust, WERSJE.md. Plik 10-operator-r1.md nadal niezacommitowany (zgodnie z ustaleniem rundy 1).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — mutate.mjs:28 był niepoprawnym JS (apostrofy w literale w pojedynczych apostrofach). Naprawa: wzorzec zapisany w cudzysłowach podwójnych i dopasowany do TEKSTU PINOWANEGO (mutate.mjs czyta `pinnedBytes(...)`, czyli wersję sprzed nakładki i18n, więc wzorzec z `t('prr-build-stamp', ...)` nie mógł trafić; poprawny to tekst z perfReport.ts:171 odwrócony nakładką: `Stempel builda: ${perfDiagnostics().buildStamp}`, cytat: `lines.push(\`Stempel builda: ${perfDiagnostics().buildStamp}\`)`). Dowody: `node --check tools/dom-harness/mutate.mjs` → SYNTAX_OK; skrypt liczący dopasowania na pinnedBytes(perfReport.ts) → `M6 count 1` (warunek mutate.mjs: count === 1). Pełnego `npm run harness:mutate` NIE uruchomiono: wymaga `--pin-dir` z gra/src i gra/data (pin 042e469 / edb8fb56) oraz przeglądarki; gra/ jest poza zakresem tematu, więc nie kopiowano jej do worktree. Stąd M6 nie jest potwierdzona jako czerwona w przebiegu — to otwarta bramka, patrz NASTĘPNY KROK.

2. PRZYJMUJĘ — chip nie odświeżał napisów po zmianie języka. Naprawa w main.ts: nowa funkcja `refreshPerfReportChip` (main.ts, w pobliżu `refreshTranslatedViews`), wywoływana z `refreshTranslatedViews` (podpiętej do `onLanguageChange`, main.ts:224). Funkcja znajduje `document.getElementById('civ-perf-chip')` (stała CHIP_ID z perfReport.ts:21 = 'civ-perf-chip'), jeśli chip istnieje ustawia `textContent = t('prr-title-short')` i `title = t('prr-chip-title')`. Dowód: main.ts:216-232 (cytat: `refreshPerfReportChip();` w ciele refreshTranslatedViews). Uzasadnienie wyboru miejsca: zmiana perfReport.ts zmieniłaby portSha256 (ledger tools/repin-r4-exclusions.json, wpis perfReport.ts: portBytes 11908, sha 6cfdd727…); weryfikator verify-repin-r4-exclusions.mjs (linia 176) i ledger wymagałyby zmiany pinu, czego ta runda nie robi. main.ts jest poza pinowaniem (wyjątek w ledgerze), już importuje `t`, więc zmiana nie wymaga nowych zależności. Wynik: czy chip po zmianie języka pokazuje nowy napis — zweryfikowane kodem i typecheckiem, NIE w przeglądarce (brak uruchomienia aplikacji w tej rundzie).

3. ODRZUCAM — zarzut dotyczy zachowania zapisu raportu w localStorage (perfReport.ts:191-192 `localStorage.setItem(PERF_REPORT_STORAGE_KEY, text)`), a nie zmiany wprowadzonej w tym temacie. Web robi to samo: `git show 07d2fbd72:gra/src/ui/perfReport.ts` linia 191 zapisuje tekst raportu w chwili generowania, więc port zachowuje zachowanie webu. Zmiana (np. regeneracja tekstu przy otwarciu modala) byłaby zmianą zakresu poza GOAL K1-K3 i nie jest naprawiana w tej rundzie; nie jest to też pytanie „czy jak w webie”, bo web rozstrzyga. Zarzut już dziś zostaje jako osobny temat do ewentualnego otwarcia; nie blokuje.

TESTY (worktree, po poprawkach; baza przy zmianach: commit 98ed1ca66d):
- npm run typecheck: EXIT 0
- npm run test:i18n: EXIT 0 (pass, fail 0)
- npm run harness:i18n: EXIT 0, WYNIK: PASS (czas: wall 2787 ms, CPU 3448 ms)
- npm run check: EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3 copies, verify-repin-r4-exclusions: plików=33 wyłączeń=2304 niezgodnych=0, verify-port-completeness: bez_wpisu=0)
- node tools/i18n/check-new-code-en.mjs --base 042e469dbd --mode error: 0 trafień, 0 ostrzeżeń, 47 linii w zakresie (uwaga: skrypt leży w tools/i18n/, a nie w katalogu głównym frontend-v2, pierwsza próba ścieżki była błędna — to nie błąd kodu)
- git diff --check: czysty
- node --check tools/dom-harness/mutate.mjs: SYNTAX_OK; wpis M6 dopasowuje pinowany tekst dokładnie raz
- Cargo: nie uruchamiano (brak zmian Rust); CARGO_TARGET_DIR nie powstał.
- Natywna aplikacja Tauri: nie uruchamiana.

BLOKADY: brak blokad technicznych w zakresie tej obrony. Otwarte, nieblokujące:
  a. Pełny przebieg `npm run harness:mutate` (M6 czerwony) niewykonany — wymaga pin-dir z gra/ i przeglądarki, poza zakresem tematu.
  b. Odświeżenie chipa po zmianie języka potwierdzone kodem i typecheckiem, nie w przeglądarce.
  c. Zarzut 3 (zapis raportu w języku z chwili generowania) — poza zakresem, zgodnie z webem.
  d. Ograniczenia z 10-operator-r1.md punkty 2-4 (data pl-PL w EN, etykiety faz z katalogu, sceneTimingReport.ts) — bez zmian, poza tym tematem.
  Uwaga do raportu Operatora: punkt 1 ograniczeń („chip nie odświeża się przy zmianie języka, dodanie subskrypcji złamałoby R4”) jest w tej rundzie zrealizowany bez złamania R4 — przez main.ts.

RUNDY: 1/10 (obrona r1)
NASTĘPNY KROK: Evaluator (ponowna weryfikacja zarzutów 1-2 i pełnego zakresu K1-K3); przed FC: uruchomić harness:mutate z pin-dir, jeśli orkiestrator udostępni gra/ w pin-dir (M6 ma być WYKRYTA); potem Final Control; integracja orkiestratora po FC.
DEPLOY/PUSH: NIE WYKONANO
