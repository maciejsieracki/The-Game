STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ERA-FORMA-20261230
GOAL: W EN i PL numer epoki bez nazwy ma w każdym miejscu jedną formę zgodną ze wzorem z locales/pl („Epoka 3”), bez podwójnej etykiety. Formy „Era: <nazwa epoki>” zostają bez zmian (poz. 92). Wyjątki działu (dopisek 2026-12-30): k05b-karty.ts:176 i techDiscoveryNotice.ts „Advance to era: 4” zostają.
ZMIANY/COMMIT: ocenione da7182ad9dcfce74678c89d27509256ecd8ea483 (baza 1382b18a67cc95356b895a59ea1ba06e91f236c4). Diff kodu względem bazy: src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts, src-tauri/frontend-v2/src/ui/cityPanel/k04b-stock.ts, tools/dom-harness/i18n-era-forma.test.mjs (nowy), tools/dom-harness/i18n-resztki-46.test.mjs, tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.test.mjs, plus dyspozycje/autobot/runs/... (dispatch, raport operatora). Zakres mieści się w allowliście. Nic w gra/ ani locales/ nie zmieniono. Brak zmian w k01a, k05b, k06b, techDiscoveryNotice.
TESTY (świeży worktree na da7182ad9d, npm ci w src-tauri/frontend-v2):
  - node --test: i18n-era-forma, i18n-resztki-46, verify-repin-r4-exclusions: 87/87 zielone.
  - typecheck EXIT 0; typecheck:harness EXIT 0; check EXIT 0; test:i18n EXIT 0; harness:i18n EXIT 0; harness:i18n:mutate EXIT 0; harness:newgame EXIT 0.
  - git diff --check 1382b18a..HEAD: EXIT 0.
  - KOD-EN: node tools/i18n/check-new-code-en.mjs --base 1382b18a67cc95356b895a59ea1ba06e91f236c4 → EXIT 1, 3 trafienia, wszystkie w NOWYM pliku tools/dom-harness/i18n-era-forma.test.mjs (polskie znaki w komentarzach i nazwie testu: linie 3, 21, 55). Raport operatora podawał EXIT 0 i 0 trafień; wynik nie zgadza się z bieżącym stanem commitu.
  - Nie uruchomiono w tej rundzie: pełnego node --test (105 plików), repin-ui2c/2e/3b/3c/3d, mutacji i18n-era-forma ręcznie. Operator podał wynik dla tych bramek; nie weryfikowałem ich samodzielnie.
BLOKADY:
  1. KOD-EN (E4) czerwony: patrz TESTY. Bramka wymagana przez dispatch.
  2. E1 niepełny: k06b-kolejki.ts:419 i :460 składa numer epoki bez nazwy (`EPOCH_NUMBER_TO_NAME[epoch] ?? \`${t('k06b-kolejki-epoka')} ${epoch}\``, potem `t('k06b-kolejki-jeszcze-zablokowane-epoka-eran', { eraName })`). Klucz PL: „Jeszcze zablokowane (epoka { $eraName })”. Dla epoki 4 w PL wynik to „Jeszcze zablokowane (epoka Epoka 4)”, czyli podwójna etykieta, której GOAL zabrania. W EN: „Still locked (Era 4 era)”, podwójne „era”. Miejsce nie jest w spisie E1 operatora ani w pinach NUMERIC_SITES. Zmiana nie została zrobiona i nie była zapisana jako wyjątek działu.
  3. Test i18n-era-forma.test.mjs (E3) nie wylicza złożonych wyników z kodu. Obiekt `composed` buduje napisy ręcznie w teście. Kod jest sprawdzany wyłącznie regexami na źródle (pin linii). Mutacja źródła, która zachowa regex, ale zmieni wynik, nie zostanie wyłapana. Reguła działu („sprawdzaj złożony wynik z kodu”) nie jest spełniona w pełni.
USTALENIA POTWIERDZONE (zgodne z raportem operatora):
  - buildingAdapter.ts:91 epochLabelNum (fallback „Era N”, bez prefiksu) i :96 epochChipLabel (pigułka, bez podwójnej etykiety) są poprawne; :266 „Epoka wejścia” używa tego samego epochLabelNum i daje „Era 4”, zgodnie z GOAL.
  - k04b-stock.ts:94-100: nazwana „Era: Stone”, bez nazwy „Era 4” (zamiast „Era: Era 4”). Poprawne.
  - Lista różnic repin-r4-exclusions.json: onlyPortCount 83→91, wyl 2296→2304, zgodnie z diffem. Bramka check przechodzi.
  - Nie znaleziono innych miejsc composition z podwójną etykietą w src/ui poza k06b, k05b:176 (wyjątek działu) i techDiscoveryNotice:535/893 (wyjątek działu).
NASTĘPNY KROK: Operator r2 (ten sam temat, ten sam ID): (a) przenieść dwa napisy z komentarzy i nazwę testu w i18n-era-forma.test.mjs na angielski (bez polskich znaków), żeby KOD-EN był zielony; (b) sprawdzić k06b-kolejki.ts:419/460 w PL i EN. Jeśli wynik to podwójna etykieta, naprawić przez ten sam wzór co buildingAdapter (np. eraName bez prefiksu dla epoki bez nazwy, z pinem i testem), albo zgłosić decyzję działu, jeśli web ma tę samą formę (bajtowa kopia); (c) przepiąć test E3 tak, żeby składał wynik z kodu źródłowego (lub z eksportowanych funkcji), a nie z ręcznego obiektu; (d) ponownie uruchomić KOD-EN, check, harness:newgame i pełny node --test. Po r2 Evaluator r2 zmierzy od nowa.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO
