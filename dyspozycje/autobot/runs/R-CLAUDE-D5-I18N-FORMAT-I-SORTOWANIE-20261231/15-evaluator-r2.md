STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: ocena commitu e3951a15d1f9dd22a4e3bce4f92a4bedbc7a621d (gałąź claude-wip/d5-i18n-format, baza 5ee88d8276375edcd247918c80e75b96c36d6f67). Diff względem bazy: 10 plików kodu, wszystkie w allowliście (src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/**) plus katalog runu. package.json i tools/bramki-przed-push.map.json nietknięte. gra/ nietknięte. Evaluator niczego nie zmieniał i nie commitował.
TESTY:
  - Świeży worktree na e3951a15d1 (usunięty po ocenie). npm ci w src-tauri/frontend-v2: exit 0.
  - npm run check: exit 0 (wszystkie verify-* zielone; verify-port-completeness bez_wpisu=0; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0).
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 214 testów, 209 pass, 0 fail, 5 skipped (zgodne z raportem operatora).
  - node --test tools/i18n/locale-format.test.mjs: 7/7 pass.
  - Mutacja K3 (diploListHud.ts:67 przywrócone localeCompare(b.name, 'pl')): test czerwony (pass 6, fail 1); po przywróceniu z kopii 7/7 zielone.
  - git diff --check bazy..HEAD: czysto.
  - check-new-code-en.mjs --mode error --base 5ee88d8: 0 trafień, exit 0 (uruchomione z korzenia repo; liczba linii/plików wyszła inna niż w raporcie operatora, 143 linii w 2 plikach, ale 0 trafień).
  - Przeszukanie src/ (bez testów) pod kątem stałych locale: pozostają wyłącznie scienceHubSnapshotLogic.ts:138 (localeCompare 'pl') i perfReport.ts:83 (toLocaleString('pl-PL')). cameraFocusPanels.ts:159 używa już getLanguage() i nie jest wadą.
  - Nie uruchamiano natywnej aplikacji Tauri ani przeglądarki (zgodnie z dispatchem); Cargo nie uruchamiano, CARGO_TARGET_DIR nie powstał.
BLOKADY:
  1. K1 niedomknięte w dwóch miejscach, oba opisane przez operatora jako świadomie niezrobione: scienceHubSnapshotLogic.ts:138 i perfReport.ts:83. Powód operatora: dodanie znacznika // i18n-overlay włącza skan widocznego tekstu polskiego, który czerwieni te pliki (nazwy epok w danych pinu; polskie etykiety raportu, poz. 132). Dispatch dopuszcza pozostawienie miejsca, którego nie da się odwrócić bez zmiany oczekiwań, pod warunkiem opisu. Opis jest w raporcie operatora (BLOKADY 1 i 2), ale wymaga decyzji właściciela (allow.json albo osobny temat).
  2. K2 w przeglądarce nieprzetestowane: test sprawdza tylko, że currentLocale() czyta język przy każdym wywołaniu. Że widoki (endScreen, saveLoadDialog, diploListHud, newGameFlow, cityPanel) odświeżają wynik po zmianie języka, wynika z analizy kodu, nie z pomiaru.
  3. Numeracja w 00-dispatch.md (RUNDA: 1/5) nie odpowiada dopiskowi (runda 2/10). Plik tematu, nie zmieniany.
  4. Plik 10-operator-r1.md jest nieśledzony (zgodnie z raportem operatora) i nie wszedł do commita.
RUNDY: 2/10 (wg dopisku właściciela). Ostatni werdykt Operatora r1: DECISION_REQUIRED, rozstrzygnięty wariantem A w dopisku.
NASTĘPNY KROK: Final Control sprawdza commit e3951a15d1 i decyzję właściciela w sprawie BLOKAD 1 (scienceHubSnapshotLogic.ts:138, perfReport.ts:83). Po decyzji ewentualna runda 3. Brak zmian kodu wymaganych przez tę ocenę.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (dla Obrony / Final Control):
1. src-tauri/frontend-v2/src/ui/scienceHubSnapshotLogic.ts:138: nadal `a.name.localeCompare(b.name, 'pl')`. Oczekiwane: albo decyzja właściciela (dopisek allow.json z uzasadnieniem) i zmiana na currentLocale() z importem oznaczonym // i18n-overlay, albo jawne odnotowanie jako otwarta pozycja K1 w runie. Wada w zakresie K1, nie błąd działania w PL.
2. src-tauri/frontend-v2/src/ui/perfReport.ts:83: nadal `new Date().toLocaleString('pl-PL')`. Dispatch wymagał zmiany tylko formatu daty. Oczekiwane: jak w pkt 1 (decyzja właściciela albo przeniesienie razem z poz. 132). Otwarte.
3. src-tauri/frontend-v2/tools/i18n/locale-format.test.mjs (K1_SITES): lista nie obejmuje scienceHubSnapshotLogic.ts ani perfReport.ts, więc test nie wykryje ich regresji. Zostanie to domknięte po decyzji z pkt 1-2.
4. K2 (odświeżenie widoku po zmianie języka): brak pomiaru w przeglądarce. Oczekiwane: sprawdzenie w sesji z dozwolonym uruchomieniem UI albo jawna adnotacja w raporcie końcowym (już jest w BLOKADZIE 4 operatora).
5. dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231/00-dispatch.md: licznik RUNDA 1/5 do uzgodnienia z dopiskiem (2/10). Nie blokuje.
