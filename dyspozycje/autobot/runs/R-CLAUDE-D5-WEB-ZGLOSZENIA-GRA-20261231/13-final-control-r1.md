STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231
GOAL: Poz. 161: sprawozdanie o zgłoszeniach vite/esbuild (i innych z npm audit) w gra/ — warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/.
ZMIANY/COMMIT: Final Control nie zmienia kodu ani plików tematu. Audytowany stan: edf2b4c29dd66fb31b8d9c3900907960710c08d0 (gałąź claude-wip/d5-webzg). Zakres względem bazy b122257893 (merge-base = b122257893): 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md); `git diff b122257893 HEAD -- gra` pusty. Ten raport jest jedynym nowym plikiem; zapisany untracked w /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231/13-final-control-r1.md, bez commita. Worktree przeglądowy (fc--ZGLOSZENIA-GRA-20261231-r1) usunięty.
TESTY: patrz tabela K1–K3 poniżej. Pomiary: `npm audit --package-lock-only --json` w gra/ na edf2b4c (gra/ identyczne z bazą) = 7 zgłoszeń (critical 1, high 5, moderate 1); zgodne z 10-operator-r1.md. Audyty wariantów z plików scratch (webzg-audit/*/audit.json) zweryfikowane: before 7, varA (V8) 2 high, varB (V6) 5 high, varA2 (V8+jsdom 31) 0, varC (VC) 6 (1 critical, 5 high). `npm run build/dev` w gra/ NIE uruchamiano (zakaz). Cargo nie uruchamiano (temat bez zmian w Rust). `git diff --check` na 10-operator-r1.md i 12-obrona-r1.md: czysto.
BLOKADY: brak blokad technicznych. Niezmierzalne w tym temacie: patrz sekcja „Niezmierzalne”.
RUNDY: 1/10
NASTĘPNY KROK: Operator r2 usuwa 4 błędy faktograficzne i dopisuje brakujące pozycje (ustalenia 1–6 niżej) w 10-operator-r1.md i 12-obrona-r1.md, z tym samym ID; następnie Evaluator r2 i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt główny: FAIL
Powód: raport zawiera fałszywe tezy (ustalenia 1 i 2), a dwa zarzuty Evaluatora (3 i 4) zostały wprawdzie naprawione co do treści, ale zawierają błędne numery linii (ustalenie 3). Zarzuty 1 i 2 są poprawnie naprawione. Wszystkie wnioski o wpływie na wydawaną grę pozostają prawdziwe; błędy dotyczą opisu zakresu użycia narzędzi i liczby podatności.

## Rozstrzygnięcie zarzutów (per numer)

1. Wiersze parse5 i undici („przez jsdom”) — NAPRAW (wykonano, zweryfikowano).
   Dowód: `git show b122257893:gra/package.json` linia 20 = `"jsdom": "^29.1.1"`; lock: `node_modules/jsdom` 29.1.1 ma zależności `parse5 ^8.0.1` i `undici ^7.25.0`; zainstalowane parse5 8.0.1, undici 7.28.0. Poprawka w 10-operator-r1.md (wiersze tabeli „Pomiar PRZED”) jest zgodna z faktami.

2. Warianty K2 nazwane V6/V8/VC zamiast A/B/C — NAPRAW (wykonano, zweryfikowano).
   Dowód: `webzg-audit/varA/package.json` ma `"vite": "^8.4.6"`; `varB/package.json` ma `"vite": "^6.4.6"`; `varC` ma `"vite": "^5.4.10"`. Mapowanie w raporcie (A = V8, B = V6, C = VC) jest zgodne z katalogami. Odrzucenie propozycji Evaluatora „V6 = A, V8 = B” słuszne. Uwaga: dispatch nie definiuje liter A/B/C; mapowanie jest wnioskiem operatora i jest jawnie opisane. Wpis w TASKS „D5-133b VITE-8 (wybór właściciela: B)” dotyczy frontend-v2 i nie jest tym mapowaniem; raport to już zaznacza (linia 39), co jest poprawne.

3. Brak informacji o wykluczeniu gra/ z audytu w CI — NAPRAW (treść wykonana, numery linii błędne; patrz ustalenie 4).
   Dowód: `.github/workflows/dependency-audit.yml` linie 10–11 (komentarz zakresu: „outside gra/, gra-robocza/ and gra-kanon/”), `"!gra/**"` w sekcji `pull_request.paths` na linii 19 i w sekcji `push.paths` na linii 25 (nie 18 i 24). Teza „audyt npm nie obejmuje gra/ w CI” jest prawdziwa.

4. Severity esbuild (moderate) — NAPRAW (wykonano, zweryfikowano).
   Dowód: `webzg-audit/before/audit.json`, pozycja esbuild: `"severity": "moderate"`, range `<=0.24.2`; dodatkowo `npm audit` w gra/ na edf2b4c: esbuild moderate, parse5 high, undici high.

## Ustalenia do naprawy przez Operatora r2 (FC nowe, nie zgłoszone przez Evaluatora)

1. FAŁSZYWA TEZA — 10-operator-r1.md, linia 25 („Użycie jsdom: tylko gra/smoke_test.cjs:4”). Pomiar: `grep -rlE "require\(['\"]jsdom|from ['\"]jsdom" gra --exclude-dir=node_modules` = 43 pliki: `gra/smoke_test.cjs` oraz 42 pliki `gra/tools/*.cjs`/`gra/tools/.*.cjs` (np. `gra/tools/smoke.cjs:19`, `gra/tools/.e2e-13b.cjs:5`). W `gra/src` jsdom występuje wyłącznie w komentarzach (`cityPanel.ts:3266`, `aiCivPicker.ts:6,12`, `empireDetailPanel.ts:1681,1718`). Poprawka: zastąpić zdanie tezą zgodną z pomiarem: „jsdom: require w gra/smoke_test.cjs:4 oraz w 42 plikach gra/tools/ (narzędzia testowe, poza gra/src); w gra/src tylko komentarze”. Wniosek (narzędzie testowe, nie wydawana gra) pozostaje prawdziwy, ale teza „tylko smoke_test.cjs” jest fałszywa.

2. FAŁSZYWA LICZBA — 10-operator-r1.md, wiersz undici w tabeli „Pomiar PRZED” (`≈15 zgłoszeń`). Pomiar: `webzg-audit/before/audit.json`, pozycja undici, `via` zawiera 23 unikalne identyfikatory GHSA (np. GHSA-8xcm-r25x-g524, GHSA-4cwx-7wf7-3272, …, GHSA-55wc-3pg8-jfw6). Poprawka: „23 advisories (unikalne GHSA w audit.json)”. Zakres `7.0.0–7.30.0` jest zgodny z `npm audit` na edf2b4c.

3. NIEPEŁNA LISTA — 10-operator-r1.md, linia 26 („Użycie vite w gra/: gra/vite.config.ts …, gra/src/vite-env.d.ts …, skrypty dev/build”). Pomiar: w `gra/` są również `vite.oblezenie-bitwa.config.ts`, `vite.podglad-sektory.config.ts`, `vite.wallpreview.config.ts`, `vite.wonderpreview.config.ts` (każdy z `rollupOptions`) oraz `gra/src/wonderpreview/main.ts`, a także konfiguracje w `gra/tools/`. `gra/package.json` `scripts`: `predev`/`prebuild` = `node tools/bundle-wiki-for-game.cjs`; `dev` = `vite`; `build` = `vite build` (uruchamia `vite.config.ts`). Poprawka: wymienić pełną listę i wskazać, które konfiguracje są wywoływane przez skrypty `package.json` (tylko `vite.config.ts`), a które nie (pozostałe — wyłącznie ręcznie). Dodać, że `prebuild` i `predev` uruchamiają `tools/bundle-wiki-for-game.cjs` (poza zakresem vite, ale część łańcucha build).

4. BŁĘDNE NUMERY LINII — 10-operator-r1.md, linia 27 (ustalenie K1 o CI) oraz 12-obrona-r1.md, odpowiedź 3: „linie 18 i 24” → poprawnie „linie 19 i 25”. Dowód: `cat -n .github/workflows/dependency-audit.yml` (plik nie zmieniony między b122257893 a HEAD): linia 19 = `- "!gra/**"` (pull_request), linia 25 = `- "!gra/**"` (push).

5. NIEDOMKNIĘTY KRYTERIUM „poprawka” — 10-operator-r1.md, wiersze nanoid, postcss, source-map-js w tabeli „Pomiar PRZED”: „npm fix dostępny” bez wersji docelowej. `npm audit --json` na edf2b4c podaje tylko `fixAvailable: true` bez wersji. Poprawka: podać wersję docelową (np. z `npm audit fix --package-lock-only --dry-run` na kopii package*.json w scratchpad) albo wprost zapisać „wersja docelowa nieustalona przez npm”. Uwaga FC: moja próba dry-run na kopii dała brak zmian w `added/changed`, więc wersji nie potwierdzono; operator musi to zmierzyć lub zaznaczyć jako niezmierzone.

6. NIEZWERYFIKOWANA TEZA — 10-operator-r1.md, linia 26: „Vite jest też w CI (`npm run build` w workflow nie zweryfikowany tutaj)”. Pomiar: `.github/workflows/rust-renderer.yml:258–260` używa `gra/node_modules` (playwright-core), `frontend-v2.yml` czyta `gra/src` i `gra/data` przez `git archive`. Żaden workflow nie zawiera `npm run build` w `gra/` (grep). Poprawka: sformułować precyzyjnie: „CI używa gra/node_modules (rust-renderer.yml:258–260); czy instaluje vite — niezweryfikowane; brak `npm run build` w gra/ w workflow”.

## Rozstrzygnięcie K1–K3 (tabela kryteriów końca)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: `npm audit --package-lock-only` dla gra/ na SHA bazy | `cd gra && npm audit --package-lock-only --json` na edf2b4c; gra/ identyczne z b122257893 (`git diff --quiet b122257893 HEAD -- gra` = 0). Wynik: total 7 (critical 1, high 5, moderate 1): vite critical, esbuild moderate, nanoid/parse5/postcss/source-map-js/undici high. | spełnione (pomiar) |
| K1: każde zgłoszenie — pakiet, wersja | Wszystkie 7 pozycji w tabeli 10-operator-r1.md, wersje zgodne z lockiem (vite 5.4.21, esbuild 0.21.5 zagnieżdżony, nanoid 3.3.14, postcss 8.5.15, source-map-js 1.2.1, parse5 8.0.1, undici 7.28.0). | spełnione |
| K1: każde zgłoszenie — serwer dev czy wydawana gra | Klasyfikacja w tabeli; vite/esbuild = serwer dev wg zakresu GHSA; jsdom/postcss/nanoid/source-map-js = narzędzia. Zdanie „wydawana gra nie zweryfikowana” jest jawne. | spełnione z zastrzeżeniem (ustalenie 1, 3, 6: błędne opisy użycia jsdom, vite i CI) |
| K1: każde zgłoszenie — poprawka | vite, esbuild, parse5, undici: konkretne wersje. nanoid, postcss, source-map-js: „npm fix dostępny” bez wersji. | niespełnione częściowo (ustalenie 5) |
| K2: warianty A/B/C z kosztem | Warianty V8 (varA), V6 (varB), VC (varC), V8+jsdom31 (varA2) z plikami scratch; audyty zweryfikowane (2 / 5 / 6 / 0 zgłoszeń); koszt opisany. | spełnione |
| K2: rekomendacja | Rekomendacja V8 z warunkami wstępnymi (Node ≥ 20.19 / 22.12 — zgodne z `engines` vite 8.4.6 w varA/package-lock.json; build i porównanie dist poza tematem). | spełnione |
| K3: `git diff` gra/ pusty | `git diff --quiet b122257893 HEAD -- gra` → exit 0 (puste). | spełnione |

## Niezmierzalne (z powodem)

- Czy wydawany artefakt `vite build` (dist, vite-plugin-singlefile) jest podatny na zgłoszenia vite/esbuild: wymaga `npm run build` w gra/, zakazanego przez dispatch. Ocena w raporcie pozostaje analityczna i jest tak oznaczona.
- Zgodność konfiguracji gra/ z vite 8 (rolldown zamiast rollup, `build.rollupOptions` w vite.config.ts i czterech innych konfiguracjach): wymaga builda; nie zmierzono.
- Zakres zgłoszeń w CI (czy workflow instaluje vite w gra/): nie rozstrzygnięte bez uruchomienia workflow; nie uruchamiano reruns CI (zakaz).

## Uwagi bez wpływu na werdykt
- Wariant V8 + jsdom ^31.3.0 (varA2) daje 0 zgłoszeń; rekomendacja jest mocniejsza, jeśli operator zaznaczy, że jsdom 31 dotyczy 43 plików testowych, nie jednego smoke testu (ustalenie 1).
- Mapowanie liter A/B/C do V8/V6/VC nie pochodzi z dispatchu; raport to opisuje. Dobrze.

## Podsumowanie dla orkiestratora
- Zarzuty: 1 NAPRAW (zweryfikowane), 2 NAPRAW (zweryfikowane), 3 NAPRAW (treść poprawna, numery linii do poprawy — ustalenie 4), 4 NAPRAW (zweryfikowane).
- Wynik: FAIL — fałszywe tezy w ustaleniach 1 i 2 oraz niedomknięte K1 (ustalenia 5). Potrzebna runda 2 z tym samym ID; defenseNeeded=true.
- Nie integrować, nie pushować, nie tworzyć PR. DEPLOY/PUSH: NIE WYKONANO.
