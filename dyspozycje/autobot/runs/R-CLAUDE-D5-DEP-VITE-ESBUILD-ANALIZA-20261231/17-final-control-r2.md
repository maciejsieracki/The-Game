# 17-final-control-r2: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Ocenić rundę 2 (zarzuty 1-4, odpowiedzi Obrony 16-obrona-r2.md, stan repo na b6ab342b70374c23024b5f86da56fe0ab745a580) i zmierzyć kryteria końca K1 od nowa.
ZMIANY/COMMIT: brak zmian w repo tematu. Final Control nie commituje. Świeży worktree FC (detached b6ab342b70) użyty do pomiarów i usunięty. Zapis raportu poza commitem (untracked w worktree tematu). Allowlista stanu: `git diff --stat ae7cf251dc b6ab342b70` = 7 plików, 395 insercji, wszystkie w katalogu runu; brak package.json/lock/gra/ w zakresie. merge-base(b6ab342, ae7cf251) = ae7cf251dc (baza zgodna).
BAZA: ae7cf251dcc915704d5b2cd005c0d35697b85b19; HEAD: b6ab342b70374c23024b5f86da56fe0ab745a580 (gałąź claude-wip/d5-vite-analiza).
DEPLOY/PUSH: NIE WYKONANO

## Pomiary kryteriów końca (K1)

Kryteria z 00-dispatch.md (K1-K4 i zasada zapisu commita) oraz z dopisków rund. Pomiar na świeżym worktree b6ab342b70 (npm ci, Node v22.24.0, npm 10.9.9).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: który package.json/lock ma vite/esbuild | grep: src-tauri/frontend-v2/package.json:70 esbuild 0.21.5, :73 vite 5.4.21; lock node_modules/vite 5.4.21, node_modules/esbuild 0.21.5. gra/package.json:18 esbuild ^0.28.2, :24 vite ^5.4.10; gra/package-lock.json node_modules/esbuild 0.28.2 oraz vite/node_modules/esbuild 0.21.5 (zagnieżdżony). gra-robocza/konfigiKopiaMaster: vite ^5.4.10, lock node_modules/esbuild 0.21.5 (bez bezpośredniej zależności esbuild) | spełnione |
| K2: zgłoszenia npm audit i ich numery | `npm audit --package-lock-only --json` w frontend-v2: total 3 (critical 1, moderate 1, high 1). vite <=6.4.5, critical: 9 zgłoszeń (GHSA-p4f5-76q4-ffq7 critical, GHSA-4w7w-66w2-5vf9, GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm, GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff) - zgodne z 14-operator-r2.md K2. esbuild <=0.24.2, moderate: GHSA-67mh-4wv8-2f99. high: parse5 (GHSA-wp8c-jm64-5g84, zakres 7.0.0-8.1.0, poza zakresem tematu) | spełnione |
| K2: czy wydawane pliki zawierają kod vite/esbuild | build bazy do katalogu poza repo (`npx vite build --outDir <scratch>`, exit 0, 9 plików .js w assets/). grep w dist: `@vite/client` - 0 plików; `import.meta.hot` - 0 plików; `__vite__mapDeps` - 6 wystąpień; `vite:preloadError` - 1 wystąpienie (helper preloadu generowany przez build, nie przez dev-server). Kwalifikacja "serwer dev vs wydawana aplikacja" to wniosek analityczny, zgodny z dowodami | spełnione |
| K3: npm ci w frontend-v2 | `npm ci` exit 0 (53 pakiety); vite 5.4.21, esbuild 0.21.5 | spełnione |
| K3: typecheck | `npm run typecheck` exit 0 | spełnione |
| K3: check | `npm run check` exit 0; verify-port-completeness: src=299 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1 | spełnione |
| K3: test:i18n, harness:i18n | nie powtórzono w tej rundzie FC; logi operatora (vite-before/i18n.log, harness-i18n.log) exit 0 | z logów |
| K3: node --test tools/*.test.mjs | exit 0; tests 207, pass 202, fail 0, skipped 5 | spełnione |
| K3: harness:newgame | exit 0; `run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0` | spełnione |
| K3: główny harness z pinem (baza) | `node tools/dom-harness/run.mjs --pin-dir <scratch>/k-r1/pin`: exit 1, `pin=edb8fb56 modułów=15 przypadków=3861 różnic=6 kolizji_kategorii=0 jsdomErrors=0` - reprodukowane; 6 różnic istnieje już w bazie | zmierzone (stan bazy, nie regresja) |
| K3: harness z pinem, warianty A i B | nie powtórzono (wymagałoby instalacji wariantów); logi harness-A.log, harness-B.log: identyczne `różnic=6` | z logów |
| K3: vite build poza repo, baza/A/B | baza: exit 0, 9 plików .js (FC). A: build-A.log, 9 plików; B: build-B.log, 10 plików (logi operatora, pliki dist-A/dist-B w scratchpadzie) | spełnione (baza zmierzona, A/B z logów) |
| K3: składnia ES2020 (parser acorn 8.19.2, ecmaVersion 2020) | ponownie uruchomiony 16-es-check.mjs (kopia w scratchpadzie): base 9 plików niesparsowane 0; A 9/0; B 10/0. Kontrola ujemna: base przy ES2019 niesparsowane 8/9 | spełnione (składnia, nie API) |
| K3: wariant najmniejszy vite 6.4.6 | logi vite-trial6 (install exit 0, typecheck, check, i18n, nodetest 207/202/0, build, harness-newgame, dev HTTP 200 z logów) | z logów |
| K3: wymagany Node (wariant B) | `vite@8.4.6` engines `^20.19.0 \|\| >=22.12.0`; `vite@6.4.6` engines `^18.0.0 \|\| ^20.0.0 \|\| >=22.0.0` (package.json z tarballi w scratchpadzie k-r2/vt) | spełnione |
| K3: MSRV przeglądarek - wartości domyślne Vite | vite 6.4.6: `ESBUILD_MODULES_TARGET` = es2020, edge88, firefox78, chrome87, safari14 (constants.js:57-62), używane dla `target: "modules"` (dep-Cohbwjf9.js:46224). vite 8.4.6: `ESBUILD_BASELINE_WIDELY_AVAILABLE_TARGET` = chrome111, edge111, firefox114, safari16.4, ios16.4 (chunks/node.js:12464-12470), domyślne `"baseline-widely-available"` (node.js:35934) | spełnione (wartości domyślne) |
| K3: MSRV przeglądarek dla faktycznego targetu es2020 (vite.config.ts:15) | nie zmierzono: brak mapowania esbuild/rolldown es2020 -> wersje przeglądarek; nie podano w raporcie operatora (14) | NIESPEŁNIONE (w 16 oznaczone NIEZBADANE, w 14 brak) |
| K3: MSRV webview (WebKitGTK/WebView2/WKWebView) | nie zbadano; natywnej aplikacji Tauri nie uruchamiano (poza zlecenia) | niezmierzalne w tej rundzie (powód: zakaz uruchamiania natywnej aplikacji; brak narzędzia) |
| K3: co pęka przy wariancie B bez podbicia esbuild | ERESOLVE według logów operatora (k-r2/eres); nie powtórzono | z logów |
| K3: allowlista / zmiany zależności nie w commicie | `git diff --stat ae7cf251dc b6ab342b70`: 7 plików, wszystkie w katalogu runu; `git status` worktree tematu czysty | spełnione |
| K4: rekomendacja i warianty A/B/C z kosztem | 14-operator-r2.md, sekcja K4 (A/B/C, koszty, major, Node). Zgodne z ZADANIA-DZIALOW.md poz. 133/139 ("naprawa tylko major -> najpierw zgłoś"; decyzja orkiestratora 2026-12-31: bez podbicia major) | spełnione; wybór wariantu do decyzji właściciela |

Kryteria niezmierzone w tej rundzie, z powodem: (a) MSRV przeglądarek dla es2020 i MSRV webview natywnej aplikacji (brak pomiaru mapowania target->wersje, brak uruchomienia natywnej aplikacji wg zlecenia); (b) harness z pinem dla wariantów A i B, test:i18n, harness:i18n, wariant B ERESOLVE, vite dev HTTP 200 - tylko z logów operatora, nie powtórzono.

## Orzeczenie per zarzut

1. "MSRV przeglądarek/webview" - NAPRAW. Obrona 16-obrona-r2.md sama tabela minimów (wartości domyślne Vite A i B, efekt override es2020) jest poprawna i zweryfikowana w tarballach. Ale tabela żyje wyłącznie w obronie, a 14-operator-r2.md (raport, który trafia do integracji) nie zawiera ani tabeli, ani oznaczenia NIEZBADANE dla es2020 i webview. K3 nie jest zamknięte w raporcie operatora. Poprawka w r3: przenieść tabelę i ograniczenia do 14-operator-r3.md (K3), jawnie oznaczyć "mapowanie es2020 -> wersje przeglądarek: NIEZBADANE; webview: NIEZBADANE".
2. "Parser ES2020 niezweryfikowany" - ODDAL (zarzut spełniony dowodem). 16-es-check.mjs i 16-es-check.txt są w katalogu runu; ponowne uruchomienie daje identyczne wyniki (base 9/0, A 9/0, B 10/0; ES2019 base 8/9 odrzucone). Acorn 8.19.2 potwierdzony.
3. Limit rund (2/10 w zleceniu vs RUNDA 1/5 i "po 5 rundach LIMIT-5-EXCEEDED" w 00-dispatch.md oraz format `<nr>/<5` w CLAUDE.md) - DO DECYZJI CZŁOWIEKA. Potwierdzam, że dowody w repo są sprzeczne. Decyzja wymagana przed rundą 3; FC nie wybiera limitu. Do czasu decyzji RUNDY w raportach może pozostać "2/10 vs 2/5".
4. "10-operator-r1.md pozostaje bez zmian" (14-operator-r2.md, sekcja ZMIANY/COMMIT) - NAPRAW. Teza jest fałszywa: `git show --stat 2cecd57edc` = 10-operator-r1.md, 22 insercje/zmiany, 2 usunięcia (commit obrony r1). Korekta w 16-obrona-r2.md jest poprawna, ale sam raport 14 nadal zawiera fałszywe zdanie. Poprawka w r3: zastąpić w 14-operator-r3.md zdanie opisem faktycznych zmian 2cecd57edc.

## Dodatkowe ustalenia (nie zgłoszone jako zarzuty)

- 14-operator-r2.md, K2: "wszystkie trzy launch-editor" - audyt pokazuje cztery zgłoszenia launch-editor (GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm). Poprawić na "cztery" (nit).
- 14-operator-r2.md, K2: "parse5 8.0.1 przez jsdom 29.1.1" - wersji nie weryfikowano; audyt podaje zakres parse5 7.0.0-8.1.0, zgłoszenie GHSA-wp8c-jm64-5g84. Dodać ID (nit, poza zakresem tematu).
- 16-obrona-r2.md, nagłówek BAZA wskazuje 3f928186; HEAD commita obrony to b6ab342b70 (nit).
- Obrona r2 pkt 2 podaje dla ES2019 "8 z 9" - zgodnie z pomiarem FC.

## Wniosek

Zarzuty 2 i 3 są rozstrzygnięte (2 - dowodem, 3 - do decyzji człowieka). Zarzuty 1 i 4 wymagają poprawki w raporcie operatora (r3), nie tylko w obronie. Kryteria K1-K4 są w większości spełnione; K3 w części MSRV (es2020 i webview) niespełnione lub niezbadane i powinny być tak nazwane w raporcie operatora. Ponieważ 14-operator-r2.md zawiera fałszywą tezę (zarzut 4), werdykt FAIL z defenseNeeded=true. Wynik analizy (wariant A/B/C) nie jest zakwestionowany; wymaga decyzji właściciela.

## Ustalenia do naprawy (r3, ta sama ID i gałąź)

1. 14-operator-r2.md -> 14-operator-r3.md, sekcja K3: dodać tabelę minimów przeglądarek (A, B, wartości domyślne Vite i efekt override `build.target: 'es2020'` z src-tauri/frontend-v2/vite.config.ts:15) i oznaczyć "mapowanie es2020 -> wersje przeglądarek: NIEZBADANE; webview Tauri: NIEZBADANE" wprost w raporcie operatora.
2. 14-operator-r2.md, sekcja ZMIANY/COMMIT: usunąć zdanie "10-operator-r1.md pozostaje bez zmian"; wpisać, że commit 2cecd57edc zmienił ten plik (22 zmiany, 2 usunięcia).
3. 14-operator-r2.md, K2: "wszystkie trzy launch-editor" -> cztery zgłoszenia (wymienić ID).
4. Decyzja orkiestratora o limicie rund (5 czy 10) przed rundą 3; wpisać wynik w RUNDY.
5. Nit: dodać ID parse5 (GHSA-wp8c-jm64-5g84) i zakres 7.0.0-8.1.0 zamiast niezweryfikowanej wersji 8.0.1.

RUNDY: 2/10 wg zlecenia rundy; 2/5 wg 00-dispatch.md i CLAUDE.md. Zużyte: 2. Ostatni werdykt: FAIL (FC r2). Decyzja wymagana: limit rund (zarzut 3).
NASTĘPNY KROK: Operator r3 (ta sama ID i gałąź) po decyzji limitu rund; poprawki 1-5; następnie Evaluator i Final Control. Bez merge, bez push, bez PR.
BLOKADY: brak technicznych. Decyzje poza zakresem FC: limit rund (człowiek/orkiestrator); wybór wariantu A/B/C i zakres gra/ i gra-robocza/konfigiKopiaMaster/ (właściciel).
DEPLOY/PUSH: NIE WYKONANO
