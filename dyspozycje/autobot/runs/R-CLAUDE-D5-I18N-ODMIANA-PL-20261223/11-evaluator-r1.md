STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: ocenany commit 9b4253afd (gałąź claude-wip/d5-odmiana-pl), baza 1d80974c8. Diff względem bazy: 5 plików kodu/konfiguracji + raporty runs/ (00-dispatch.md, 10-operator-r1.md). Wszystko w allowliście:
  - locales/pl/ui-values.ftl: fpl-units/cities/queues na [one] [few] [many] *[other]; fpl-army i fpl-select-army bez zmian; en nietknięte.
  - src-tauri/frontend-v2/tools/i18n-parity.exceptions.json: usunięte 3 wpisy pl:fpl-*; JSON poprawny; wpisy en:fpl-* zostają.
  - src-tauri/frontend-v2/src/ui/i18nValues.test.mjs: świadome odstępstwo od weba (K4) z powodem i datą.
  - src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (nowy): test prawdziwego formatera, 0…1000.
  - Brak zmian w formatPlI18n.ts, gra/, Rust, locales poza fpl-*, pozycjach 12 i 28.
  - git diff --check (zakres baza..9b4253afd): rc 0.

TESTY (świeży worktree na 9b4253afd, npm ci w src-tauri/frontend-v2; worktree i dane tymczasowe usunięte po ocenie; cargo nie uruchamiano, brak zmian w Rust):
  - typecheck: rc 0.
  - check: rc 0 (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-*: niezgodnych=0).
  - test:i18n: rc 0, 7/7 pass.
  - harness:i18n: rc 0, WYNIK: PASS, wyjątki użyte 43 (stale 43, untranslated 0).
  - harness:newgame: rc 0, oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0.
  - node --test po wszystkich 39 plikach *.test.mjs w src i tools: tests 288, pass 288, fail 0 (zgodnie z raportem Operatora 283 → 288).
  - Mutacja M1 (w fpl-units wariant [few] zmieniony na formę „jednostek”), uruchomiona przeze mnie: formatPlOdmiana.test.mjs daje 3 × not ok (K1, K1/K2 z listą n=2, 3, 4, 22, 23, 24, 32…, armia). Plik .ftl przywrócony, git status czysty.
  - Mój pomiar prawdziwego formatera (bundle tools/dom-harness/build.mjs, n = 0…1000), baza (ftl z 1d80974c8 podmieniony tymczasowo, przywrócony) vs 9b4253afd:
      - fpl-units, fpl-cities, fpl-queues: zmienionych liczb 267 na klucz; błędnych względem CLDR w bazie 267; zbiór zmienionych = zbiór błędnych w bazie; zmienionych, a poprawnych w bazie: 0; błędnych względem CLDR po zmianie: 0.
      - formatArmiaLabel i formatZaznaczArmieLabel: zmiana 267 liczb (konsekwencja osadzenia formy jednostek, zgodna z opisem w raporcie Operatora).
      - Port vs web: przed zmianą 0 rozbieżności dla 0…1000; po zmianie 1335 = 5 × 267 (zamierzone odstępstwo K4).
      - Tabela z dispatchu (potwierdzona): 0 jednostek; 1 jednostka; 2, 4 jednostki; 5, 11, 12, 14, 21, 25, 101, 112 jednostek; 22 jednostki; 102 jednostki; 122 jednostki.
  - Harnessy DOM porównujące z pinem edb8fb56 (wymagają --pin-dir; nie są w bramkach tematu): run-level1a 205 różnic, run-level2 472, run-cycles 2731, run-hud-empire 842. Wyniki per moduł są identyczne jak na bazie 1d80974c8, czyli bez nowych rozbieżności; rc=1 występuje już na bazie. run-cityux nie uruchamiałem.
  - Rust: rust-port/i18n wbudowuje tylko common.ftl i menu.ftl; ui-values.ftl nie jest czytany przez Rust. Web gra/ nie czyta locales/.
  - K6 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).

KRYTERIA KOŃCA:
  - K1 PASS. pl ma one/few/many/other. Liczby z dispatchu sprawdzone w realnym formaterze (Fluent przez t()). Oracle CLDR zgodny z Intl.PluralRules('pl') dla 0…1000 (test „oracle”).
  - K2 PASS-WITH-NOTES. Zmiana bajtowa tylko dla 267 dotąd błędnych liczb (potwierdzone moim pomiarem, ustalenie 1 dotyczy dowodu w repo).
  - K3 PASS. Wpisy pl:fpl-* usunięte, bramki parity zielone, en:fpl-* zostają.
  - K4 PASS. Odstępstwo zapisane w i18nValues.test.mjs z powodem i datą. Zmiana dotyka też fpl-army i fpl-select-army przez osadzenie jednostek; opisane w raporcie Operatora.
  - K5 PASS jako lista. 33 pozycje (> 15) i część wymaga zmian w src/, więc lista zostaje kandydatem. Spot-check 13 odwołań do linii ftl zgodny z plikami. Nie weryfikowałem wszystkich 33 pozycji ani kompletności listy.
  - K6 NIE WYKONANO (zgodnie z dispatchem).
  - Reguła przeciw samooszukiwaniu: spełniona. Wyniki pochodzą z formatPlI18n.ts przez Fluent, a mutacja M1 daje czerwony test.

BLOKADY: brak blokad wykonania. K6 wymaga pusha przez dział.

USTALENIA (defenseNeeded=true):
  1. (nit, dowód K2) Raport Operatora (sekcja TESTY) twierdzi, że i18nValues.test.mjs porównuje z web/BAZĄ dla 0…1000. To nieprawda: test porównuje port z webem tylko dla zbioru `samples` (0…30, 101, 102, 1000, 12345; src-tauri/frontend-v2/src/ui/i18nValues.test.mjs:24), a test 0…1000 (formatPlOdmiana.test.mjs:55) porównuje z oracle CLDR, nie z bazą. Kryterium K2 wymaga testu porównującego z BAZĄ dla 0…1000, którego w repo nie ma. Substancja jest poprawna (potwierdzone moim pomiarem, zob. wyżej). Poprawka, jedna z dwóch: (a) dodać do formatPlOdmiana.test.mjs asercję „zbiór zmienionych liczb = zbiór liczb błędnych względem CLDR, 267 na klucz” (np. zapis listy lub wzoru z komentarzem o bazie), albo (b) poprawić raport: K2 zweryfikowane pomiarem poza repo, a test w repo to oracle CLDR 0…1000.

NASTĘPNY KROK: Obrona (poprawka ustalenia 1 albo korekta raportu), potem Final Control. Bez integracji i bez pusha na tym etapie.
RUNDY: 1/5. Ostatni werdykt Evaluatora: PASS-WITH-NOTES.
DEPLOY/PUSH: NIE WYKONANO

Uwagi poza werdyktem (bez wpływu na status):
  - Port odstępuje od weba (gra/src/ui/formatPl.ts nadal „22 jednostek”) zgodnie z decyzją właściciela z 2026-12-23. Odstępstwo jest zamierzone.
  - W src/ formatowanie używa String(n) w shown, więc ułamki dostaną kropkę („1.5”). Nie dotyczy obecnych wywołań, które przekazują liczby całkowite.
