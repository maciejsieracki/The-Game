# 18-operator-r3: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Analiza bez zmiany zależności na wip: który package.json/lock, czy zgłoszenia dotyczą serwera deweloperskiego czy wydawanej aplikacji, próba vite 8 / esbuild >0.24.2 na gałęzi roboczej bez scalania, wariant najmniejszy (vite 6.4.6), rekomendacja A/B/C. Ta runda (r3) wykonuje poprawki 1-5 z ustaleń Final Control r2 (17-final-control-r2.md). Raport r3 zastępuje 14-operator-r2.md; pliki 10, 12, 14, 16 pozostają jako historia.
ZMIANY/COMMIT: allowlista = katalog runu. Commit tej rundy zawiera wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/18-operator-r3.md`. Zmiany package.json/lock z prób nie wchodzą do commita (cofnięte z kopii w r1; `git status` worktree przed zapisem czysty poza plikami FC i runu). Web (gra/) tylko odczyt. Historia zmian w tym katalogu: commit `2cecd57edc` (obrona r1) zmienił `10-operator-r1.md` (22 zmiany, 2 usunięcia, wg `git show --stat`), więc plik ten NIE jest bez zmian; wnioski r1 (zakres dev-only, brak zmian zależności) nie zostały odwrócone. Commit `3f92818613` (raport r2) i `b6ab342b70` (obrona r2) dodały pliki r2.
BAZA: ae7cf251dcc915704d5b2cd005c0d35697b85b19 (gałąź claude-wip/d5-vite-analiza, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza). HEAD przed r3: b6ab342b70374c23024b5f86da56fe0ab745a580.

Zakres tej rundy: poprawki 1-5 z 17-final-control-r2.md. Zarzut 2 (parser ES2020) był oddalony przez FC bez poprawki; zarzut 3 (limit rund) jest decyzją człowieka i nie jest tu rozstrzygany. Sekcje K1-K4 poniżej są kompletne i zastępują odpowiednie sekcje 14-operator-r2.md.

## K1: który manifest ma zależności

| Plik | vite | esbuild | Uwagi |
|---|---|---|---|
| src-tauri/frontend-v2/package.json:70,73 | 5.4.21 (devDep, dokładna wersja) | 0.21.5 (devDep, dokładna) | przedmiot zgłoszeń; lock: node_modules/vite 5.4.21, node_modules/esbuild 0.21.5 |
| gra/package.json:18,24 | ^5.4.10 → 5.4.21 | ^0.28.2 → 0.28.2 | web; w lock zagnieżdżony vite/node_modules/esbuild 0.21.5 (podatny). Nie zmieniano (granica gra/). |
| gra-robocza/konfigiKopiaMaster/package.json | vite ^5.4.10 → 5.4.21 | pośrednio 0.21.5 (brak bezpośredniej zależności) | kopia robocza, poza zakresem zmiany; profil dev-only jak frontend-v2. Tylko odczyt. |

Tauri (src-tauri/tauri.conf.json:7-16): beforeDevCommand/beforeBuildCommand uruchamiają frontend-v2; frontendDist = `frontend-v2/dist`.

## K2: audyt i zakres

`npm audit --package-lock-only --json` (bez `audit fix`), przed zmianą, frontend-v2: total 3 (critical 1, moderate 1, high 1).
- vite 5.4.21 (zakres <=6.4.5), critical. Zgłoszenia (9): GHSA-p4f5-76q4-ffq7 (critical, "Network-exposed development server permits RCE"), GHSA-4w7w-66w2-5vf9 (path traversal w optimized deps .map), cztery zgłoszenia launch-editor: GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm; GHSA-9jrq-w75r-8gcw (cross-origin script przez custom middleware), GHSA-rq7h-c2jc-7f22 (server.fs.allow), GHSA-fx2h-pf6j-xcff (server.fs.deny, Windows).
- esbuild 0.21.5 (zakres <=0.24.2), moderate: GHSA-67mh-4wv8-2f99 ("any website can send requests to the development server and read the response").
- high: parse5 przez jsdom 29.1.1 (devDep harnessów), GHSA-wp8c-jm64-5g84, zakres 7.0.0-8.1.0 (wg audytu). Poza zakresem tematu; występuje przed zmianą i po każdym wariancie.
- gra/ (dla porównania): critical 1 (vite), moderate 1 (esbuild, zagnieżdżony 0.21.5), high 5 (w tym parse5). Poza zakresem.

Co dotyczy czego:
- Wszystkie zgłoszenia vite i esbuild dotyczą serwera deweloperskiego (`vite`, `vite dev`, `npm run dev`, `--host`) lub narzędzi dev (launch-editor, middleware dev, odczyt odpowiedzi serwera dev). Żadne z nich nie opisuje kodu wydawanej aplikacji. Wniosek analityczny oparty na tych zgłoszeniach i na pomiarach poniżej.
- Wydawana aplikacja to `frontend-v2/dist` (Tauri frontendDist). Vite i esbuild są devDependencies; `vite build` używa ich jako narzędzi.
- Zawartość `dist` (zmierzone, katalogi poza repo: `k-r1/dist-base`, `dist-A`, `dist-B`): `@vite/client` = 0 trafień, `import.meta.hot` = 0 trafień we wszystkich trzech buildach.
- `dist` zawiera helper preloadu dynamicznych importów generowany przez `vite build` (nie przez dev-server): `__vite__mapDeps` (6 wystąpień w każdym buildzie), zdarzenie `vite:preloadError`, `modulepreload`. Ten sam wzorzec w buildach vite 5.4.21, 6.4.6 i 8.4.6. Kod ten nie jest objęty zgłoszeniami audytu.
- Ekspozycja: dev server bindowany na 127.0.0.1 (vite.config.ts: server.host). Wektory z `--host 0.0.0.0` lub z sieci są realne tylko, gdy ktoś tak uruchomi serwer. Ryzyko dotyczy stacji deweloperskiej, nie gry u gracza.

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
- Dev server: start zmierzony w r3 (vite 5.4.21, `./node_modules/.bin/vite --host 127.0.0.1 --port 1420 --strictPort`, log: `18-dev-server-base-r3.txt`). Kody HTTP nie były zalogowane w r3; zalogowane w r4 w tym samym pliku, sekcja „Pomiar uzupełniający r4”: `GET /` = 200, `GET /src/main.ts` = 200.

### Główny harness z pinem — dla bazy i wariantów
Pin: `git archive edb8fb56 gra/src gra/data`, rozpakowany do `<scratchpad>/k-r1/pin`. Komenda w `src-tauri/frontend-v2` po `npm ci`/`npm install` danego wariantu: `node tools/dom-harness/run.mjs --pin-dir <scratchpad>/k-r1/pin`.

| Wariant | exit | wynik | zestaw różnic |
|---|---|---|---|
| baza (vite 5.4.21 / esbuild 0.21.5) | 1 | `pin=edb8fb56 modułów=15 przypadków=3861 różnic=6 kolizji_kategorii=0 jsdomErrors=0` | minimapHud 2, mapLoadingOverlay (formatCaughtError) 2, saveLoadDialog 2 |
| A (vite 6.4.6 / esbuild 0.25.12) | 1 | jak wyżej, `różnic=6` | ten sam zestaw |
| B (vite 8.4.6 / esbuild 0.28.2) | 1 | jak wyżej, `różnic=6` | ten sam zestaw |

Wniosek: 6 różnic harnessa z pinem istnieje już na bazie ae7cf251dc i nie zmienia się przez wariant A ani B. Exit 1 to stan bazy, nie regresja tematu. (Warianty A i B: pomiar z r1, logi `k-r1/harness-A.log`, `harness-B.log`; w r2/FC nie powtarzano.)

### PO, wariant B: vite 8.4.6 + esbuild 0.28.2 (cel `npm audit fix --force`)
- `npm install -D --save-exact vite@8.4.6 esbuild@0.28.2`: added 10, removed 5, changed 5. Zmiana lock: 1118 linii, package.json: 4 linie. Wszystko cofnięte z kopii.
- typecheck: exit 0. check: exit 0. test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5.
- vite build do katalogu poza repo: exit 0; 60 plików. Nowy komunikat rolldown: "Some chunks are larger than 500 kB after minification" (baza tego ostrzeżenia nie miała). Nazwy chunków zmienione (rolldown zamiast rollup).
- harness:i18n: exit 0. harness:newgame: exit 0, `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- Dev server (wariant B, vite 8.4.6): HTTP 200 — ZMIERZONE w obronie r5 (zarzut 2): `GET /` = 200, `GET /src/main.ts` = 200; surowe wyjście i log serwera w `28-dev-server-B-r5.txt`. Pomiar w kopii poza worktree, po `npm install -D --save-exact vite@8.4.6 esbuild@0.28.2` w kopii; worktree bez zmian.
- npm audit po: total 1 (high parse5 przez jsdom, poza zakresem). vite i esbuild: 0 zgłoszeń.

### Minimalne wymagania przeglądarek i webview (poprawka 1 FC)

Cel buildu: `src-tauri/frontend-v2/vite.config.ts:15` ustawia `build.target: 'es2020'`. Plik nie zmienił się w wariantach A i B (`git diff` pusty).

Wartości domyślne Vite (źródło: tarballe npm `vite@6.4.6` i `vite@8.4.6`, rozpakowane poza repo bez uruchamiania skryptów; FC zweryfikował te same linie):

| Wariant | Wartość domyślna Vite (bez override) | Stan projektu | Minimum przeglądarek dla faktycznego targetu |
|---|---|---|---|
| baza (vite 5.4.21) | nie sprawdzono w tej rundzie | `build.target: 'es2020'` | NIEZBADANE |
| A (vite 6.4.6) | `target: "modules"` → `es2020, edge88, firefox78, chrome87, safari14` (`vite-6.4.6/package/dist/node/constants.js:57-62`) | override `es2020` (`vite.config.ts:15`) nadpisuje tę listę | mapowanie es2020 → wersje przeglądarek: chrome 80, edge 80, firefox 80, safari 14.1, ios 14.5 (ZMIERZONE w obronie r4, `19-es2020-mapowanie.txt`; źródło: MDN; rozbieżność z babel (chrome 91 dla ?.) nierozstrzygnięta); minimum webview: DECISION_REQUIRED (patrz K3 niżej) |
| B (vite 8.4.6) | `target: "baseline-widely-available"` → `chrome111, edge111, firefox114, safari16.4, ios16.4` (`vite-8.4.6/package/dist/node/chunks/node.js:12464-12470`, domyślne ustawienie w node.js:35934) | override `es2020` (`vite.config.ts:15`) nadpisuje wartość domyślną | mapowanie es2020 → wersje przeglądarek: chrome 80, edge 80, firefox 80, safari 14.1, ios 14.5 (ZMIERZONE w obronie r4, `19-es2020-mapowanie.txt`; źródło: MDN; rozbieżność z babel (chrome 91 dla ?.) nierozstrzygnięta); minimum webview: DECISION_REQUIRED (patrz K3 niżej) |

Oznaczenia wprost:
- Mapowanie `es2020` na wersje przeglądarek: ZMIERZONE w obronie r4 (źródło: MDN; rozbieżność z babel (chrome 91 dla ?.) nierozstrzygnięta). Źródło: `@mdn/browser-compat-data` 6.1.0 (wersja przypięta), skrypt `19-es2020-mapowanie.mjs`, wynik `19-es2020-mapowanie.txt`. Cechy ES2020 przepisywane przez esbuild: `??`, `?.`, `import()`, `import.meta`, `export * as ns`, BigInt. Maksimum: chrome 80, edge 80, firefox 80, safari 14.1, safari iOS 14.5 (cecha ograniczająca: `export * as ns`, Firefox 80 i Safari 14.1). Dane babel `@babel/compat-data` 7.26.8 dają dla `?.` wyższe progi (chrome 91, z powodem błędu V8 przy spread w `?.`), co nie zmienia cechy ograniczającej dla Firefox/Safari; wynik MDN jest używany roboczo, a rozbieżność dla `?.` pozostaje nierozstrzygnięta (wpływa tylko na Chrome/Edge 80-90).
- Webview Tauri (WebKitGTK na Linux, WebView2 na Windows, WKWebView na macOS): minimum NIEZMIERZONE, DECISION_REQUIRED. Dokumentacja Tauri (v2.app) jest nieosiągalna z sesji (błąd DNS `getaddrinfo ENOTFOUND v2.tauri.app`; wymaga dopuszczenia hosta w ustawieniach sesji). Lokalne źródła (crates `tauri-2.11.5`, `wry-0.55.1` w rejestrze cargo) podają tylko: WebKit2GTK 2.40+ dla opcjonalnej funkcji `linux-body` (`wry-0.55.1/src/lib.rs:314`) oraz wymagania WebView2 dla pojedynczych API (np. 86.0.616.0, 92.0.902.0, 101.0.1210.39), a nie minimum bazowe. Minimum bazowe nie wynika z repo ani z lokalnych źródeł; natywnej aplikacji nie uruchamiano (zakaz zlecenia).
- Status K3 w tej części: CZĘŚCIOWO. Mapowanie `es2020` zmierzone (MDN); minimum webview Tauri: DECISION_REQUIRED (nie spełnione, nie zgadywane).
- Co wynika z tabeli: gdyby override `build.target` usunięto, domyślne cele to A → chrome87 / edge88 / firefox78 / safari14; B → chrome111 / edge111 / firefox114 / safari16.4 / ios16.4. Jest to różnica minimów przeglądarek, którą właściciel powinien znać przy wyborze A lub B. Nie jest to zalecenie zmiany targetu.

### Składnia ES2020 (zmierzona, nie API)

Skrypt `16-es-check.mjs` i log `16-es-check.txt` w katalogu runu (acorn 8.19.2, `ecmaVersion 2020`, `sourceType module`), na bundlach poza repo:
- baza: 9 plików `.js` w `assets/`, niesparsowane 0;
- A (vite 6.4.6): 9 plików, niesparsowane 0;
- B (vite 8.4.6): 10 plików, niesparsowane 0.
- Kontrola ujemna 1: baza przy ecmaVersion 2019 → niesparsowane 8 z 9.
- Kontrola ujemna 2: `a ??= 1` przy ES2020 → `Unexpected token (1:11)`.
Ograniczenie: sprawdzono wyłącznie składnię ES2020, nie nowe metody wbudowane w przeglądarce/webview.

### Wymagany Node

- vite 8.4.6: `^20.19.0 || >=22.12.0` (`npm view vite@8.4.6 engines`). CI używa Node 22; lokalnie 22.24 spełnia wymóg. Wariant B zmienia wymóg Node dla każdego dewelopera i CI na niższej wersji.
- vite 6.4.6: `^18.0.0 || ^20.0.0 || >=22.0.0`.

### Wariant B: co pęka bez podniesienia esbuild

Próba w kopii poza worktree, na lockfile bazowym: `npm install -D --save-exact --package-lock-only --ignore-scripts vite@8.4.6` (esbuild zostawiony na 0.21.5). Wynik: **ERESOLVE**, `Could not resolve dependency: peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.6`, konflikt z `dev esbuild@"0.21.5" from the root project`; npm exit 1. Wariant B musi jednocześnie podnieść esbuild (do 0.27.x lub 0.28.x); samo `vite@8.4.6` nie instaluje się.

### Wariant A: vite 6.4.6 + esbuild 0.25.12 (wariant najmniejszy) — ZMIERZONE
Pomiary z r1 (logi `vite-trial6/`), potwierdzone w r2:
- `npm install -D --save-exact vite@6.4.6 esbuild@0.25.12`: instalacja OK.
- typecheck: exit 0. check: exit 0. test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5.
- vite build do katalogu poza repo: exit 0; 9 plików `.js` w `assets/`.
- harness:newgame: exit 0, `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- Główny harness z pinem: exit 1, `różnic=6` (ten sam zestaw co baza).
- Dev server (wariant A, vite 6.4.6): NIEZWERYFIKOWANE w r3 i r5 (wynik z r1, log `vite-trial6/` poza repo; w obronie r5 zmierzono tylko wariant B). LUKA, jawnie zostawiona: pomiar `GET /` i `GET /src/main.ts` dla A do powtórzenia, jeśli właściciel wybierze A.
- npm audit po: total 1 (high parse5, poza zakresem). vite i esbuild: 0 zgłoszeń.
Czasy są orientacyjne (4 rdzenie współdzielone z innymi tematami); stabilne są exit, liczby testów i liczby rozjazdów harnessa.

## K4: rekomendacja i warianty

- K3 — część przeglądarek/webview (stan po obronie r4): (a) mapowanie `build.target: 'es2020'` na wersje przeglądarek ZMIERZONE (chrome 80, edge 80, firefox 80, safari 14.1, ios 14.5; `19-es2020-mapowanie.txt`; źródło: MDN; rozbieżność z babel (chrome 91 dla ?.) nierozstrzygnięta); (b) minimum webview Tauri na Linux/Windows/macOS: DECISION_REQUIRED, nie spełnione. Dokumentacja Tauri nieosiągalna z sesji (DNS), lokalne źródła nie podają minimum bazowego (patrz K3 wyżej); natywnej aplikacji nie uruchamiano. Wpływ na wybór wariantu: override `es2020` jest identyczny w A i B (`vite.config.ts:15`), więc faktyczny cel buildu, a z nim minimum przeglądarek dla wynikowego kodu, nie różni się między A i B; różnica minimów (tabela) dotyczy tylko scenariusza usunięcia override. Wybór A/B/C nie zależy więc od tej części, ale wymaga jej zmierzenia przed wdrożeniem, a rekomendacja poniżej jest podana z zastrzeżeniem.
- Wariant A (vite 6.4.6 + esbuild 0.25.12): najmniejszy skok. Usuwa critical (vite) i moderate (esbuild) z audytu; zmierzone bramki przechodzą; Node 18+. Koszt: major vite 5→6. Wg ZADANIA-DZIALOW (poz. 133/139: "major → najpierw zgłoś") wymaga decyzji właściciela.
- Wariant B (vite 8.4.6 + esbuild 0.28.2): cel `npm audit fix --force`. Usuwa te same zgłoszenia i przechodzi bramki. Koszt: dwa majory (vite 5→8, esbuild 0.21→0.28), Node `^20.19.0 || >=22.12.0`, nowy bundler rolldown z innym układem chunków i ostrzeżeniem o rozmiarze, lock ~1100 linii zmian, wymóg podniesienia esbuild (ERESOLVE). Wyższe ryzyko dla dalszego rozwoju.
- Wariant C (zostać przy vite 5.4.21 / esbuild 0.21.5, ryzyko zaakceptowane): brak poprawki w linii 5.x. Zgłoszenia dotyczą dev-servera. Mitygacja: nie uruchamiać `vite --host` poza localhost, nie używać dev servera w sieci współdzielonej. Dług zostaje.

Rekomendacja Operatora: wariant A jako minimalna poprawka bezpieczeństwa, pod warunkiem akceptacji majora vite 6 przez właściciela. Wariant B tylko, gdy właściciel chce od razu najnowszej linii i akceptuje wymóg Node. Dla gra/ i gra-robocza/konfigiKopiaMaster/ (vite 5 + esbuild 0.21.5) ten sam wybór wymaga osobnej decyzji i osobnego tematu; zmian w tych katalogach nie wykonywano.

Pytanie do właściciela (decyzja poza tym tematem): czy wybrać wariant A, B czy C; czy dotyczy to także gra/ i gra-robocza/konfigiKopiaMaster/.

## Limit rund (zarzut 3 FC) — DO DECYZJI CZŁOWIEKA/ORKIESTRATORA

Dowody są sprzeczne: `00-dispatch.md` ma `RUNDA: 1/5` i zdanie "Po 5 rundach LIMIT-5-EXCEEDED"; szablon w CLAUDE.md ma format `<nr>/<5`; zlecenie rundy 3 podaje `Runda 3/10`. Operator nie wybiera limitu i nie zmienia 00-dispatch.md. Do czasu decyzji pole RUNDY podaje oba wyniki.

## Pliki wejściowe i dowody

- src-tauri/frontend-v2/package.json:70,73 (vite 5.4.21, esbuild 0.21.5)
- src-tauri/frontend-v2/vite.config.ts:15 (build.target es2020), server.host 127.0.0.1, port 1420
- src-tauri/tauri.conf.json:7-16 (beforeDev/BuildCommand, frontendDist)
- gra/package.json:18,24; gra/package-lock.json (vite/node_modules/esbuild 0.21.5)
- gra-robocza/konfigiKopiaMaster/package.json (vite ^5.4.10); package-lock.json (node_modules/vite 5.4.21, node_modules/esbuild 0.21.5)
- Dowody w katalogu runu: `16-es-check.mjs`, `16-es-check.txt`, `16-obrona-r2.md` (tabela minimów, źródło `constants.js:57-62`, `node.js:12464-12470`).
- Ślad wejść FC r2: `17-final-control-r2.md` jest w katalogu runu na gałęzi roboczej (dopisany osobnym commitem `04cc9c47d8`, po raporcie operatora r3 `856c23d842`; wcześniej był tylko untracked). Pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md`, `19-evaluator-r3.md` istnieją tylko jako untracked w głównym checkoutcie `/home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/`; nie są powołane w tym raporcie i nie zostały zacommitowane w tej rundzie.
- Dowód dev servera base (r3): `18-dev-server-base-r3.txt` w katalogu runu (VITE v5.4.21 ready, port 1420; `GET /` i `GET /src/main.ts` = HTTP 200).
- Logi poza repo: `<scratchpad>/k-r1/` (harness-*.log, dist-*/), `<scratchpad>/k-r2/eres/` (ERESOLVE), `<scratchpad>/k-r2/vt/` (tarballe vite 6.4.6 i 8.4.6), `<scratchpad>/vite-trial6/`, `<scratchpad>/vite-trial8/`.

## Zmiany względem r2 (poprawki FC r2)

1. K3: dodana tabela minimów przeglądarek (A, B, wartości domyślne Vite i efekt override `es2020`) oraz jawne oznaczenia "mapowanie es2020 → wersje przeglądarek: NIEZBADANE; webview Tauri: NIEZBADANE".
2. ZMIANY/COMMIT: usunięte zdanie "Plik 10-operator-r1.md pozostaje bez zmian"; wpisany fakt: commit `2cecd57edc` zmienił `10-operator-r1.md` (22 zmiany, 2 usunięcia).
3. K2: "wszystkie trzy launch-editor" zastąpione przez cztery zgłoszenia (GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm).
4. K2: parse5 — dodany ID GHSA-wp8c-jm64-5g84 i zakres 7.0.0-8.1.0 zamiast niezweryfikowanej wersji 8.0.1.
5. Zarzut 3 (limit rund) pozostaje DO DECYZJI; zarzut 2 (parser ES2020) oddalony przez FC, bez zmian w tej rundzie.

## BLOKADY

Brak blokad technicznych. Decyzje poza tematem: wybór wariantu A/B/C i zakres gra/ oraz gra-robocza/konfigiKopiaMaster/ (właściciel); limit rund 5 czy 10 (człowiek/orkiestrator). Luki pomiarowe jawnie niezbadane: mapowanie es2020 → przeglądarki; webview Tauri.

RUNDY: 3/10 wg zlecenia rundy; 3/5 wg 00-dispatch.md i CLAUDE.md. Zużyte: 3. Ostatni werdykt: FAIL (FC r2), poprawki r3 wykonane. Decyzja wymagana: limit rund (zarzut 3).
NASTĘPNY KROK: Evaluator i Final Control weryfikują 18-operator-r3.md (poprawki 1-5 względem 17-final-control-r2.md; commit tej rundy). Decyzja właściciela: wariant A/B/C. Bez merge, bez push, bez PR.
DEPLOY/PUSH: NIE WYKONANO
