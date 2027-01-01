# 21-final-control-r3 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k06b, k07b, k08c, k08d, k08e, k09a) wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni.
ZMIANY/COMMIT: Weryfikacja stanu c7bac978d3 (gałąź claude-wip/d5-hkb, baza 741eb94f04, merge-base zgodny). Zakres netto vs baza = allowlista: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/**`, katalog runu. Brak zmian w `src/`, `locales/`, `gra/`. Commit aec9b10205 cofnął w całości a9437b6658 (hunki w cityPanel/locales to usunięcie argumentów `*Num` i importu `pluralCountSelector` — odmiana, czyli łamanie polityki i18n; cofnięcie uznane za zgodne z r3). Nie commitowano; worktree FC usunięty; `git status` czysty.
TESTY:
- `node --test tools/*.test.mjs`: 220 testów, pass 215, fail 0, skipped 5 (ta sama bramka co operator r3).
- `npm run check`: EXIT 0.
- `npm run test:i18n`: EXIT 0.
- `npx tsc --noEmit`: EXIT 0.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check 741eb94f04 c7bac978d3`: EXIT 0.
- `node tools/check-dom-harness-ci.mjs`: EXIT 0 (48 harnessów z CI, 31 poza CI z wpisem); `check-dom-harness-ci.test.mjs`: EXIT 0.
- Wpięte harnessy K-series (pin repin-ui3-9b019a7d = 9b019a7d8 dla partii B; batch A pin-manifest = edb8fb56 — wszystkie EXIT 0): run-k08a-units, run-k08c-wiring, run-k08c-podzial-pin (20/20), run-k08d-wiring, run-k08e-wiring, run-k09a-deps, run-k09a-wiring, run-k09b-wiring, run-k06a-units, run-k08b-rail (87/0), run-k08b-title (34/34), run-k08b-title-pin (65/65), run-k08d-religia-pin (34/34), run-k06a-wiring (9/9), run-k07a-units, run-k06b-units, run-k09a-pin (73/73), run-k03, run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2.
- Czerwone poza CI (wszystkie EXIT 1, zgodnie z opisem w wyjątkach): run-k07b-units; run-k08d-handel-pin (30/36, FAIL exec.handel.trasy.toCity i inne); run-k08d-wealth-pin (45/53); run-k08e-pin (41/54, FAIL exec.porzadek.edge69 i inne); run-k08c-praca-pin (20/25, FAIL exec.top.sumCities i inne).
- Mutacje `mutate-k08c-literals.mjs --batch owned --pin-dir <pin 9b019a7d8>`: mutacji 40, zabite 19, przeżyło 21, nie zmierzono 0. Lista przeżyłych zgodna z zarzutem 4.
- Mutacje `mutate-k08c-literals.mjs --batch praca`: NIE ZMIERZONO. Baseline `run-k08c-praca-pin.mjs` EXIT 1 (20/25), skrypt kończy EXIT 2.
- Mutacje tekstu w tabeli (k06b/k09a) i poza tabelą: NIE ZMIERZONO (brak wykonania w r3).
- Mutacje k06a-wiring i k07a-units (dopisek r2): NIE ZMIERZONO.

BLOKADY:
- Tabela odstępstw obejmuje 2 z 7 harnessów (`k-odstepstwa.mjs`: run-k06b-units — 3 wpisy; run-k09a-pin — 1 wpis). Brak wpisów dla: run-k07b-units, run-k08c-praca-pin, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin.
- Wpięte w CI po EXIT 0 tylko 2 z 7 (k06b-units, k09a-pin). Pięć pozostałych nadal na liście wyjątków.
- Zarzut 4, owned: 21 przeżyłych mutantów bez uzasadnienia per mutant i bez nowych scenariuszy (w repo nie ma takiego uzasadnienia; wyjątek opisuje tylko ogólnie „harness nie pokrywa wielu gałęzi”).
- Zarzut 4, praca: baseline 20/25 nienaprawiony, 57 mutacji nie zmierzono.
- k08e „+undefined pierścieni” w pinie: wpis w wyjątkach twierdzi „błąd webu, brak wpisu w rejestrze”. Nie znaleziono literału `undefined pier` w `gra/src/ui` pinu 9b019a7d8 (grep), więc teza nie jest zweryfikowana; wpisu w rejestrze brak.
- Pole „reason” w `tools/dom-harness-ci-exceptions.json` dla 5 pozostałych harnessów zostało przepisane na stan po aec9b10205 (nie ma już odwołania do „wpięcia czekającego na decyzję właściciela”); odwołanie do commita B jest poprawne (a9437b6658 istnieje).

RUNDY: 3/10 (limit 10 nieosiągnięty)
NASTĘPNY KROK: Operator r4: (1) wpisy tabeli dla run-k07b-units, run-k08c-praca-pin, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin, każdy z key rejestru, pin, port, plik:linia; wpis „+undefined pierścieni” dopisać do rejestru albo zostawić jawnie czerwony z weryfikowalnym źródłem; (2) po EXIT 0 z tabelą usunąć wpisy z exceptions i wpiąć harnessy w „K-series harnesses B”; (3) mutacje tekstu w tabeli i poza nią dla k06b i k09a; (4) owned: uzasadnić 21 mutantów per linia albo dopisać scenariusze; praca: naprawić baseline 20/25 i zmierzyć 57 mutacji bez EXIT 2; (5) ponownie bramki z pkt 5 zlecenia.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty (werdykty FC)

Brak odpowiedzi w dispatchu — każdy zarzut liczony jako PRZYJMUJĘ (§3c pkt 2). Werdykt per numer:

1. NAPRAW — 2/7 harnessów z tabelą (k06b-units, k09a-pin); pozostałe 5 bez wpisów. Wpisy są zgodne z rejestrem (`sprawdzTabele`, harnessy EXIT 0). Wpis k08e („+undefined”) nieudokumentowany w rejestrze i nieweryfikowany.
2. NAPRAW (częściowo wykonane) — wpisy k06b i k09a usunięte z exceptions po EXIT 0; reasony pozostałych 5 przepisane na stan po aec9b10205. Wpisy 5 harnessów czekają na pkt 1.
3. NAPRAW — wpięte tylko k06b-units i k09a-pin. Pozostałe 5 nie wpięte. Mutacje tekstu w tabeli i poza nią nie zmierzone.
4. NAPRAW — owned: 40 mutacji, 19 zabitych, 21 przeżyłych bez uzasadnienia i bez nowych scenariuszy. praca: baseline EXIT 1, mutacje nie zmierzone (EXIT 2).
5. NAPRAW (bramki wykonane, zielone) — `node --test` 215 pass / 0 fail; check, test:i18n, tsc, actionlint, git diff --check, check-dom-harness-ci: EXIT 0; wszystkie wpięte K-series EXIT 0. Wymóg dotyczący pełnego zestawu 7 harnessów i mutacji nie jest spełniony (patrz pkt 1, 3, 4).

## K1 — kryteria końca (pomiar na c7bac978d3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 (r1): lista czerwonych z przyczyną plik:linia | `tools/dom-harness-ci-exceptions.json` + `node tools/check-dom-harness-ci.mjs` → EXIT 0; wpisy czerwonych z plik:linia (k08d-handel, k08d-wealth, k08e, k08c-praca, k07b) | spełnione (k08e „+undefined” nieweryfikowane) |
| K2 (r1): naprawione wpięte w CI bez wyjątku, mutacja czerwieni | wpięte bez wyjątku: 2/7 (k06b-units, k09a-pin); 5 nadal w wyjątkach; mutacje czerwieni tekstu tabeli nie zmierzone | niespełnione |
| K3 (r1): npm run check, tools tests, actionlint, git diff --check | check EXIT 0; `node --test tools/*.test.mjs` 215 pass / 0 fail; actionlint EXIT 0; `git diff --check` EXIT 0 | spełnione |
| r2: mutacje dla k06a-wiring, k08c-owned, domknięcie k07a | k08c-owned: 40 zmierzone, 21 przeżyło bez uzasadnienia; k06a-wiring i k07a-units: nie zmierzone | niespełnione |
| r3: tools tests 0 fail | `node --test tools/*.test.mjs` → fail 0 | spełnione |
| r3: wszystkie wpięte K-series EXIT 0 | 22 wpięte harnessy uruchomione z pinami, wszystkie EXIT 0 | spełnione |
| r3: 7 harnessów z tabelą odstępstw wzorem k08d-subs | 2/7 (`tools/dom-harness/k-odstepstwa.mjs`) | niespełnione |
| r3: wpis „+undefined pierścieni” w rejestrze albo jawnie czerwone z opisem | czerwone z opisem w wyjątkach; teza „błąd webu” nie potwierdzona (brak literału w `gra/src/ui` pinu) | niespełnione (częściowo) |
| r3: mutacja tekstu objętego tabelą i spoza tabeli czerwieni | nie zmierzone | niezmierzone (nie wykonano) |
| r3: k08c-literals owned domknięte lub uzasadnione | 21 przeżyłych bez uzasadnienia | niespełnione |
| r3: k08c-literals praca baseline 20/25 naprawiony, 57 mutacji bez EXIT 2 | `--batch praca` → baseline EXIT 1, skrypt EXIT 2 | niespełnione |
| Zakaz: bez npm run build/dev w gra/, bez push/merge/PR, bez zmian gra/ | `git diff 741eb94f04 c7bac978d3 --stat` tylko w allowliście; `git status` czysty | spełnione |

Kryteria niemierzalne w tej rundzie: mutacje tekstu tabeli (k06b, k09a), mutacje k06a-wiring i k07a-units — nie wykonane, nie niemożliwe.

## Ustalenia do naprawy (dla Operatora r4)

1. `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` — dodać wpisy dla run-k07b-units, run-k08c-praca-pin, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin, każdy z key rejestru (`tools/i18n-web-divergence.json`, `webValue`=pin, `value`=port) i `loc` plik:linia; harnessy muszą przejść EXIT 0 z tabelą.
2. `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json` — po EXIT 0 usunąć wpisy tych 5 harnessów; reason k08e: potwierdzić źródło „+undefined” w pinie albo dodać wpis rejestru.
3. `.github/workflows/frontend-v2.yml` (krok „K-series harnesses B”) — wpiąć te 5 harnessów po EXIT 0.
4. Zmierzyć mutacje tekstu objętego tabelą (k06b-garnizon, k09a-tabs) i spoza tabeli; zmierzyć mutacje k06a-wiring i k07a-units.
5. `src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs --batch owned` — uzasadnić 21 przeżyłych mutantów (k08b-owned.ts:34,37,39,52,64,69,71,78,80,85,94,95; k08b-purchase.ts:40,41,51,53,67,73,76,79,82) per linia albo dopisać scenariusze.
6. `--batch praca` — naprawić baseline `run-k08c-praca-pin.mjs` (20/25) i zmierzyć 57 mutacji bez EXIT 2.
7. Po zmianach: `node --test tools/*.test.mjs` 0 fail, wpięte K-series EXIT 0, npm run check, test:i18n, tsc, actionlint, git diff --check.

## Werdykt

FAIL. defenseNeeded=true. Bramki techniczne (K3, tools tests, wpięte K-series) są zielone, ale cel poz. 145 nie jest osiągnięty: 5 z 7 harnessów nie ma tabeli odstępstw i nie jest wpiętych w CI, mutacje k08c nie są domknięte (owned: 21 przeżyłych bez uzasadnienia; praca: baseline czerwony), a teza o „+undefined” nie jest zweryfikowana.
