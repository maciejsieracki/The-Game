STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 (runda 3): czerwone harnessy K-series z wyjątków dom-harness bez wyjątku w CI; różnice z pinem 9b019a7d8 tylko po jawnej tabeli odstępstw wskazującej rejestr/test; mutacje czerwieni; tools/*.test.mjs 0 fail. Ocena r3 wykonana na commicie aec9b10205a9a9a25eba7b26be33fefe427a97f7 w świeżym worktree (detached), usuniętym po ocenie.

ZMIANY/COMMIT:
  Ocenie podlega aec9b10205 (gałąź claude-wip/d5-hkb). Baza 741eb94f04 (ancestor OK).
  Pliki względem bazy (13, wszystkie w allowliście: tools/**, .github/workflows/frontend-v2.yml, katalog runu):
    .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json;
    tools/dom-harness/{esbuild-vite-plugins.mjs, mutate-k06a-units.mjs, mutate-k06a-wiring.mjs, mutate-k07a-units.mjs, mutate-k08c-literals.mjs, run-k06a-units.mjs, run-k06a-wiring.mjs, run-k06b-units.mjs};
    dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/{00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md, 18-operator-r3.md}.
  Brak zmian w gra/ (git diff --name-only -- gra: pusto). Brak zmian w src-tauri/frontend-v2/src ani w locales (netto względem bazy zero; względem 8c5122324b też zero: git diff 8c5122324b aec9b10205 -- src-tauri gra .github tools jest pusty). Potwierdzono, że cofnięcie a9437b6658 jest w kodzie kompletne i kod = stan commita A.
  Poprawki 1:1 tekstu portu nie ma w tej paczce (zgodnie z opisem operatora r3: każdy hunk B łamał politykę i18n). Tabela odstępstw w harnessach nie istnieje (grep 'odstepstw|divergence' w tools/dom-harness: zero trafień; k08d-subs.mjs bez tabeli).

TESTY (wykonane przez ewaluatora, świeży worktree, npm ci w src-tauri/frontend-v2, bez cargo, bez Tauri):
  - node --test tools/*.test.mjs: tests 215, pass 210, fail 0. (Kryterium "0 fail": SPEŁNIONE.)
  - node tools/check-dom-harness-ci.mjs: ok; wpięte w CI 45; run-*.mjs poza CI z wpisem 33.
  - actionlint .github/workflows/frontend-v2.yml: EXIT 0.
  - git diff --check 741eb94f04 aec9b10205: EXIT 0.
  - K-series B wpięte w CI (kroki z workflow, pin repin-ui3-9b019a7d = 9b019a7d89090c7491a4c2ad75278a7a60d42a90, git archive gra/src gra/data): EXIT 0 dla 15 wpiętych (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units).
  - Harnessy NADAL CZERWONE poza CI (EXIT 1 przy pinie 9b019a7d8): run-k06b-units, run-k07b-units, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin, run-k09a-pin, run-k08c-praca-pin. Potwierdza raport operatora r3 (liczby zgodne).
  - run-k08c-owned-purchase-pin: EXIT 0 (nadal poza CI z wpisem w exceptions).
  - Nie uruchamiano ponownie: npm run check, npm run test:i18n, tsc, mutacje (operator r3: owned 19 zabitych / 21 przeżyło bez uzasadnienia; praca: EXIT 2, baseline czerwony). Ocena mutacji oparta na raporcie operatora, nie na własnym przebiegu.

BLOKADY (kryteria dispatchu niespełnione):
  1. K2 "naprawione wpięte w CI i bez wyjątku": 7 harnessów czerwonych, wyjątki w tools/dom-harness-ci-exceptions.json dla: run-k06b-units, run-k07b-units, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin, run-k09a-pin, run-k08c-praca-pin.
  2. Dopisek r3 (rozstrzygnięcie techniczne): "Harnessy porównują z pinem po zastosowaniu jawnej tabeli odstępstw" — tabela nie została zaimplementowana w żadnym harnessie.
  3. Dopisek r3: "mutacja tekstu objętego tabelą i spoza tabeli czerwieni" — nie wykonano (brak tabeli).
  4. Dopisek r3: "Niedomknięte mutacje k08c-literals: domknąć albo nazwać każdy przeżywający mutant z powodem" — owned: 21 przeżyłych bez uzasadnienia per mutant (k08b-owned.ts:34,37,39,52,64,69,71,78,80,85,94,95; k08b-purchase.ts:40,41,51,53,67,73,76,79,82); praca: batch NIE_ZMIERZONO (baseline 20/25 czerwony).
  5. Pozycje w exceptions.json (wpisy dla k06b, k07b, k08d-handel, k08d-wealth, k08e, k09a, k08c-praca) nadal mówią "Poprawka tekstu portu 1:1 z webem ... przygotowana w osobnym commicie; wpięcie czeka na decyzję właściciela". Commit B (a9437b6658), do którego wskazują, został cofnięty w r3 — opis jest nieprawdziwy na obecnym HEAD.
  6. Dla k08e kultura.full ("+undefined pierścieni" w pinie, błąd webu) nie ma wpisu w rejestrze odstępstw — pytanie operatora (pkt 3 raportu r3) pozostaje otwarte; web rozstrzyga kwestię (pin ma błąd), więc wymaga decyzji zgodnie z dispatchem: zapisać w rejestrze odstępstw albo opisać jako czerwone.

RÓŻNICE Z PINEM (stan aec9b10205, wyjścia harnessów; plik:linia wg raportu operatora r3, nieprzeliczone przeze mnie):
  - k06b-units: 4 rozbieżności (src/ui/cityPanel/k06b-garnizon.ts buildGarnizonDetailCard: "Prawo % do 100% (limit)" vs pin "PrawPct do 100% (cap)"; "— (brak danych)" vs "— (brak hooka silnika)"; okolica log@29 "Automatyczny przydział pól" vs "Auto-przydział pól (assignWorkedTiles)").
  - k07b-units: 1/353 (renderSpoleczenstwo [bunt]: "N tury" vs "N tur", odmiana).
  - k08d-handel-pin: 6 (k08d-handel.ts:53), k08d-wealth-pin: 8 (k08d-wealth.ts:80), k08e-pin: 14 (k08e-magazyn.ts:84, :357; k08e-karty-a/b.ts), k09a-pin: 1 (k09a-paint.ts:141 / k09a-tabs.ts; "brak hooka silnika" vs "silnik jeszcze tego nie obsługuje"), k08c-praca-pin: 5 (k08c-praca.ts:28).

FINDINGS (dla Obrony, plik:linia, oczekiwana poprawka):
  1. tools/dom-harness/*.mjs (brak pliku): zaimplementować jawną tabelę odstępstw w 7 harnessach wzorem tools/dom-harness/k08d-subs.mjs. Każdy wpis: pin → port, z kluczem rejestru/testu i plik:linia. Bez wpisów "bo się różni". Dla k08e "+undefined" albo wpis w rejestrze, albo jawnie czerwone z opisem.
  2. tools/dom-harness-ci-exceptions.json: usunąć wpisy k06b-units, k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin, k09a-pin, k08c-praca-pin dopiero po EXIT 0 z tabelą; do tego czasu przepisać ich "reason" na aktualny stan (commit B cofnięty; tabela odstępstw w toku), usunąć zdanie o "osobnym commicie".
  3. Wpiąć w .github/workflows/frontend-v2.yml (krok "K-series harnesses B") harnessy z pkt 1 po EXIT 0; dodać mutacje tekstu tabeli i spoza tabeli (czerwień) dla tych harnessów.
  4. tools/dom-harness/mutate-k08c-literals.mjs --batch owned: uzasadnić każdego z 21 przeżyłych (k08b-owned.ts:34..95, k08b-purchase.ts:40..82) albo dopisać scenariusze w harnessie; --batch praca: naprawić baseline (20/25 po tabeli) i zmierzyć 57 mutacji bez EXIT 2.
  5. Po zmianach uruchomić ponownie: node --test tools/*.test.mjs (0 fail), wszystkie wpięte K-series EXIT 0, npm run check, npm run test:i18n, npx tsc --noEmit, actionlint, git diff --check. Ewaluator tych bramek w r3 nie wykonał poza częścią wymienioną w TESTY.

RUNDY: 3/10 (ocena r3: FAIL; limit 10 nieprzekroczony; zużyte rundy 3)
NASTĘPNY KROK: Runda 4 (ten sam ID, ta sama gałąź, ten sam pin 9b019a7d8): punkty 1–5 powyżej. Orkiestrator nie integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
