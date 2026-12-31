STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts — polskie napisy na stałe przenieść na klucze Fluent (PL i EN); K1 brak polskich napisów na stałe w pliku, tekst PL znak w znak; K2 EN dodany, testy i18n i przełączanie języka zielone; K3 typecheck, check, node --test, harness:i18n, check-new-code-en 0 blokad.
ZMIANY/COMMIT: oceniany commit 6f9071943daaefda4fba3473ff69c6d99f482222 (claude-wip/d5-raport-czasow), baza 042e469dbd. Diff 8 plików, 184+/47-: src-tauri/frontend-v2/src/ui/perfReport.ts, src-tauri/frontend-v2/src/main.ts, locales/en/ui-misc3.ftl, locales/pl/ui-misc3.ftl, src-tauri/frontend-v2/tools/dom-harness/mutate.mjs, src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json, src-tauri/frontend-v2/tools/i18n-visible-text.allow.json, dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231/00-dispatch.md. Wszystkie w allowliście (frontend-v2/**, locales poza gra/, katalog runu). Brak zmian w gra/, WERSJE.md, PR/merge. Zakres zgodny z allowlistą.
TESTY (świeży worktree --detach na 6f9071943d, npm ci w src-tauri/frontend-v2, worktree usunięty; bez cargo, bez build/dev, bez Tauri):
- npm run typecheck (tsc --noEmit): EXIT 0
- npm run test:i18n: pass 7, fail 0
- npm run check: EXIT 0 (check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions, verify-port-completeness: bez_wpisu=0)
- npm run harness:i18n: WYNIK PASS; klucze użyte 4597, brak w en 0, brak w pl 0
- node --test tools/i18n*.test.mjs tools/i18n/*.test.mjs tools/verify-port-completeness.test.mjs tools/testdata-gen.test.mjs src/i18n/*.test.mjs: tests 119, pass 114, fail 0 (pozostałe nie-fail)
- node tools/i18n/check-new-code-en.mjs --base 042e469dbd --head HEAD: 0 hit(s), 0 warning(s), 55 linii w 3 plikach, own commits 5, mode=error, EXIT 0; node --test tools/i18n/check-new-code-en.test.mjs: pass
- Weryfikacja K1 bajt w bajt: pinnedBytes(src/ui/perfReport.ts z 6f9071943d) przez tools/i18n-overlay.mjs daje bajty identyczne z plikiem 042e469dbd:src-tauri/frontend-v2/src/ui/perfReport.ts (11908 B = 11908 B). Mechanizm pin-gate potwierdza, że każdy t() cofa się do dokładnie starego PL tekstu.
- Pozostałe polskie znaki w perfReport.ts: tylko komentarze i jeden fallback nazwy pliku (patrz ustalenie 1). Brak polskich napisów UI na stałe poza nim.
- Ścieżka mutacji M6 (harness:mutate): wzorzec po pinnedBytes występuje dokładnie raz (plik bajtowo = baza), więc M6 nadal jest stosowalna; nie uruchamiałem pełnego dom-harness (koszt, poza zakresem bramek K3).
BLOKADY: brak blokad technicznych. Nie uruchamiano natywnej aplikacji Tauri ani cargo (zgodnie z dispatchem).
RUNDY: 2/10
NASTĘPNY KROK: defense r2 — poprawić ustalenia 1 (K1) i opcjonalnie 2-3 (nity), potem ponowny przegląd FC.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (defenseNeeded=true):

1. [K1, wada w zakresie tematu] src-tauri/frontend-v2/src/ui/perfReport.ts:296 — fallback nazwy pliku `` `civ-perf-raport-${formatTimestamp()}.txt` `` nadal zawiera polskie słowo „raport” jako napis na stałe. Commit dopisał wpis w src-tauri/frontend-v2/tools/i18n-visible-text.allow.json (linia 306-308: "src/ui/perfReport.ts": ["civ-perf-raport-{}.txt"]), co uciszyło skaner zamiast usunąć literał. K1 wymaga „brak polskich napisów na stałe w tym pliku”. Oczekiwana poprawka: klucz Fluent (np. prr-file-prefix; PL `civ-perf-raport-`, EN `civ-perf-report-`) i użycie t('prr-file-prefix') w linii 296, a wpis allow.json dla tego wzorca usunąć. Alternatywnie, jeśli właściciel uzna nazwę pliku za nie-napis: jawna decyzja udokumentowana w raporcie, ale wtedy allowlista wymaga uzasadnienia w komentarzu. Dopuszczalne jest też zostawienie jako PASS-WITH-NOTES z tą adnotacją.

2. [nit] src-tauri/frontend-v2/tools/dom-harness/mutate.mjs:28 — zmiana cudzysłowów wzorca M6 z pojedynczych na podwójne jest semantycznie identyczna (ten sam ciąg znaków) i nie jest potrzebna do K1/K2/K3. Oczekiwana poprawka: cofnąć tę jedną linię do stanu z 042e469dbd, żeby diff nie zawierał zbędnego szumu.

3. [nit, zachowanie EN] src-tauri/frontend-v2/src/ui/perfReport.ts:84 — `new Date().toLocaleString('pl-PL')` jest na stałe w locale PL także przy języku EN, więc raport EN ma polski format daty. Nie łamie K1 (PL musi zostać znak w znak), ale K2 („EN dodany”) byłby pełniejszy, gdyby locale daty zależał od getLanguage() (dla EN np. 'en-GB'; dla PL zostaje 'pl-PL', więc bajty PL się nie zmieniają). Do rozważenia, nie blokuje.

4. [nit, pokrycie testami] Brak testu jednostkowego sprawdzającego treść raportu w obu językach (buildPerfReportText / buildPerfReportFilename w PL i EN). Pokrycie K2 jest tylko pośrednie (harness:i18n i gate pin-bajtowy). Do rozważenia w kolejnym temacie, nie blokuje.

5. [uwaga procesowa, nie wada] Dopisanie pozycji "pl:prr-*" i "en:prr-*" do src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json (wyjątki dla nazw wewnętrznych: buildScene, riverGenPhase, scalMerge, collapsed, skipMerged, skipLight, finishLoading) jest uzasadnione w polach „reason” i odpowiada nazwom identyfikatorów z kodu. Wyjątki nie zmieniają progu strażnika. Zostawiam do decyzji FC, czy to akceptujemy.
