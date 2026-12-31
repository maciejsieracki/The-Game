# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez harnessy repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy.
OCENIANY COMMIT: 551960f038f4c5f6170c858a788eefa3f91c0934 (gałąź claude-wip/d5-repin-ci, baza b26a56325f)
ZMIANY/COMMIT: zakres diffu względem bazy = allowlista tematu (4 pliki: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness/baseline-compare.mjs` (nowy), `baseline-compare.test.mjs` (nowy), `run-repin-ui3b.mjs`). Brak zmian w `gra/`, `package.json`, `web-pins.tsv`, `bramki-przed-push.map.json`, kodzie aplikacji. Pliki `dyspozycje/` to katalog runu (dozwolony).

## Weryfikacja Evaluatora (świeży worktree na 551960f038, usunięty po biegu)

- Z1 (pomiar): operator zmierzył 4 harnessy 2× przed/po. Ja odtworzyłem uruchomienie wszystkich czterech na pinie `repin-ui3-9b019a7d8` (`git archive` gra/src gra/data, Playwright z `/opt/node-tools`, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, Chromium HeadlessChrome/159):
  - run-repin-ui2c: EXIT 0, różnic=0, webVectorsSha256=e8441162… (zgodny z nagłówkiem harnessu i z raportem operatora); wall 37 s.
  - run-repin-ui3b: EXIT 0, różnic=0, `BAZA-ODSTEPSTW: zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0`, webVectorsSha256=08e0c960… (zgodny); wall 149 s.
  - run-repin-ui3c: EXIT 0, różnic=0, eda1732d… (zgodny); wall 41 s.
  - run-repin-ui3d: EXIT 0, różnic=0, c4b75cfa… (zgodny); wall 74 s.
  Suma wall ≈ 5,2 min, zgodnie z pomiarem operatora. Wynik deterministyczny względem raportu operatora (identyczne hashe).
- Z2 (krok CI): krok `Harnesy repin (ui2c, ui3b, ui3c, ui3d; Chromium)` poprawnie używa `web-pins.sh sha repin-ui3-9b019a7d8` (pin jest w `web-pins.tsv`, job pobiera obiekty w kroku „Fetch web pin objects”), `PLAYWRIGHT_BROWSERS_PATH` i `PLAYWRIGHT_DIR` jak w pozostałych krokach Playwright, `NODE_OPTIONS` z probe’ami. Wszystkie cztery skrypty przyjmują `--web-dir` i `--playwright`. `actionlint .github/workflows/frontend-v2.yml` → rc 0. Próg 12 min kroku przy zmierzonych ~5,2 min: zapas, ale nieweryfikowany na ubuntu-latest (operator to przyznaje).
- Z3 (test jednostkowy): `node --test tools/dom-harness/baseline-compare.test.mjs` → 8/8 PASS. Testy obejmują czerwone przypadki (różnica spoza bazy = nieoczekiwana; wpis bez różnicy w uruchomionym scenariuszu = nieaktualny). Logika w `run-repin-ui3b.mjs` przeniesiona 1:1 (`recKey` te same pola, filtr `ranScenarios` te same).
- Z5: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 683/683 PASS (potwierdzone). `git diff --check b26a563…551960f -- . ':!dyspozycje'` → rc 0. KOD-EN `tools/i18n/check-new-code-en.mjs --base b26a56325f…` → 0 trafień, 122 linie in-scope w 4 plikach. actionlint → rc 0.

## Ustalenia

1. [ważne] Z4 niespełnione, choć dispatch każe je wykonać, gdy mieści się w allowliście. Kryterium Z4 brzmi: „dodaj porównanie, jeśli mieści się w allowliście; inaczej opisz, czego brakuje. Mutacje N1, N4 z poz. 54 mają czerwienić po zmianie.” Operator w `10-operator-r1.md` (sekcja Z4) sam pisze, że allowlista („tools/dom-harness/**”) na to pozwala, a mimo to nie dodał porównania, uzasadniając to „zakresem biegu” i koniecznością przerobienia trzech baz. To nie jest brak możliwości, tylko decyzja o zakresie; kryterium nie jest spełnione ani w wariancie „dodaj”, ani w wariancie „opisz, czego brakuje, bo poza allowlistą”. Oczekiwana poprawka: w `src-tauri/frontend-v2/tools/dom-harness/` (driver scenariuszy ng-* w harnessach repin, który klika tylko `.nav .nb.next`) dodać klik „Utwórz grę” po stronie portu, przeklasyfikować wpisy `RUST_START_STEP` w `expected-repin-ui3b-diffs.json` (i odpowiednik w bazie harness:newgame, jeśli dotyczy), a następnie pokazać, że mutacje N1 i N4 z poz. 54 czerwienią CI (dowód: wynik przed i po mutacji, cofanie przez kopię pliku). Alternatywa dopuszczalna tylko, jeśli operator wykaże twardą granicę allowlisty (obecnie jej nie ma) — wtedy opis braków w raporcie z odniesieniem do pliku i linii, bez tej wady.

2. [nit] Uzasadnienie przyczyny czerwieni ui2c w `10-operator-r1.md` („nieaktualny pin harnessu”) jest silniejsze niż dowody. Nagłówek `run-repin-ui2c.mjs` (linie 17–21) mówi wprost: „cause of the change 15 -> 0 is NOT established; do not treat 15 as current”, a pin 86d510c66 ma ~560 różnic w obu gałęziach. Pomiar operatora (0 różnic na 9b019a7d8, zreprodukowany przeze mnie) uzasadnia zmianę pinu w CI, ale raport powinien cytować ten nagłówek zamiast twierdzić, że przyczyna jest ustalona. Poprawka: w raporcie końcowym i w komentarzu do kroku CI napisać „pin zmieniony, na którym harness daje 0 różnic; przyczyna 557 na 86d510c66 nieustalona”.

3. [nit] Próg czasu kroku (12 min) i job (25 min) są oparte na pomiarze na maszynie deweloperskiej z 4 rdzeniami przy obciążeniu; runner ubuntu-latest ma 2 vCPU. Operator to zaznacza. Poprawka: w komentarzu YAML dopisać, że próg jest nieweryfikowany na runnerze CI do pierwszego przebiegu, a po nim skorygować wartość według czasu z logu.

## Ocena zakresu
Zmiany w allowliście i zgodne z kryteriami Z1, Z2 (poza uwagą 3), Z3, Z5. Jedyna wada w zakresie tematu to Z4 (ustalenie 1), więc wynik to FAIL do Operatora z tym samym ID. Ustalenia 2 i 3 są nitami, nie blokują.

BLOKADY: brak blokad technicznych. Nie zweryfikowano na GitHub Actions (wymaga pushu, zakazanego w temacie).
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 — dokończyć Z4 wg ustalenia 1, pomiar mutacji N1/N4 przed i po; następnie Evaluator r2 i Final Control. Nie integrować przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
