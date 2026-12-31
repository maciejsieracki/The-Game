# 10-operator-r1: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Analiza bez zmiany zależności na wip: który package.json/lock, czy zgłoszenia dotyczą serwera deweloperskiego czy wydawanej aplikacji, próba vite 8 / esbuild >0.24.2 na gałęzi roboczej bez scalania, wariant najmniejszy (vite 6.4.6+), rekomendacja A/B/C.
ZMIANY/COMMIT: allowlista = katalog runu. Zmiany package.json/lock z prób cofnięte z kopii (`vite-bak/`), nie wchodzą do commita. Commit zawiera wyłącznie ten plik raportu.
BAZA: ae7cf251dc (gałąź claude-wip/d5-vite-analiza, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza). Web (gra/) tylko odczyt.

## K1: który manifest ma zależności

| Plik | vite | esbuild | Uwagi |
|---|---|---|---|
| src-tauri/frontend-v2/package.json:70,73 | 5.4.21 (devDep, dokładna wersja) | 0.21.5 (devDep, dokładna) | to jest przedmiot zgłoszeń; lock: node_modules/vite 5.4.21, node_modules/esbuild 0.21.5 |
| gra/package.json:18,24 | ^5.4.10 → 5.4.21 | ^0.28.2 → 0.28.2 | web; w lock zagnieżdżony vite/node_modules/esbuild 0.21.5 (podatny). Nie zmieniano (granica gra/). |

Tauri (src-tauri/tauri.conf.json:7-16): beforeDevCommand/beforeBuildCommand uruchamiają frontend-v2; frontendDist = `frontend-v2/dist`.

## K2: audyt i zakres

`npm audit --json` (bez `audit fix`), przed zmianą:
- frontend-v2: total 3 (critical 1, moderate 1, high 1).
  - vite 5.4.21 (range <=6.4.5), critical. Zgłoszenia: GHSA-p4f5-76q4-ffq7 (critical, "Network-exposed development server permits RCE"), GHSA-4w7w-66w2-5vf9 (path traversal w optimized deps .map), GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm (wszystkie trzy launch-editor), GHSA-9jrq-w75r-8gcw (cross-origin script przez custom middleware), GHSA-rq7h-c2jc-7f22 (server.fs.allow), GHSA-fx2h-pf6j-xcff (server.fs.deny, Windows).
  - esbuild 0.21.5 (range <=0.24.2), moderate: GHSA-67mh-4wv8-2f99 ("any website can send requests to the development server and read the response").
  - high: parse5 8.0.1 (GHSA dot. niskich surrogate pairs), przez jsdom 29.1.1 (devDep harnessów). Pozycja poza zakresem tematu, występuje też przed zmianą.
- gra/: critical 1 (vite), moderate 1 (esbuild, range <=0.24.2 przez zagnieżdżony 0.21.5), high 5 (w tym parse5 i inne, poza zakresem).

Wniosek dotyczący zakresu:
- Wszystkie zgłoszenia vite i esbuild dotyczą serwera deweloperskiego (`vite`, `vite dev`, `npm run dev`, `--host`) lub narzędzi dev (launch-editor, middleware dev). Nie dotyczą kodu wydawanego.
- Wydawana aplikacja to `frontend-v2/dist` (Tauri frontendDist). Vite i esbuild są devDependencies i nie trafiają do `dist` jako pakiety. Build (`vite build`) używa ich tylko jako narzędzi; w dist nie ma binariów ani modułów vite/esbuild jako takich. Doprecyzowanie (Obrona r1, dowód): trafienia grepu w `dist/assets/index-*.js` pochodzą od helpera preloadu dynamicznych importów, który emituje sam `vite build`: funkcja `ge` z `modulepreload`, zdarzeniem `vite:preloadError` i argumentem `__vite__mapDeps([...])` oraz `import.meta.url` (base: 50 wystąpień `import.meta.url`, 6 `__vite__mapDeps`, 1 `vite:preloadError`; ten sam wzorzec w dist vite 6.4.6 i 8.4.6). W `dist` nie ma kodu klienta dev vite: `@vite/client` = 0 trafień, `import.meta.hot` = 0 trafień (base, A, B). Wniosek: `dist` nie zawiera kodu dev-servera vite (HMR, @vite/client); zawiera wygenerowany przez build runtime preloadu, który nie jest objęty zgłoszeniami. Logi: `/tmp/claude-0/s/978716030049/scratchpad/k-r1/dist-base/`, `dist-A/`, `dist-B/`.
- Ekspozycja: dev server bindowany na 127.0.0.1 (vite.config.ts:server.host). Wektory z `--host 0.0.0.0` / zdalnej sieci są realne tylko, gdy ktoś tak uruchomi serwer. Ryzyko dotyczy stacji deweloperskiej, nie gry u gracza.
- gra/ ma ten sam problem dev-only (vite 5 + zagnieżdżony esbuild 0.21.5). Nie jest w zakresie zmiany tego tematu.

## K3: próba na gałęzi roboczej (bez scalania, bez commita)

Środowisko: Node v22.24.0, npm 10.9.9. `npm ci` w src-tauri/frontend-v2 (własny worktree). Nie uruchamiano `npm run build/dev` w gra/. Nie uruchamiano natywnej aplikacji Tauri. Cargo nie był potrzebny (zmiany tylko frontend). Nie utworzono CARGO_TARGET_DIR.

### PRZED (baza ae7cf251dc, vite 5.4.21 / esbuild 0.21.5)
- `npm run typecheck` (tsc --noEmit): exit 0, real 5.1 s, user 9.0 s.
- `npm run check`: exit 0, real 19.2 s, user 20.6 s (verify-port-completeness: src=299 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1).
- `npm run test:i18n`: exit 0.
- `node --test tools/*.test.mjs`: tests 207, pass 202, fail 0, skipped 5; real 58.4 s, user 1m53.5 s.
- `npx vite build --outDir <scratchpad>` (poza repo): exit 0, built in 2.07 s (real 2.5 s, user 3.4 s); 59 plików.
- `npm run harness:i18n`: exit 0, real 3.5 s.
- `npm run harness:newgame`: exit 0, real 58.9 s, user 22.3 s; `run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- `npm run harness` bez --pin-dir: exit 2 (usage; wymaga katalogu pinu). Z pinem: patrz „Obrona r1" poniżej.
- Dev server (`npx vite --host 127.0.0.1 --port …`): HTTP 200 (ready 173 ms, z vite 8).

### PO, wariant B: vite 8.4.6 + esbuild 0.28.2 (cel `npm audit fix --force`)
- `npm install -D --save-exact vite@8.4.6 esbuild@0.28.2`: added 10, removed 5, changed 5. Zmiana lock: 1118 linii, package.json: 4 linie. Node engines vite 8: `^20.19.0 || >=22.12.0` (lokalnie 22.24 OK).
- typecheck: exit 0, real 4.7 s.
- check: exit 0, real 18.3 s.
- test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5; real 1m21 s (przy obciążeniu innymi tematami).
- vite build: exit 0, built in 352 ms (real 0.8 s, user 0.9 s); 60 plików. Komunikat nowy: "Some chunks are larger than 500 kB after minification" (rolldown, ta sama paczka; baza tego ostrzeżenia nie miała). Nazwy chunków się zmieniają (rolldown zamiast rollup), pakiet bez zmian funkcjonalnych w tej próbie.
- harness:i18n: exit 0.
- harness:newgame: exit 0, real ~ (user 23.0 s, sys 7.3 s); `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0` (jak baza).
- Dev server: HTTP 200.
- npm audit po: total 1 (high parse5 przez jsdom, jak wcześniej poza zakresem). vite i esbuild: 0 zgłoszeń.

### PO, wariant A: vite 6.4.6 + esbuild 0.25.12 (wariant najmniejszy)
- `npm install -D --save-exact vite@6.4.6 esbuild@0.25.12`: lock zainstalowany; vite 6.4.6, esbuild 0.25.12 (top-level).
- typecheck: exit 0. check: exit 0, real ok. test:i18n: exit 0.
- node --test: tests 207, pass 202, fail 0, skipped 5; real ok (ta sama liczba testów).
- vite build: exit 0, built in 4.60 s (przy obciążeniu).
- harness:newgame: exit 0, `oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- Dev server: HTTP 200.
- npm audit po: total 1 (high parse5, jak wyżej). vite i esbuild: 0 zgłoszeń.

### Obrona r1: harness z pinem i zgodność target/ES (dowody)

Pin: `git archive edb8fb56 gra/src gra/data | tar -x -C <scratchpad>/k-r1/pin`; komenda: `node tools/dom-harness/run.mjs --pin-dir <scratchpad>/k-r1/pin` w `src-tauri/frontend-v2`. Każdy wariant po `npm ci`/`npm install` z dokładnymi wersjami; pliki package.json/lock po każdym wariancie przywrócone z kopii i zweryfikowane (`cmp`), `npm ci` na bazie.

| Wariant | exit | wynik harnessa z pinem | zestaw różnic |
|---|---|---|---|
| baza (vite 5.4.21 / esbuild 0.21.5) | 1 | `pin=edb8fb56 modułów=15 przypadków=3861 różnic=6` | minimapHud (2), mapLoadingOverlay formatCaughtError (2), saveLoadDialog (2) |
| B (vite 8.4.6 / esbuild 0.28.2) | 1 | jak wyżej, `różnic=6` | ten sam zestaw (diff linii „RÓŻNICA" identyczny z bazą) |
| A (vite 6.4.6 / esbuild 0.25.12) | 1 | jak wyżej, `różnic=6` | ten sam zestaw (diff identyczny z bazą) |

Wniosek: 6 różnic harnessa z pinem istnieje już na bazie ae7cf251dc/076ecc77a6 i nie zmienia się przez wariant A ani B. Pozostałe harnessy (`harness:i18n`, `harness:newgame`) wykonane wcześniej; `harness:newgame` nie jest zastępowany pinowym. Logi: `<scratchpad>/k-r1/harness-base.log`, `harness-A.log`, `harness-B.log`.

Target i składnia webview (`vite.config.ts`: `build.target: 'es2020'`, bez zmian w wariantach A/B; `git diff` pliku pusty): zbudowano bundle do katalogu poza repo i sparsowano każdy `.js` w `assets/` parserem acorn (ecmaVersion 2020, sourceType module), skrypt `<scratchpad>/k-r1/tools/es-check.mjs`:
- baza: 9 plików, ES2020 OK, ES2021 OK;
- A (vite 6.4.6): 9 plików, ES2020 OK, ES2021 OK;
- B (vite 8.4.6): 10 plików, ES2020 OK, ES2021 OK.
Dodatkowo grep po `??=`, `||=`, `&&=`, `static {`, separatorach liczb (`1_000`) w `dist-B` nie dał trafień. Ograniczenie: sprawdzono składnię, nie API przeglądarki (np. nowe metody wbudowane); zachowania webview w natywnej aplikacji nie uruchamiano (poza zakresem zlecenia). Node: vite 8 `engines` = `^20.19.0 || >=22.12.0`.

Mutacje cofnięto z kopii: `vite-bak/package.json` i `vite-bak/package-lock.json` przywrócono do worktree. `git status --short` w worktree: czysto; `git diff --stat` na frontend-v2: puste.

Uwaga o pomiarach czasu: 4 rdzenie są współdzielone z innymi tematami; czasy real są rozrzucone, porównanie wyłącznie orientacyjne. Stabilne są wyniki (exit, liczby testów, liczby oczekiwanych rozjazdów harnessu).

## K4: rekomendacja i warianty

- Wariant A (vite 6.4.6 + esbuild 0.25.12): najmniejszy skok. Usuwa critical (vite) i moderate (esbuild) z audytu, wszystkie bramki przechodzą, Node >=18. Koszt: major vite 5→6 (już bez zmian zachowania w tej próbie, ale zmiana major). Wymaga decyzji właściciela, bo zmiana major wg ZADANIA-DZIALOW (poz. 133/139: "major → najpierw zgłoś").
- Wariant B (vite 8.4.6 + esbuild 0.28.2): cel wskazywany przez npm audit fix --force. Usuwa te same zgłoszenia i przechodzi bramki. Koszt: dwa majory (vite 5→8, esbuild 0.21→0.28), wyższy wymóg Node (>=20.19 / >=22.12), nowy bundler rolldown z innym układem chunków i ostrzeżeniem o rozmiarze, lock ~1100 linii zmian. Wyższe ryzyko dla dalszego rozwoju.
- Wariant C (zostać przy vite 5.4.21 / esbuild 0.21.5, ryzyko zaakceptowane): brak poprawki w linii 5.x. Zgłoszenia dev-only. Mitygacja: nie uruchamiać `vite --host` poza localhost, nie używać dev server na sieci współdzielonej. Dług zostaje.

Rekomendacja Operatora: wariant A jako minimalna poprawka bezpieczeństwa, z sprawdzeniem przez właściciela, czy major vite 6 jest akceptowalny. Wariant B tylko wtedy, gdy właściciel chce od razu przejść na najnowszą linię. Dla gra/ (vite 5 + zagnieżdżony esbuild 0.21.5) ten sam wybór wymaga osobnej decyzji i osobnego tematu; nie wykonywano zmian w gra/.

Pytanie do właściciela (DECYZJA): czy wybrać wariant A, B czy C, i czy dotyczy to także gra/. Ta decyzja nie jest blokadą tego raportu, który jest kompletny.

## Pliki wejściowe i dowody

- src-tauri/frontend-v2/package.json:70,73
- src-tauri/frontend-v2/vite.config.ts (dev server host 127.0.0.1, port 1420, build target es2020)
- src-tauri/tauri.conf.json:7-16 (beforeDev/BuildCommand, frontendDist)
- gra/package.json:18,24; gra/package-lock.json (vite/node_modules/esbuild 0.21.5)
- Logi: <scratchpad>/vite-before/, <scratchpad>/vite-trial8/, <scratchpad>/vite-trial6/; audyt: <scratchpad>/audit-fe2.json, <scratchpad>/audit-gra.json

## BLOKADY

Brak blokad technicznych. Pytanie o wybór wariantu i zakres gra/ jest decyzją właściciela (poza tym tematem).

RUNDY: 1/10
NASTĘPNY KROK: Decyzja właściciela/orkiestratora: wariant A, B albo C (oraz czy osobny temat dla gra/). Bez merge i bez zmiany package.json w wip w tym temacie.
DEPLOY/PUSH: NIE WYKONANO
