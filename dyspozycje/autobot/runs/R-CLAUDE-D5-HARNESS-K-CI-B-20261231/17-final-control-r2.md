# 17 — Final Control, runda 2/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-B-20261231
GOAL: Harnessy run-k06a…run-k09b i run-tile-yield (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI jawnymi wywołaniami; wyjątki zielonych usunięte, czerwone z powodem i linią błędu; bramki K4 zielone.
ZMIANY/COMMIT: stan 00f319317677ae273030a411603cd8c7258f3195 (gałąź claude-wip/d5-harness-kb). Merge-base z bazą ab1d44961d0fa2599990249740d0b0a2d7e39340 = baza (OK). Zakres diff względem bazy (8 plików, wszystkie w allowliście):
- .github/workflows/frontend-v2.yml (+34): nowy krok "K-series harnesses B" (9 jawnych poleceń node, pin repin-ui3-9b019a7d) oraz krok "Harness tile-yield (Chromium)" po instalacji Playwright.
- src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięte 9 wpisów zielonych, opisy 15 czerwonych przepisane z kodem wyjścia i linią błędu.
- src-tauri/frontend-v2/tools/dom-harness/run-k08c-podzial-pin.mjs: zmieniona wyłącznie linia nagłówka (pin 9b019a7d8, po angielsku). Diff tej linii sprawdzony.
- tools/bramki-przed-push.map.json: nowa bramka frontend-v2-harnesy-kb, rozbieżności dla nowych poleceń CI, wpis w "lokalne" dla frontend-v2.yml.
- dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K-CI-B-20261231/ (pliki runu).
Poza allowlistą: brak. Nie zmieniono gra/, package.json, WERSJE.md. Zmiany w kodzie harnessów poza nagłówkiem: brak.

## Zarzuty (numeracja z 16-obrona-r2 wg opisu commitu 633b7b5; treść uwag 1-4 nie była w zleceniu, katalogu raportów nie czytałem)

1. NAPRAW (zrealizowane w b3a1166). Nagłówek run-k08c-podzial-pin.mjs wskazuje 9b019a7d8. Zweryfikowane: harness przy 9b019a7d8 kończy kodem 0; przy edb8fb56 kończy kodem 2, czyli poprzedni pin w nagłówku był błędny. Brak innej wady w diffie tego pliku.
2. ODDAL (nie jest wadą kodu; nie wymaga amend, zgodnie z dopiskiem działu). Zweryfikowane: trailery commitów tematu są mieszane. Trzy commity (65205ef08e, f862c46564, 00f3193176) mają "Co-Authored-By: Claude <noreply@anthropic.com>" bez wariantu "Claude Haiku 5.5"; pozostałe mają wariant Haiku 5.5. Do uwagi właściciela przy integracji (ewentualny squash), bez blokady.
3. ODDAL (zarzut odrzucony, zarzut jest bezpodstawny). Linia 3 nagłówka run-k08c-podzial-pin.mjs jest po angielsku, zgodnie z dopiskiem działu. Zweryfikowane: check-new-code-en --base ab1d449 → 0 trafień, 35 dodanych linii w zakresie.
4. ODDAL w tym temacie (dopisek działu: wariant b, zamknięte). Nagłówki 15 czerwonych harnessów wskazują piny edb8fb56 / 86d510c66, a niektóre zakresy nie pasują do pinu (widoczne w pomiarach poniżej). Te pliki nie są zmieniane w tym diffie; to stan sprzed tematu, do osobnego tematu repinu. Nie blokuje zielonych harnessów.

Zarzutów bez treści w zleceniu nie traktuję jako przyjętych bez sprawdzenia; ocena powyżej opiera się na stanie repo i opisie commitów.

## K1 — spis harnessów z listy wyjątków, wynik na stanie 00f3193

Pomiar: `node tools/dom-harness/<plik>.mjs [--pin-dir <git archive pinu>]` w świeżym worktree na 00f3193, czas `real`/`user` w sekundach. Piny z nagłówków harnessów.

| Harness | Pin / argument | Kod | Real / user (s) | Wynik |
|---|---|---|---|---|
| run-k08a-units | brak | 0 | 0,17 / 0,14 | zielony, 48/48 wektorów |
| run-k08c-wiring | 9b019a7d8 | 0 | 0,63 / 0,68 | zielony, 28/28 |
| run-k08c-podzial-pin | 9b019a7d8 | 0 | 0,72 / 0,75 | zielony |
| run-k08d-wiring | brak | 0 | 0,07 / 0,06 | zielony, 35/35 |
| run-k08e-wiring | brak | 0 | 0,06 / 0,06 | zielony, 50/50 |
| run-k09a-deps | brak | 0 | 0,07 / 0,07 | zielony, 5/5 |
| run-k09a-wiring | brak | 0 | 0,80 / 0,80 | zielony, 10/10 |
| run-k09b-wiring | brak | 0 | 1,52 / 1,97 | zielony, 36/36 |
| run-tile-yield | brak (PLAYWRIGHT_DIR=/opt/node-tools) | 0 | 1,17 / 1,10 | zielony, panel 6 wierszy, 0 błędów |
| run-k06a-wiring | brak | 2 | 0,10 / 0,06 | czerwony: esbuild .svg?raw (zgodne z wyjątkiem) |
| run-k06a-units | edb8fb56 | 2 | 0,13 / 0,08 | czerwony: esbuild .svg?raw (zgodne) |
| run-k06b-units | edb8fb56 | 2 | 0,60 / 0,63 | czerwony: esbuild .svg?raw (zgodne) |
| run-k07a-units | edb8fb56 | 1 | 0,34 / 0,31 | czerwony, kod 1 zgodny z wyjątkiem |
| run-k07b-units | edb8fb56 | 2 | 0,65 / 0,66 | czerwony: esbuild w pin.ts:104 (zgodne) |
| run-k08b-rail | edb8fb56 | 1 | 1,27 / 0,75 | czerwony: 30 różnic z 87 (zgodne) |
| run-k08b-title-pin | edb8fb56 | 2 | 0,45 / 0,52 | czerwony: zakres el 922-929 (zgodne) |
| run-k08b-title | edb8fb56 | 1 | 0,64 / 0,67 | czerwony: 12 różnic z 34, 22/34 zgodnych (zgodne) |
| run-k08c-owned-purchase-pin | edb8fb56 i 86d510c66 | 2 | 0,44 / 0,51 | czerwony: zakres 9504-9575 (zgodne) |
| run-k08c-praca-pin | edb8fb56 | 2 | 0,43 / 0,48 | czerwony: zakres 5040-5112 (zgodne) |
| run-k08d-handel-pin | edb8fb56 | 2 | 0,43 / 0,50 | czerwony: zakres 1401-1409 (zgodne) |
| run-k08d-religia-pin | edb8fb56 | 2 | 0,42 / 0,49 | czerwony: zakres 3907-3927 (zgodne) |
| run-k08d-wealth-pin | edb8fb56 | 2 | 0,43 / 0,51 | czerwony: zakres 4340-4397 (zgodne) |
| run-k08e-pin | edb8fb56 | 2 | 0,52 / 0,54 | czerwony: esbuild pin-k08e-karty-a.ts:17 (zgodne) |
| run-k09a-pin | edb8fb56 | 2 | 1,02 / 0,97 | czerwony: esbuild pin-k09a.ts:106 (zgodne) |

Pomiar PRZED (na bazie ab1d449) nie był wykonany osobno: pliki harnessów tej partii są identyczne z bazą poza nagłówkiem run-k08c-podzial-pin (który w bazie wskazywał edb8fb56 i był zielony tylko przy 9b019a7d8; zmierzone: edb8fb56 → kod 2). Kryterium "PRZED" nie jest więc spełnione dosłownie; wynik PRZED przyjmuję z opisów wyjątków zweryfikowanych powyżej.

Wynik K1: spełnione dla pomiaru na 00f3193 (24 harnessy, kody zgodne z opisami wyjątków). Spełnienie litery "PRZED na bazie" — niespełnione, bo nie zmierzone osobno (patrz wyżej).

## K2 — jawne wywołania w CI, usunięte wyjątki

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Każdy zielony w jobie frontend-v2 jawnym wywołaniem | Diff .github/workflows/frontend-v2.yml: 8 poleceń node w kroku "K-series harnesses B" + run-tile-yield w kroku "Harness tile-yield (Chromium)" | spełnione |
| Widziane przez check-dom-harness-ci.mjs | `node tools/check-dom-harness-ci.mjs` w src-tauri/frontend-v2 → "ok; harness files reached from CI: 27"; kod 0. Test `check-dom-harness-ci.test.mjs`: 15 pass, 0 fail | spełnione |
| Wyjątki zielonych usunięte | Diff exceptions.json: usunięte 9 wpisów (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, run-tile-yield); JSON poprawny | spełnione |
| Czerwone zostają z powodem i linią błędu, bez zmiany progów, pinów i oczekiwań | Diff: opisy 15 czerwonych przepisane z kodem i linią; w kodzie harnessów brak zmian poza nagłówkiem podzial | spełnione |

Uwaga: krok CI wywołuje harnessy z NODE_OPTIONS (sondy odczytów pinów), czego lokalnie nie replikowano. run-tile-yield lokalnie uruchomiony z PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright (w CI: pw-tool). Pełny przebieg CI nie był dostępny.

## K3 — dodatkowy czas joba, timeout z zapasem

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Dodatkowy czas joba zmierzony | Czas CI nie jest mierzalny lokalnie (brak runnera CI). Lokalnie suma nowych harnessów: real ok. 5,2 s, user ok. 5,6 s (sekwencja z tabeli K1, ta sama kolejność co w CI, bez npm ci i instalacji Playwright) | niespełnione w pełnym znaczeniu (brak pomiaru w CI); częściowo zmierzone |
| Timeout z zapasem | Krok K-series B: timeout-minutes: 3 wobec ok. 4 s lokalnie. Krok tile-yield: brak własnego timeout-minutes (limit joba). | spełnione dla kroku K-series; krok tile-yield bez jawnego limitu (uwaga) |

## K4 — bramki

| Polecenie | Wynik |
|---|---|
| `node tools/check-dom-harness-ci.mjs` | ok, kod 0 |
| `node --test tools/check-dom-harness-ci.test.mjs` | 15 pass, 0 fail |
| `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 207 testów: 202 pass, 0 fail, 5 skipped, kod 0 |
| `actionlint .github/workflows/frontend-v2.yml` | kod 0, bez komunikatów |
| `node tools/i18n/check-new-code-en.mjs --base ab1d44961d0fa2599990249740d0b0a2d7e39340` | 0 trafień, 0 ostrzeżeń, 35 linii w zakresie, kod 0 |
| `git diff --check ab1d449…HEAD` | kod 0 |
| JSON: bramki-przed-push.map.json, dom-harness-ci-exceptions.json | poprawne |
| `bash .github/scripts/web-pins.sh sha repin-ui3-9b019a7d` | 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (krok CI znajduje pin) |

## Pozostałe ustalenia (bez blokady)
- Trailery commitów tematu niejednolite (zarzut 2).
- Krok tile-yield bez jawnego timeout-minutes (dziedziczy limit joba).
- Harnessy czerwone nadal mają nagłówki z pinami edb8fb56 / 86d510c66 niezgodnymi z pinem wywołania (zarzut 4; osobny temat repinu).
- Baza -fc pozycji 124 (HARNESS-K-CI-A) nie jest jeszcze scalona; integracja po 124 wg dispatchu.

BLOKADY: brak (pomiar CI w K3 niemożliwy lokalnie, odnotowany jako częściowy).
RUNDY: 2/10
NASTĘPNY KROK: orkiestrator — integracja po scaleniu 124 (HARNESS-K-CI-A), następnie bramki w integracji; bez zmian w tym temacie.
DEPLOY/PUSH: NIE WYKONANO
