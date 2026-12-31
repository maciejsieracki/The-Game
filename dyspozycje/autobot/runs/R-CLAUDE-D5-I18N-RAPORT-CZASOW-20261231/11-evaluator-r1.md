STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts bez polskich napisów na stałe; teksty przeniesione na klucze Fluent (PL i EN); PL znak w znak bez zmian; typecheck, check, node --test, harness:i18n i check-new-code-en zielone.
ZMIANY/COMMIT: oceniany commit 98ed1ca66d (baza 042e469dbd). Diff: 5 plików, +158/-46. Allowlista: src-tauri/frontend-v2/src/ui/perfReport.ts (w allowliście), src-tauri/frontend-v2/tools/dom-harness/mutate.mjs (w allowliście, podpis M6), locales/pl/ui-misc3.ftl i locales/en/ui-misc3.ftl (pliki Fluent używane przez frontend-v2, poza gra/), dyspozycje/autobot/runs/.../00-dispatch.md (katalog runu). Brak zmian w gra/. git diff --check: czysto. Brak kluczy kolidujących z innymi plikami .ftl (41 kluczy prr-* tylko w ui-misc3).
TESTY (świeży worktree na 98ed1ca66d, npm ci w src-tauri/frontend-v2, wykonane przeze mnie):
- K1 (grep perfReport.ts po polskich znakach i wielkich literach): brak napisów na stałe; pozostałe wystąpienia to komentarze i funkcyjne ł->l w slugLabel. OK.
- K1 (PL znak w znak): wyrenderowałem 16 kluczy prr-* z locales/pl/ui-misc3.ftl przez @fluent/bundle (useIsolating: false) i porównałem z oryginalnymi literałami z bazy: 0 rozbieżności. Wszystkie 41 linii PL przejrzane ręcznie względem bazy: zgodne.
- K2 npm run test:i18n: 7/7 pass. node --test src/i18n/*.test.mjs: 17/17 pass.
- K3 npm run typecheck: exit 0. npm run check: exit 0. npm run harness:i18n: WYNIK PASS (wall 3578 ms, CPU 3166 ms; klucze użyte w src brak w en: 0, brak w pl: 0).
- K3 node tools/i18n/check-new-code-en.mjs --mode error --base 042e469dbd: 0 hit(s), 0 warning(s), 47 dodanych linii w 2 plikach, exit 0. node --test tools/i18n/check-new-code-en.test.mjs: 122/122 pass.
- Dodatkowo npm run harness:i18n:mutate: wykonany, wszystkie wyniki zapisane w tail (M30-M32) z oznaczeniem CZERWONY (oczekiwane), exit 0.
- Dodatkowo npm run harness:mutate (tools/dom-harness/mutate.mjs): NIE DZIAŁA, patrz defekt 1. Bramka mutacji nie została uruchomiona.
- Cargo: nie uruchamiałem (dispatch nie wymaga bramki cargo dla tego tematu). Brak artefaktów target do usunięcia.
BLOKADY: defekt 1 i defekt 2 poniżej (oba w zakresie tematu, oba wymagają poprawki przed PASS).
RUNDY: 1/10
NASTĘPNY KROK: Operator r2 naprawia defekty 1-2 w tym samym ID i gałęzi (bez zmian w gra/), następnie Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

Findings (defenseNeeded=true):
1. src-tauri/frontend-v2/tools/dom-harness/mutate.mjs:28 — SyntaxError przy ładowaniu pliku (node --check: "Unexpected identifier 'prr'"). Zmieniony wpis M6 jest w pojedynczych apostrofach, a nowy tekst zawiera niezescapowane apostrofy wokół 'prr-build-stamp'. Przed zmianą plik się parsował (node --check na 042e469dbd: ok). Skutek: npm run harness:mutate pada przy imporcie, cała bramka mutacji nie działa. Poprawka: zapisać wpis M6 z innymi ogranicznikami (np. backticki/template z \' lub podwójne cudzysłowy) albo zescapować apostrofy, tak aby find-string nadal trafiał w `${t('prr-build-stamp', { stamp: perfDiagnostics().buildStamp })}` w perfReport.ts; następnie uruchomić npm run harness:mutate i potwierdzić, że M6 jest czerwony.
2. src-tauri/frontend-v2/src/ui/perfReport.ts:310-320 (ensurePerfReportChip, linie 318-319: chip.textContent = t('prr-title-short'); chip.title = t('prr-chip-title')) — etykieta i tytuł chipa są ustawiane tylko przy tworzeniu elementu (if (!chip)). src-tauri/frontend-v2/src/main.ts:216-222 (refreshTranslatedViews, podpięty do onLanguageChange w linii 224) nie odświeża chipa. Skutek: po przełączeniu języka na EN chip nadal pokazuje „Czasy ostatniej mapy” do przeładowania strony. Przed zmianą napis był zawsze PL, więc to nowa niespójność wprowadzona przez ten temat. Poprawka: w ensurePerfReportChip aktualizować textContent i title także przy istniejącym chipie, a wywołanie dodać do ścieżki odświeżania języka (np. nasłuch onLanguageChange w perfReport.ts albo wpis w refreshTranslatedViews), tak aby przełączenie języka zmieniało chip bez przeładowania.
3. (nit, nie blokuje) src-tauri/frontend-v2/src/ui/perfReport.ts:194-204 (persistPerfReport) — zapisany tekst raportu w localStorage jest zamrożony w języku z chwili generowania, więc po zmianie języka modal „Czasy ostatniej mapy” pokazuje raport w starym języku. Do rozważenia w osobnym tematu; nie wymaga zmiany w tym PR, jeśli zostanie odnotowane.
