STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-format, gałąź claude-wip/d5-i18n-format (SHA: patrz pole commit w wyniku StructuredOutput; baza poprzedniego HEAD feadf11f16). Nie pushowano, nie mergowano, bez PR, gra/ nietknięta (web tylko przez git show / git archive do katalogu poza repo). Allowlista (src-tauri/frontend-v2):
  - src/ui/scienceHubSnapshotLogic.ts: import `currentLocale` z '../i18n/locale' z NOWYM znacznikiem `// i18n-locale` (czysty moduł, bez Vite); `localeCompare(b.name, 'pl')` -> `localeCompare(b.name, currentLocale())` (linia 139).
  - src/ui/perfReport.ts: import jak wyżej (linia 11); `toLocaleString('pl-PL')` -> `toLocaleString(currentLocale())` (linia 84, tylko data; napisy to poz. 132, nietknięte).
  - tools/i18n-overlay.mjs: stała LOCALE_MARK = '// i18n-locale' (NIE zawiera '// i18n-overlay'); LOCALE_IMPORT akceptuje oba znaczniki; isMarked() w pinnedBytes i reverseI18n. Odwracane są wyłącznie wywołania currentLocale() (bez t()).
  - tools/i18n/locale-format.test.mjs: K1_SITES rozszerzone o oba pliki; nowy test: znacznik locale nie zawiera znacznika nakładki, pliki nie niosą '// i18n-overlay' (więc skan widocznego tekstu ich nie obejmuje), odwrócenie daje literał pinu, inna zmiana w pliku zostaje w odwróconym tekście.
  Katalog runu: 18-operator-r3.md (ten raport). Plik 10-operator-r1.md pozostaje nieśledzony (nie dodawano go do commita).

PRZED (baza feadf11f16, przed zmianami tej rundy):
  - npm run check: exit 0 (real 15.7 s, user 18.7 s).
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 214 testów, 209 pass, 0 fail, 5 skipped (real 50.0 s, user 1m41.7 s).

PO:
  - npm run typecheck: exit 0.
  - npm run check: exit 0 (pin-copies pin=edb8fb56 plików=423 niezgodnych=0; repin-ui2 niezgodnych=0; repin-ui3 niezgodnych=0; repin-r4-exclusions plików=33 niezgodnych=0; port-completeness bez_wpisu=0).
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 215 testów, 210 pass, 0 fail, 5 skipped (real 45.8 s, user 1m41.0 s). Nowy test locale-format: 8/8 pass.
  - node tools/i18n/check-new-code-en.mjs --mode error --base 5ee88d8276375edcd247918c80e75b96c36d6f67: 0 trafień, 189 linii w zakresie, 10 plików, exit 0. check-new-code-en.test.mjs: 122 pass, 0 fail.
  - git diff --check: czysto (exit 0).
  - Harness run-c4 (dom-harness, pin edb8fb56 wyekstrahowany przez git archive do katalogu poza repo): 22 różnice, PRZED (baza) i PO zmianie identyczna lista (buildingAdapter / renderer, wielka_odlewnia). Różnice są sprzed tej rundy, nie wynikają z zmiany.
  - Mutacje (przywracane z kopii, pliki po przywróceniu identyczne bitowo):
    M1: perfReport 'pl-PL' z powrotem -> test K1 czerwony (not ok 6).
    M2: scienceHub 'pl' z powrotem -> test K1 czerwony (not ok 6).
    M3: linia `const zmiana = 1;` w scienceHubSnapshotLogic.ts -> verify-pin-copies niezgodnych=1 (czerwień).
    M4: linia w perfReport.ts -> verify-repin-r4-exclusions niezgodnych=2 (czerwień).
  - Cargo: nie uruchamiano, CARGO_TARGET_DIR nie utworzono (nic do usunięcia). npm ci nie było potrzebne (node_modules w worktree istniały).
  - Natywnej aplikacji Tauri nie uruchamiano.

K1 (po r3): wszystkie miejsca z listy K1 zrobione: endScreen1E.ts, saveLoadDialog.ts, diploListHud.ts, scienceHubSnapshotLogic.ts, cityPanel/k06a-fundament.ts, cityPanel/k07b-p2.ts, newGameFlow.ts (2 miejsca), perfReport.ts (data). Otwarte zostają tylko napisy perfReport (poz. 132, osobny temat).
K2: pomocnik currentLocale() czyta język przy każdym wywołaniu (test K2 PL -> EN -> PL). Odświeżenie widoków w przeglądarce NIESPRAWDZONE (zakaz natywnej aplikacji; bez uruchomienia UI).
K3: zrobione (testy formatu, sortowania, daty, K1, strażnik nakładki i nowego znacznika; mutacje powyżej).
K4: npm run check exit 0; node tests 0 fail; EN gate 0 trafień; git diff --check czysto; run-c4 z 22 różnicami sprzed zmiany (patrz wyżej).

BLOKADY:
  1. K2 w przeglądarce nie zmierzone (zakaz uruchamiania natywnej aplikacji w tym temacie); pokryte testem pomocnika i analizą kodu.
  2. perfReport.ts napisy polskie (poz. 132) pozostają w osobnym temacie, zgodnie z dispatchem.
  3. run-c4: 22 różnice w buildingAdapter/renderer dla wielka_odlewnia są sprzed tej rundy; nie naprawiano (poza allowlistą i poza zakresem K1-K4).
  Brak decyzji właściciela wymaganej w tej rundzie (pkt 1-2 BLOKAD z r2 rozstrzygnięte wariantem znacznika `// i18n-locale` z dopisku po r2, bez wyjątków w allow.json).

RUNDY: 3/10 (limit 10 wg dopisku właściciela). Zużyte: 3; ostatni werdykt r2: DECISION_REQUIRED (zrealizowany w r3 bez decyzji właściciela, wariant znacznika z dopisku po r2).
NASTĘPNY KROK: Evaluator (fb607ac1f7 -> bieżący commit) sprawdza K1-K4 i zmiany w tools/i18n-overlay.mjs; potem Final Control. Integracja i READY_FOR_DEPLOY nie wykonywane przez tę rolę.
DEPLOY/PUSH: NIE WYKONANO
