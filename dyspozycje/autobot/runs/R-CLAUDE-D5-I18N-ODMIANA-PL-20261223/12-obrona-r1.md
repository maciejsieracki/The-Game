STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: gałąź claude-wip/d5-odmiana-pl (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-pl), baza 9b4253afd (ocena Evaluatora r1). Commit Obrony r1 = HEAD tej gałęzi (pełny SHA w polu commit odpowiedzi). Pliki w commicie (po nazwie, bez git add -A):
  - src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs: poprawka zarzutu 1. Dodano import FluentBundle/FluentResource z @fluent/bundle (wersja 0.19.0, zależność bezpośrednia), stałą BASE_FTL (dosłowna kopia trzech kluczy fpl-units/cities/queues z locales/pl/ui-values.ftl w 1d80974c8), baseBundle z useIsolating: false (jak i18n/core.ts), baseCount, EXPECTED_CHANGED = 267 oraz nowy test „K2: against the base (1d80974c8) the changed integers are exactly the ones the base got wrong” (linie 42–69 i 96–114). Razem +54 linie, bez zmian w pozostałym kodzie.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/12-obrona-r1.md (ten raport).
  - NIE zmieniano: locales/**, tools/i18n-parity.exceptions.json, i18nValues.test.mjs, formatPlI18n.ts, gra/, Rust, pliki pozycji 12 i 28, 10-operator-r1.md i 11-evaluator-r1.md (raporty Operatora i Evaluatora pozostają jak były; plik 11-evaluator-r1.md jest nieśledzony i nie został dodany do commita).
  - git diff --check (cały zakres zmian): rc 0.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
  1. PRZYJMUJĘ — zarzut trafny: w repo nie było testu porównującego z BAZĄ dla 0…1000. i18nValues.test.mjs:24 (samples) i formatPlOdmiana.test.mjs (oracle CLDR) nie pokrywały K2 w tej postaci. Naprawiono wariantem (a): dodano test „K2: against the base (1d80974c8) …” w src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (linie 96–114). Test dla każdej z pięciu etykiet (formatJednostkiCount, formatMiastaCount, formatKolejkiCount, formatArmiaLabel, formatZaznaczArmieLabel) liczy: changed = {n ∈ 0…1000 : port(n) ≠ base(n)}, baseWrong = {n : base(n) ≠ CLDR(n)}; asercja deepEqual(changed, baseWrong) i changed.length === 267. Base(n) to wynik Fluenta na dosłownej kopii bazowego .ftl (BASE_FTL, linie 42–65), a port(n) to wynik prawdziwego formatera z formatPlI18n.ts (bundler + t()). Dodatkowo test sprawdza kotwice bazy: base(1) = „1 jednostka”, base(4) = „4 jednostki”, base(22) = „22 jednostek”, base(122) = „122 jednostek”. Dowód, że KOPIA BAZY = BAZA: awk po pliku testu (blok BASE_FTL) i po 1d80974c8:locales/pl/ui-values.ftl (od fpl-units do fpl-army) daje identyczny wynik (diff pusty). Dowód, że test jest czerwony, gdy zmiana się cofnie: mutacja M3 = podmiana locales/pl/ui-values.ftl na wersję z 1d80974c8 (kopia pliku przed mutacją, przywrócenie cmp identyczne z kopią, git diff na pliku pusty). Wynik: node --test src/ui/formatPlOdmiana.test.mjs → not ok 4 („K2: against the base …”), not ok 3 (K1/K2 CLDR), not ok 5 (armia), not ok 2 (K1); pass 2, fail 4. Po przywróceniu: 6/6 zielone. Wynik na poprawionym kodzie: formatPlOdmiana.test.mjs 6/6 pass; pomiar 267 zmienionych na klucz zgodny z pomiarem Evaluatora (zbiór zmienionych = zbiór błędnych w bazie). Korekta raportu Operatora: zdanie w sekcji TESTY Operatora („i18nValues.test.mjs porównuje z web/BAZĄ dla 0…1000”) było błędne co do pliku. Prawdziwy test 0…1000 z bazą to teraz formatPlOdmiana.test.mjs, a i18nValues.test.mjs pozostaje testem próbki (samples) przeciwko webowi z jawnymi odstępstwami K4. Raport Operatora 10-operator-r1.md nie został zmieniony; to wyjaśnienie zawiera ten raport.

TESTY (po poprawce; czas wall/user w s, wall zawyżony przez równoległe tematy na 4 rdzeniach):
  - typecheck: rc 0 (tsc --noEmit).
  - check: rc 0 (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3/r4).
  - test:i18n: rc 0 (node src/i18n/i18n.test.mjs), 0 fail.
  - harness:i18n: rc 0, WYNIK: PASS.
  - harness:newgame: rc 0, run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 (bez zmian względem oceny Evaluatora).
  - node --test wszystkich 39 plików *.test.mjs w src i tools: rc 0, tests 289, pass 289, fail 0 (poprzednio 288; +1 nowy test K2 z bazą).
  - git diff --check: rc 0.
  - Cargo: nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia. node_modules frontendu w worktree (git-ignored) zostaje.
  - Mutacja M3 (opisana w odpowiedzi na zarzut 1): test K2 z bazą czerwony, plik .ftl przywrócony identycznie.

KRYTERIA KOŃCA (stan po Obronie; zmiana tylko w teście, locales bez zmian):
  - K1: PASS (bez zmian względem Evaluatora; test K1 i tabela z dispatchu zielone).
  - K2: PASS. Teraz dowiedzione testem w repo: lista zmienionych liczb 0…1000 = lista liczb błędnych w bazie, 267 na klucz i etykietę armii; zmienionych poprawnych w bazie: 0.
  - K3: PASS (bez zmian).
  - K4: PASS (bez zmian: odstępstwo jawne w i18nValues.test.mjs z powodem i datą).
  - K5: LISTA (bez zmian: 33 pozycje, nic nie zmieniono w locales/pl poza fpl-*). Pozycje wymagające zmian w src/ oraz decyzje właściciela (7, 16, 33 i część 4, 20–21) pozostają kandydatem na osobną pozycję.
  - K6: NIE WYKONANO (CI na gałęzi po pushu przez dział; agenci nie pushują).

REGUŁA PRZECIW SAMOOSZUKIWANIU: zachowana. Wynik K2 pochodzi z realnego formatera (formatPlI18n.ts przez t()) i z Fluenta na bazowym tekście; ani jedno, ani drugie nie czyta .ftl z worktree.

BLOKADY: brak blokad wykonania. K6 wymaga pusha przez dział. Zmiany w src/ potrzebne dla pozycji K5 są poza tą paczką.
  Uwaga do zgodności z dispatchem: w dispatchu jest „Co-Authored-By: Claude <noreply@anthropic.com>”, a systemowa instrukcja atrybucji sesji wymaga „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”. Commit niesie linię zgodną z instrukcją systemową (Haiku 5.5) oraz wymaganą linię Claude-Session; wybór zaznaczony do decyzji orkiestratora.

RUNDY: 1/5 (Obrona, runda 1). Brak wyjścia poza limit.
NASTĘPNY KROK: Final Control (haiku/high) na gałęzi claude-wip/d5-odmiana-pl, commit Obrony r1. Integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
