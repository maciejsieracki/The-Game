# 14-operator-r2: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Analiza bez zmiany zależności na wip: który package.json/lock, czy zgłoszenia dotyczą serwera deweloperskiego czy wydawanej aplikacji, próba vite 8 / esbuild >0.24.2 na gałęzi roboczej bez scalania, wariant najmniejszy (vite 6.4.6), rekomendacja A/B/C.
ZMIANY/COMMIT: allowlista = katalog runu. Ten commit zawiera wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/14-operator-r2.md`. Zmiany package.json/lock z prób nie wchodzą do commita (cofnięte z kopii w r1, `git status` worktree czysty poza tym plikiem). Plik `10-operator-r1.md` pozostaje bez zmian jako historia rundy 1. Web (gra/) tylko odczyt.
BAZA: ae7cf251dc (gałąź claude-wip/d5-vite-analiza, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza).

Zakres tej rundy: poprawki pozycji 1-7 z ustaleń Final Control rundy 1 (K1, K2, K3, K4 oraz limit rund). Sekcje poniżej są kompletne i zastępują odpowiednie sekcje `10-operator-r1.md`.

## K1: który manifest ma zależności

| Plik | vite | esbuild | Uwagi |
|---|---|---|---|
| src-tauri/frontend-v2/package.json:70,73 | 5.4.21 (devDep, dokładna wersja) | 0.21.5 (devDep, dokładna) | przedmiot zgłoszeń; lock: node_modules/vite 5.4.21, node_modules/esbuild 0.21.5 |
| gra/package.json:18,24 | ^5.4.10 → 5.4.21 | ^0.28.2 → 0.28.2 | web; w lock zagnieżdżony vite/node_modules/esbuild 0.21.5 (podatny). Nie zmieniano (granica gra/). |
| gra-robocza/konfigiKopiaMaster/package.json (`vite: ^5.4.10`, brak esbuild jako bezpośredniej zależności) | ^5.4.10 → 5.4.21 (lock: node_modules/vite 5.4.21, node_modules/esbuild 0.21.5) | pośrednio 0.21.5 | kopia robocza w repo, poza zakresem zmiany; ten sam profil dev-only co frontend-v2. Tylko odczyt. |

Tauri (src-tauri/tauri.conf.json:7-16): beforeDevCommand/beforeBuildCommand uruchamiają frontend-v2; frontendDist = `frontend-v2/dist`.

## K2: audyt i zakres

`npm audit --json` (bez `audit fix`), przed zmianą:
- frontend-v2: total 3 (critical 1, moderate 1, high 1).
  - vite 5.4.21 (range <=6.4.5), critical. Zgłoszenia: GHSA-p4f5-76q4-ffq7 (critical, "Network-exposed development server permits RCE"), GHSA-4w7w-66w2-5vf9 (path traversal w optimized deps .map), GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm (wszystkie trzy launch-editor), GHSA-9jrq-w75r-8gcw (cross-origin script przez custom middleware), GHSA-rq7h-c2jc-7f22 (server.fs.allow), GHSA-fx2h-pf6j-xcff (server.fs.deny, Windows).
  - esbuild 0.21.5 (range <=0.24.2), moderate: GHSA-67mh-4wv8-2f99 ("any website can send requests to the development server and read the response").
  - high: parse5 8.0.1 przez jsdom 29.1.1 (devDep harnessów). Poza zakresem tematu; występuje przed zmianą i po każdym wariancie.
- gra/: critical 1 (vite), moderate 1 (esbuild, zagnieżdżony 0.21.5), high 5 (w tym parse5). Poza zakresem.

Co dotyczy czego (wniosek dotyczący zakresu, poprawiony):
- Wszystkie zgłoszenia vite i esbuild dotyczą serwera deweloperskiego (`vite`, `vite dev`, `npm run dev`, `--host`) lub narzędzi dev (launch-editor, middleware dev, odczyt odpowiedzi serwera dev). Żadne z nich nie opisuje kodu wydawanej aplikacji.
- Wydawana aplikacja to `frontend-v2/dist` (Tauri frontendDist). Vite i esbuild są devDependencies. Build (`vite build`) używa ich jako narzędzi.
- Zawartość `dist` (zmierzone, katalogi `<scratchpad>/k-r1/dist-base`, `dist-A`, `dist-B`): `dist` NIE zawiera kodu klienta dev vite: `@vite/client` = 0 trafień, `import.meta.hot` = 0 trafień we wszystkich trzech buildach.
- `dist` ZAWIERA helper preloadu dynamicznych importów, generowany przez `vite build` (nie przez dev-server): funkcja z `modulepreload`, zdarzeniem `vite:preloadError`, argumentem `__vite__mapDeps([...])` (6 wystąpień `__vite__mapDeps` w każdym buildzie) oraz `import.meta.url`. Ten sam wzorzec obecny w buildzie vite 5.4.21, vite 6.4.6 i vite 8.4.6. Kod ten nie jest objęty zgłoszeniami audytu.
- Ekspozycja: dev server bindowany na 127.0.0.1 (vite.config.ts: server.host). Wektory z `--host 0.0.0.0` lub z sieci zdalnej są realne tylko wtedy, gdy ktoś tak uruchomi serwer. Ryzyko dotyczy stacji deweloperskiej, nie gry u gracza.
- gra/ i gra-robocza/konfigiKopiaMaster/ mają ten sam profil dev-only (vite 5 + zagnieżdżony/bezpośredni esbuild 0.21.5). Nie są w zakresie zmiany tego tematu.

## K3: próba na gałęzi roboczej (bez scalania, bez commita zmian zależności)

Środowisko: Node v22.24.0, npm 10.9.9. `npm ci` w src-tauri/frontend-v2 (własny worktree). Nie uruchamiano `npm run build` ani `npm run dev` w gra/. Nie uruchamiano natywnej aplikacji Tauri. Cargo nie był potrzebny (zmiany tylko frontend), więc nie utworzono CARGO_TARGET_DIR.

### PRZED (baza ae7cf251dc, vite 5.4.21 / esbuild 0.21.5)
- `npm run typecheck`: exit 0.
- `npm run check`: exit 0 (verify-port-completeness: src=299 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1).
- `npm run test:i18n`: exit 0.
- `node --test tools/*.test.mjs`: tests 207, pass 202, fail 0, skipped 5.
- `vite build` do katalogu poza repo: exit 0; 59 plików.
- `npm run harness:i18n`: exit 0.
- `npm run harness:newgame`: exit 0; `run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- Dev server: HTTP 200.

### Główny harness z pinem (pozycja 1 FC) — dla bazy i wariantów
Pin: `git archive edb8fb56 gra/src gra/data`, rozpakowany do `<scratchpad>/k-r1/pin`. Komenda w `src-tauri/frontend-v2` po `npm ci`/`npm install` danego wariantu:
`node tools/dom-harness/run.mjs --pin-dir <scratchpad>/k-r1/pin`

| Wariant | exit | wynik | zestaw różnic |
|---|---|---|---|
| baza (vite 5.4.21 / esbuild 0.21.5) | 1 | `pin=edb8fb56 modułów=15 przypadków=3861 różnic=6 kolizji_kategorii=0 jsdomErrors=0` | minimapHud 2, mapLoadingOverlay (formatCaughtError) 2, saveLoadDialog 2 |
| A (vite 6.4.6 / esbuild 0.25.12) | 1 | jak wyżej, `różnic=6` | ten sam zestaw |
| B (vite 8.4.6 / esbuild 0.28.2) | 1 | jak wyżej, `różnic=6` | ten sam zestaw |

Logi: `<scratchpad>/k-r1/harness-base.log`, `harness-A.log`, `harness-B.log`. Wniosek: 6 różnic harnessa z pinem istnieje już na bazie ae7cf251dc i nie zmienia się przez wariant A ani B. Exit 1 to stan bazy, nie regresja tematu. Harness dokumentuje tu istniejące rozjazdy kodu względem pinu; nie jest bramką zaliczoną przez bazę.

### PO, wariant B: vite 8.4.6 + esbuild 0.28.2 (cel `npm audit fix --force`)
- `npm install -D --save-exact vite@8.4.6 esbuild@0.28.2`: added 10, removed 5, changed 5. Zmiana lock: 1118 linii, package.json: 4 linie. Wszystko cofnięte z kopii.
- typecheck: exit 0. check: exit 0. test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5.
- vite build do katalogu poza repo: exit 0; 60 plików. Nowy komunikat rolldown: "Some chunks are larger than 500 kB after minification" (baza tego ostrzeżenia nie miała). Nazwy chunków zmienione (rolldown zamiast rollup).
- harness:i18n: exit 0. harness:newgame: exit 0, `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0` (jak baza).
- Dev server: HTTP 200.
- npm audit po: total 1 (high parse5 przez jsdom, poza zakresem). vite i esbuild: 0 zgłoszeń.

Target i składnia (pozycja 3 FC): `src-tauri/frontend-v2/vite.config.ts:15` ustawia `build.target: 'es2020'` (bez zmian w wariantach A i B; `git diff` pliku pusty). Zbudowane bundle w katalogach poza repo parsowano parserem acorn 8 (`ecmaVersion: 2020`, `sourceType: module`), skrypt `<scratchpad>/k-r1/tools/es-check.mjs`:
- baza: 9 plików `.js` w `assets/`, niesparsowane=0 przy ES2020;
- A (vite 6.4.6): 9 plików, niesparsowane=0 przy ES2020;
- B (vite 8.4.6): 10 plików, niesparsowane=0 przy ES2020.
Grep po `??=`, `||=`, `&&=`, `static {` i separatorach liczb (`1_000`) w `dist-B` nie dał trafień.
Ograniczenia: sprawdzono wyłącznie składnię ES2020, nie API przeglądarki/webview (nowe metody wbudowane). Zachowania webview w natywnej aplikacji nie uruchamiano (poza zakresem zlecenia; brak weryfikacji webview).
Node: vite 8 wymaga `^20.19.0 || >=22.12.0` (`npm view vite@8.4.6 engines`); CI używa node 22, lokalnie 22.24 spełnia wymóg. Wariant B zmienia wymóg Node dla każdego dewelopera i CI, który używa niższej wersji. Vite 6.4.6 wymaga `^18.0.0 || ^20.0.0 || >=22.0.0`.

### Wariant B: co pęka bez podniesienia esbuild (pozycja 4 FC)
Próba w kopii poza worktree (`<scratchpad>/k-r2/eres/`), na lockfile bazowym: `npm install -D --save-exact --package-lock-only --ignore-scripts vite@8.4.6` (esbuild zostawiony na 0.21.5). Wynik: **ERESOLVE**, `npm error Could not resolve dependency: peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.6`, konflikt z `dev esbuild@"0.21.5" from the root project`; npm exit 1. Wniosek: wariant B musi jednocześnie podnieść esbuild (do 0.27.x lub 0.28.x); samo `vite@8.4.6` nie instaluje się. Pełny wariant B podnosi oba pakiety (opisany wyżej).

### Wariant A: vite 6.4.6 + esbuild 0.25.12 (wariant najmniejszy, pozycja 6 FC) — ZMIERZONE
Pomiary z r1 (logi w `<scratchpad>/vite-trial6/`: install.log, typecheck.log, check.log, i18n.log, nodetest.log, build.log, harness-newgame.log, dev.log; wyniki w sekcji wyżej):
- `npm install -D --save-exact vite@6.4.6 esbuild@0.25.12`: instalacja OK; vite 6.4.6, esbuild 0.25.12 (top-level).
- typecheck: exit 0. check: exit 0. test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5 (ta sama liczba testów).
- vite build do katalogu poza repo: exit 0; 9 plików `.js` w `assets/`.
- harness:newgame: exit 0, `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- Główny harness z pinem: exit 1, `różnic=6` (ten sam zestaw co baza).
- Dev server: HTTP 200.
- npm audit po: total 1 (high parse5, poza zakresem). vite i esbuild: 0 zgłoszeń.
Pomiary czasów są orientacyjne (4 rdzenie współdzielone z innymi tematami); stabilne są exit, liczby testów i liczby rozjazdów harnessa.

## K4: rekomendacja i warianty

- Wariant A (vite 6.4.6 + esbuild 0.25.12): najmniejszy skok. Usuwa critical (vite) i moderate (esbuild) z audytu; wszystkie zmierzone bramki przechodzą; wymagania Node 18+. Koszt: major vite 5→6. Zgodnie z ZADANIA-DZIALOW (poz. 133/139: "major → najpierw zgłoś") wymaga decyzji właściciela.
- Wariant B (vite 8.4.6 + esbuild 0.28.2): cel `npm audit fix --force`. Usuwa te same zgłoszenia i przechodzi bramki. Koszt: dwa majory (vite 5→8, esbuild 0.21→0.28), wymóg Node `^20.19.0 || >=22.12.0`, nowy bundler rolldown z innym układem chunków i ostrzeżeniem o rozmiarze, lock ~1100 linii zmian. Wyższe ryzyko dla dalszego rozwoju; wymaga też podniesienia esbuild (ERESOLVE, pozycja 4).
- Wariant C (zostać przy vite 5.4.21 / esbuild 0.21.5, ryzyko zaakceptowane): brak poprawki w linii 5.x. Zgłoszenia dotyczą dev-servera. Mitygacja: nie uruchamiać `vite --host` poza localhost, nie używać dev servera w sieci współdzielonej. Dług zostaje.

Rekomendacja Operatora: wariant A jako minimalna poprawka bezpieczeństwa, pod warunkiem akceptacji majora vite 6 przez właściciela. Wariant B tylko wtedy, gdy właściciel chce od razu przejść na najnowszą linię i akceptuje wymóg Node. Dla gra/ i gra-robocza/konfigiKopiaMaster/ (vite 5 + esbuild 0.21.5) ten sam wybór wymaga osobnej decyzji i osobnego tematu; nie wykonywano zmian w tych katalogach.

Pytanie do właściciela (DECYZJA, poza tym tematem): czy wybrać wariant A, B czy C, oraz czy dotyczy to także gra/ i gra-robocza/konfigiKopiaMaster/. Decyzja nie blokuje tego raportu, który jest kompletny.

## Limit rund (pozycja 7 FC) — DO DECYZJI CZŁOWIEKA/ORKIESTRATORA

Nie rozstrzygam tego w raporcie. Dowody w katalogu runu są sprzeczne: `00-dispatch.md` ma `RUNDA: 1/5`, szablon kontraktu w CLAUDE.md ma format `<nr>/<5`, a zlecenie rundy 2 podaje `Runda 2/10`. Limit 5 wynika z dowodów w repo; wartość 10 pochodzi wyłącznie z treści zlecenia. Ta rozbieżność wymaga decyzji właściciela lub orkiestratora. Operator nie zmienia limitu i nie zmienia 00-dispatch.md.

## Pliki wejściowe i dowody

- src-tauri/frontend-v2/package.json:70,73 (vite 5.4.21, esbuild 0.21.5)
- src-tauri/frontend-v2/vite.config.ts:15 (build.target es2020), server.host 127.0.0.1, port 1420
- src-tauri/tauri.conf.json:7-16 (beforeDev/BuildCommand, frontendDist)
- gra/package.json:18,24; gra/package-lock.json (vite/node_modules/esbuild 0.21.5)
- gra-robocza/konfigiKopiaMaster/package.json (vite ^5.4.10); gra-robocza/konfigiKopiaMaster/package-lock.json (node_modules/vite 5.4.21, node_modules/esbuild 0.21.5)
- Logi i artefakty (poza repo): `<scratchpad>/vite-before/`, `<scratchpad>/vite-trial8/`, `<scratchpad>/vite-trial6/`, `<scratchpad>/k-r1/` (harness-*.log, dist-*/, tools/es-check.mjs), `<scratchpad>/k-r2/eres/` (ERESOLVE); audyt: `<scratchpad>/audit-fe2.json`, `<scratchpad>/audit-gra.json`

## BLOKADY

Brak blokad technicznych. Decyzje poza tematem: wybór wariantu A/B/C i zakres gra/ (właściciel); limit rund 5 czy 10 (człowiek/orkiestrator).

RUNDY: 2/10 wg zlecenia rundy (dowody w repo wskazują limit 5; do decyzji, patrz wyżej). Zużyte: 2.
NASTĘPNY KROK: Decyzja właściciela/orkiestratora: wariant A, B albo C; czy osobny temat dla gra/ i gra-robocza/konfigiKopiaMaster/; limit rund. Bez merge, bez push i bez zmiany package.json w wip w tym temacie.
DEPLOY/PUSH: NIE WYKONANO
