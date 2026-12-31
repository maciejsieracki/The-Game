STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132 — src-tauri/frontend-v2/src/ui/perfReport.ts bez polskich napisów na stałe (klucze Fluent PL/EN), tekst PL bez zmian znak w znak, EN dodany, testy i18n i przełączanie języka zielone, typecheck/check/node --test/harness:i18n/check-new-code-en zielone.
ZMIANY/COMMIT: stan końcowy 9961f6163bf6547e5ec1a078ab7bfbda29dd07c4 (gałąź claude-wip/d5-raport-czasow). Zakres diff vs baza 042e469dbd (merge-base zgodny): 7 plików, wszystkie w allowliście — src-tauri/frontend-v2/src/ui/perfReport.ts, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs, src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json, locales/pl/ui-misc3.ftl, locales/en/ui-misc3.ftl, dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231/00-dispatch.md (katalog runu). gra/: 0 plików zmienionych. git diff --check: czysto (exit 0). Nie zmieniano kodu w ramach FC.
TESTY: (pomiar na świeżym detached worktree 9961f6163b; npm ci w src-tauri/frontend-v2 wykonane w worktree, worktree usunięty na końcu)

Tabela kryteriów końca (K1-K3 z dispatchu; brak dopisków rund z kryteriami poza dispatchem):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: brak polskich napisów na stałe w perfReport.ts | `LC_ALL=C.UTF-8 grep -nP '[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]' src/ui/perfReport.ts` poza komentarzami (`//`, `*`): 1 trafienie, linia 61 `.replace(/ł/g, 'l')` — to klucz normalizacji slugu, nie napis. Literały tekstowe (linie 75, 104-111, 165, 179 itd.) przechodzą przez t() lub są czysto techniczne (`civ-perf-`, `${label}: ${ms} ms`, MIME). | spełnione |
| K1b: tekst PL bez zmian znak w znak | Próbka 5 literałów z bazy (`Rzeki (gen): WYŁĄCZONE`, `BŁĄD buildScene`, `Pobierz ponownie`, `Przekazanie z workera`, `Niemierzone (wall`) występuje w locales/pl/ui-misc3.ftl (grep -cF = 1 każdy). Test `PL: header, pl-PL date and build stamp` i `file name` PASS. Pełny bajtowy diff wyrenderowanego raportu nie jest zautomatyzowany w repo. | spełnione (próbka + test; bez pełnego diffu bajtowego) |
| K2a: EN dodany | `node tools/i18n` gate: harness:i18n `brak w en: 0`, `brak w pl: 0`; locales/en/ui-misc3.ftl ma 45 kluczy prr-* (komplet lustrzany do PL) | spełnione |
| K2b: testy i18n zielone | `npm run test:i18n` → exit 0; `node --test src/i18n/*.test.mjs` → tests 21, pass 21, fail 0 (w tym 4 testy perf-report-pl-en: PL, EN, nazwa pliku, klucze fallback) | spełnione |
| K2c: przełączanie języka | src/main.ts: `refreshPerfReportChip()` dodany do `refreshTranslatedViews` (onLanguageChange); modal i raport budowane przez t() w chwili wywołania. Brak automatycznego testu przełączania w DOM — weryfikacja statyczna. | spełnione (statycznie; bez testu DOM) |
| K3a: typecheck | `npm run typecheck` → exit 0 | spełnione |
| K3b: check | `npm run check` → exit 0 (verify-port-completeness: bez_wpisu=0) | spełnione |
| K3c: node --test | `node --test src/i18n/*.test.mjs` → 21/21 pass | spełnione |
| K3d: harness:i18n | `npm run harness:i18n` → `WYNIK: PASS`, exit 0; klucze użyte 4599, brak w en 0, brak w pl 0 | spełnione |
| K3e: check-new-code-en 0 blokad | `node tools/i18n/check-new-code-en.mjs --base 042e469dbd` → `new-code-en: 0 hit(s); 0 warning(s); 154 in-scope added line(s) in 3 file(s)`, exit 0 | spełnione |
| K3f: bez npm run build/dev w gra/ | Nie uruchamiano build/dev; gra/ nietknięte (0 plików w diffie) | spełnione |

Kryteria niemierzalne: brak. Nie uruchamiano: `harness:mutate` (wymaga --pin-dir, spoza K3); cargo/natywny Tauri (nie wymagane przez kryteria i zakazane dispatchem).

Pomiar czasu CPU: nie dotyczy (bramki nie są pomiarem wydajności).

Weryfikacja zarzutów (punkt po punkcie, na 9961f6163b):

1. perfReport.ts:296 — fallback nazwy pliku. Teza NIEAKTUALNA. W 9961f61 linia 296: `?? \`${t('prr-file-prefix')}${formatTimestamp()}.txt\``; klucz PL `civ-perf-raport-`, EN `civ-perf-report-` (locales/*/ui-misc3.ftl:173). Wpis allow.json o wzorcu raport/civ-perf nie istnieje (`grep -n -i 'raport\|civ-perf' tools/i18n-visible-text.allow.json` — brak trafień; plik nie zmieniony względem bazy). Werdykt: NAPRAW — poprawka już wykonana w 9961f61, zweryfikowana.

2. dom-harness/mutate.mjs:28 (nit, cudzysłowy M6). Teza NIEAKTUALNA. Plik tools/dom-harness/mutate.mjs nie występuje w diffie vs 042e469dbd; M6 ma cudzysłów wsteczny (backtick), identycznie jak w bazie. Wzorzec M6 po odwróceniu nakładki i18n (pinnedBytes) występuje dokładnie 1× w pliku — mutacja poprawna. Werdykt: ODDAL (nic do cofnięcia, plik bajtowo zgodny z 042e469dbd).

3. perfReport.ts:84 (nit, K2) — locale daty. Teza NIEAKTUALNA. Linia 84 w 9961f61: `new Date().toLocaleString(t('prr-date-locale'))`; klucz `prr-date-locale`: PL `pl-PL`, EN `en-US` (ui-misc3.ftl:174). PL pozostaje pl-PL. Werdykt: NAPRAW — poprawka już wykonana w 9961f61.

4. (nit, pokrycie) brak testu PL/EN raportu. Teza NIEAKTUALNA. Istnieje src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs (4 testy: PL header/pl-PL/build stamp, EN header/en-US/English build stamp, nazwa pliku PL/EN różni się tylko tekstem Fluent, klucze fallback civ-perf-raport- / civ-perf-report-), wszystkie PASS. Werdykt: ODDAL (pokrycie dodane w 9961f61).

5. (uwaga procesowa) wpisy pl:prr-* / en:prr-* w tools/i18n-nazwy-z-kodu.exceptions.json. Decyzja merytoryczna: UZASADNIONA — K1 wymaga, by PL pozostał znak w znak, a nazwy wewnętrzne (buildScene, riverGenPhase, scalMerge, collapsed, skipMerged, skipLight, finishLoading) muszą pozostać w tekście raportu zgodnie z webem. Werdykt: ODDAL (zaakceptowana, udokumentowana decyzja). Uwaga nit: uzasadnienie dla pl:prr-ov-a i pl:prr-ov-b mówi o „instances”/„collapsed” jako nazwach wewnętrznych, a w PL tekst to „instancje” (słowo polskie, zachowane przez K1). Nie blokuje integracji; warto poprawić opis w pliku przy okazji.

Ustalenia poza zarzutami: brak. Nie stwierdzono regresji w zakresie ani w gra/.

BLOKADY: brak (poza pominięciem harness:mutate, który nie jest kryterium K1-K3 i wymaga --pin-dir).
RUNDY: 2/10 (FC r2). Brak limitu.
NASTĘPNY KROK: integracja orkiestratora po Final Control (bez zmian kodu wymaganych przed integracją). Opcjonalnie: poprawić opis uzasadnienia pl:prr-ov-a/pl:prr-ov-b w i18n-nazwy-z-kodu.exceptions.json.
DEPLOY/PUSH: NIE WYKONANO
