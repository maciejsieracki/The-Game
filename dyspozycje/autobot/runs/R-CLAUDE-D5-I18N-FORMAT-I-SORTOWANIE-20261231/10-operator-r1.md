STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: commit 9161b6d782 w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-format (gałąź claude-wip/d5-i18n-format, baza dispatchu 5ee88d8276, poprzedni HEAD 10e4f52158). Nie pushowano, nie mergowano, gra/ nietknięta.
  Allowlista: src-tauri/frontend-v2/src/i18n/index.ts (currentLocale), src-tauri/frontend-v2/src/i18n/locale.ts (nowy: localeForLanguage pl->pl-PL, inne->en-GB), src-tauri/frontend-v2/src/ui/endScreen1E.ts (formatEndLoss), src-tauri/frontend-v2/tools/i18n/locale-format.test.mjs (nowy test K3). Katalog runu: ten plik.
  Świadomie NIE zmienione (pliki bajtowo spięte z pinem edb8fb56): patrz sekcja BLOKADY.
  Dyscyplina: git add konkretnych plików, bez git add -A. Commit: Co-Authored-By i Claude-Session jak w dispatchu.

K1 — spis stałych 'pl'/'pl-PL' (wszystkie wystąpienia toLocale*/localeCompare/Intl w src/):
  - ui/endScreen1E.ts:107 toLocaleString('pl-PL') -> ZROBIONE (currentLocale())
  - ui/saveLoadDialog.ts:136 toLocaleString('pl-PL', dateStyle) -> NIEZROBIONE (plik w pinie repin-ui3)
  - ui/diploListHud.ts:66 localeCompare(…, 'pl') -> NIEZROBIONE (pin repin-ui2/r4)
  - ui/scienceHubSnapshotLogic.ts:138 localeCompare(…, 'pl') -> NIEZROBIONE (pin edb8fb56, pin-manifest; funkcja czysta, testowana przez harness run-c4)
  - ui/cityPanel/k06a-fundament.ts:309 localeCompare(…, 'pl') -> NIEZROBIONE (kblocks repin-ui2g)
  - ui/cityPanel/k07b-p2.ts:461 localeCompare(…, 'pl') -> NIEZROBIONE (kblocks repin-ui2g)
  - ui/newGameFlow.ts:1379 i 1522 toLocaleLowerCase('pl-PL') -> NIEZROBIONE (pin repin-ui2f/ui3)
  - ui/perfReport.ts:83 toLocaleString('pl-PL') (znacznik czasu raportu) -> NIEZROBIONE (pin repin-r4)
  - controller/cameraFocusPanels.ts:159 localeCompare(…, getLanguage()) -> już dynamiczne, bez zmiany
  - ui/cityPanel/k04-stock.ts:82 getLanguage()==='pl' -> sprawdzenie języka, nie locale, bez zmiany
  - tools/** (Intl.PluralRules('pl'), sortowanie w harnessach) -> narzędzia i reguły odmiany, poza zakresem UI

K2 — pomocnik: ZROBIONE dla pomocnika (localeForLanguage + currentLocale() czytające bieżący język przy każdym wywołaniu). Wdrożone tylko w 1 z 9 miejsc. Odświeżanie widoku po zmianie języka nie zostało sprawdzone w przeglądarce (zakaz natywnej aplikacji Tauri w tym temacie); endScreen1E.formatEndLoss jest wołane przy renderze.

K3 — test: ZROBIONE. tools/i18n/locale-format.test.mjs (4 testy): mapowanie PL/EN/nieznany, sortowanie (PL: Ł po L; EN: jak L), data z godziną (PL 31.12.2026 vs EN 31/12/2026, zgodność z Intl), separator liczb. Mutacja: localeForLanguage zwracające zawsze pl-PL -> 4 testy czerwone (wynik: not ok 1-4); plik przywrócony z kopii, 4/4 zielone.

K4 — bramki:
  - npm run check: PRZED exit 0 (real 15.8 s, user 19.1 s). PO (commit 9161b6d782) exit 0. Próba z zmianami w 7 plikach pinowanych: verify-pin-copies czerwony (scienceHubSnapshotLogic.ts), verify-repin-ui2-copies niezgodnych=2 (k06a/k07b KBLOK), verify-repin-ui3-copies niezgodnych=6, verify-repin-r4-exclusions niezgodnych=4.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: PRZED 207 testów, 202 pass, 0 fail, 5 skipped (real 56.3 s, user 1m48 s). PO commit: 211 testów, 206 pass, 0 fail, 5 skipped (4 nowe). Próba z pinowanymi zmianami: 6 fail (test 48 overlay "every converted source reverses", 133, 147, 148, 152, 187 — ledger/pin). Czas PO bez pinowanych zmian nie był mierzony osobno.
  - check-new-code-en --base 5ee88d8276: PO 0 trafień (2 wcześniejsze trafienia komentarzy PL usunięte; literały PL w teście oznaczone i18n-allow z powodem: dane sortowania).
  - git diff --check 5ee88d8276..HEAD: czysto.
  - npm run typecheck: exit 0.
  - Cargo: nie uruchamiano, nie tworzono CARGO_TARGET_DIR (.target nieobecny).
  - npm ci wykonano w worktree frontend-v2 (node_modules, ignorowane przez git).

BLOKADY:
  1. Konflikt z pinem (główna blokada). Siedem pozostałych miejsc (saveLoadDialog, diploListHud, scienceHubSnapshotLogic, k06a, k07b, newGameFlow, perfReport) leży w plikach bajtowo spiętych z pinem edb8fb56 przez tools/pin-manifest.json, tools/repin-*-manifest.json, tools/repin-r4-exclusions.json oraz bramki overlay (tools/i18n-overlay.mjs; reguły odwracania t() nie obejmują wywołań locale). Zmiana tych linii zmienia sha256 i czerwieni cztery bramki pinów oraz 6 testów. Zgodnie z dispatchem nie poprawiam oczekiwań harnessów, więc tych miejsc nie zmieniono.
  2. scienceHubSnapshotLogic.ts: dodano opcjonalny parametr locale (domyślnie PL_LOCALE) — w commicie NIE jest to zmienione (wycofane wraz z pinowanymi zmianami); import z '../i18n' zablokowałby też harness Node run-c4.

DECYZJA WŁAŚCICIELA (wymagana) — opcje:
  A. Rozszerzyć tools/i18n-overlay.mjs o odwracanie wywołań currentLocale() / localeCompare(…, currentLocale()) do literałów z web pinu (zmiana bramki, nie oczekiwań; wymaga zgody na zmianę narzędzia gate).
  B. Zaakceptować nową linię bazową pinu dla 7 plików (zmiana oczekiwań bramek pinów) — wymaga decyzji właściciela, dispatch tego zakazuje.
  C. Zawęzić temat do miejsc poza pinem (dziś tylko endScreen1E) i resztę przenieść do osobnego tematu z decyzją A lub B.
  Rekomendacja orkiestratora: A albo C; B tylko po wyraźnej zgodzie.

RUNDY: 1/10 (dispatch podawał 1/10; plik 00-dispatch.md ma RUNDA 1/5 — rozbieżność do rozstrzygnięcia przez orkiestratora)
NASTĘPNY KROK: decyzja właściciela A/B/C; po niej runda 2 (ten sam TEMAT, ta sama gałąź claude-wip/d5-i18n-format) albo zamknięcie tematu na commicie 9161b6d782.
DEPLOY/PUSH: NIE WYKONANO
