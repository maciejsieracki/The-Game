# 23-evaluator-r4: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231
GOAL: Ocena rundy 4 (commit 80c97f98a87bb6f484be9910ce663d36546ce4e4, gałąź claude-wip/d5-vite-analiza): poprawki punktów 1 i 2 z FC r3 oraz kryteria końca K1-K4 z 00-dispatch.md.

## Zakres diffu (allowlista)

- Baza ae7cf251dcc915704d5b2cd005c0d35697b85b19 -> 80c97f98a87bb6f484be9910ce663d36546ce4e4: 12 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/`, 746 linii dodanych, 0 usuniętych.
- Brak zmian w `gra/`, `gra-robocza/`, `src-tauri/` (package.json i package-lock.json bez zmian względem bazy). Allowlista zachowana.
- `git diff --check` bez błędów.
- Komunikat commita zawiera `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`, zgodnie z regułą atrybucji z system-reminder.

## Weryfikacja punktów 1 i 2 (FC r3)

- Punkt 1 (kody HTTP dev servera bazy): NAPRAWIONE. Samodzielnie uruchomiłem `./node_modules/.bin/vite --host 127.0.0.1 --port 1420 --strictPort` w świeżym worktree na 80c97f98 (vite 5.4.21, Node v22.24.0): `GET /` = 200, `GET /src/main.ts` = 200; proces zatrzymany, port zwolniony. Zgodne z 22-operator-r4.md. Zastrzeżenie: linie w `18-dev-server-base-r3.txt` są dopisane ręcznie (nie są zrzutem wyjścia curl), patrz ustalenie 3.
- Punkt 2 (kolejność commitów): NAPRAWIONE. `git log` potwierdza 856c23d842 (raport r3) przed 04cc9c47d8 (protokół FC r2); korekta zdania w 18-operator-r3.md jest na miejscu.

## Weryfikacja K1-K4 (własny worktree)

- K1: potwierdzone. src-tauri/frontend-v2/package.json:70 (esbuild 0.21.5), :73 (vite 5.4.21); lock: node_modules/esbuild 0.21.5, node_modules/vite 5.4.21. gra/package.json:18 (esbuild ^0.28.2), :24 (vite ^5.4.10). Operator poprawnie opisuje gra/ jako nieruszane.
- K2: potwierdzone. `npm audit --json` w świeżym `npm ci`: total critical 1, moderate 1, high 1 (plus info/low 0). vite <=6.4.5 critical, z 9 zgłoszeniami (GHSA-p4f5-76q4-ffq7, GHSA-4w7w-66w2-5vf9, cztery launch-editor: GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm, GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff). esbuild <=0.24.2 moderate (GHSA-67mh-4wv8-2f99). parse5 7.0.0-8.1.0 high (GHSA-wp8c-jm64-5g84), devDep przez jsdom, poza zakresem. Zgodne z raportem.
- K3, część „npm ci / typecheck / check / node --test”: potwierdzone na bazie: typecheck exit 0; check exit 0; node --test tools/*.test.mjs: tests 207, pass 202, fail 0, skipped 5. Harness z pinem (6 różnic, exit 1) NIE powtórzony przeze mnie w tej ocenie; przyjmuję pomiar z r3 jako nieweryfikowany.
- K3, część wersji (Node): potwierdzone. vite 8.4.6 engines `^20.19.0 || >=22.12.0`; vite 6.4.6 `^18.0.0 || ^20.0.0 || >=22.0.0`.
- K3, część ERESOLVE (wariant B bez podniesienia esbuild): potwierdzone, `npm install -D --save-exact --package-lock-only vite@8.4.6` daje ERESOLVE (peerOptional esbuild ^0.27.0 || ^0.28.0 vs dev esbuild 0.21.5 z roota).
- K3, tabela domyślnych targetów Vite: potwierdzone z tarballi npm. vite 6.4.6 `constants.js` linie 57-62: `es2020, edge88, firefox78, chrome87, safari14`. vite 8.4.6 `chunks/node.js` linie 12464-12470: `chrome111, edge111, firefox114, safari16.4, ios16.4`. Wartość override `build.target: 'es2020'` w vite.config.ts:15 potwierdzona.
- K3, część „mapowanie es2020 na wersje przeglądarek” i „minimum webview Tauri”: NIE SPEŁNIONE. Patrz ustalenie 1.
- K4: rekomendacja A/B/C z kosztami jest spójna z pomiarami. Nie oceniam jej jako poprawnej do wdrożenia, dopóki K3 (przeglądarki/webview) nie jest zmierzona.

## Ustalenia

1. K3 nie jest spełnione, a jest mierzalne. Kryterium K3 w 00-dispatch.md wymaga podania „wymagany Node i MSRV przeglądarek/webview”. W 22-operator-r4.md (punkt 6, sekcja BLOKADY) i w 18-operator-r3.md (sekcja „Minimalne wymagania przeglądarek i webview”, sekcja K4 „K3 — część przeglądarek/webview niespełniona”) mapowanie `build.target: es2020` na wersje przeglądarek oraz minimum webview Tauri (WebKitGTK, WebView2, WKWebView) oznaczono jako NIEZBADANE, uzasadniając to brakiem narzędzia w sesji. Uzasadnienie nie jest trafne: mapowanie ES2020 na wersje przeglądarek da się zmierzyć danymi npm (np. pakiet `@babel/compat-data` lub `caniuse-lite`/`browserslist`), a minimum webview Tauri z dokumentacji Tauri i wersji WebKitGTK/WebView2. Oczekiwana poprawka: zmierzyć obie wartości (pakiet npm poza repo, pinowana wersja, komenda i wynik w katalogu runu) i wpisać je do tabeli w 18-operator-r3.md (sekcja K3) oraz do K4 wariantów A/B; jeśli webview nie da się zmierzyć bez uruchomienia natywnej aplikacji, to jest to decyzja właściciela (nie „brak narzędzia”), a status K3 musi być zapisany jako DECISION_REQUIRED, nie jako spełniony.
2. Brak SHA w kontrakcie raportu. 22-operator-r4.md, sekcja ZMIANY/COMMIT, zapisuje „SHA podany w StructuredOutput”. Minimalny kontrakt z CLAUDE.md wymaga SHA albo artefaktu w tym polu. Oczekiwana poprawka: wpisać `80c97f98a87bb6f484be9910ce663d36546ce4e4` (lub SHA commita, który wprowadzi poprawkę) w 22-operator-r4.md, sekcja ZMIANY/COMMIT.
3. Dowód pomiaru dev servera jest ręcznie dopisany, nie zrzutem wyjścia. `18-dev-server-base-r3.txt`, sekcja „Pomiar uzupełniający r4”, zawiera linie `GET ... -> HTTP 200` wpisane tekstem, bez komendy i surowego wyjścia curl. Wynik jest poprawny (potwierdziłem), ale dowód nie jest odtwarzalny z pliku. Oczekiwana poprawka (nit): dopisać surowe wyjście `curl -s -o /dev/null -w '%{http_code}'` oraz komendę, zamiast ręcznego zapisu.
4. Konflikt limitu rund (RUNDA 1/5 w 00-dispatch.md vs „Runda 4/10” w zleceniu) jest poprawnie odnotowany jako decyzja właściciela/orkiestratora. Nie jest wadą tego commita; nie wpływa na werdykt.

## ZMIANY/COMMIT

Ocenianym commitem jest 80c97f98a87bb6f484be9910ce663d36546ce4e4. Ta ocena nie zmienia żadnego pliku poza tym raportem (nie commituję i nie pushuję). Worktree oceny (`eval-ESBUILD-ANALIZA-20261231-r4`) usunięty wraz z node_modules; procesy dev servera zatrzymane.

## TESTY

- git diff allowlista: OK; git diff --check: OK.
- npm ci w świeżym worktree (src-tauri/frontend-v2): OK, 53 pakiety.
- npm audit --json: total 3 (critical 1, moderate 1, high 1); zgodne z K2.
- npm run typecheck: exit 0.
- npm run check: exit 0 (verify-repin-r4-exclusions: plików=33 wyłączeń=2304 niezgodnych=0; verify-port-completeness: src=299 z_odpowiednikiem_w_webie=123 bez_wpisu=0).
- node --test tools/*.test.mjs: tests 207, pass 202, fail 0, skipped 5.
- Dev server vite 5.4.21: GET / = 200, GET /src/main.ts = 200.
- ERESOLVE wariantu B bez podniesienia esbuild: potwierdzony.
- Tabele domyślnych targetów Vite 6.4.6 i 8.4.6: potwierdzone z tarballi.
- Nie powtarzałem: harness z pinem (edb8fb56, 6 różnic), vite build do katalogu poza repo, harnessy i testy wariantów A/B. Przyjmuję wyniki r3 bez weryfikacji.
- Nie uruchamiałem cargo; CARGO_TARGET_DIR nie był potrzebny i nie został utworzony.

## BLOKADY

- K3 (przeglądarki es2020, minimum webview Tauri): niezmierzone, patrz ustalenie 1. To jedyna blokada tematu w zakresie, który Operator sam uznał za wymagany.
- Limit rund: decyzja właściciela/orkiestratora (ustalenie 4, poza zakresem tej oceny).

RUNDY: 4/10 wg zlecenia rundy; wg 00-dispatch.md RUNDA 1/5 (konflikt, decyzja właściciela). Ostatni werdykt operatora: PASS-WITH-NOTES. Werdykt oceny: FAIL (K3 niespełnione). Decyzja wymagana: limit rund (ustalenie 4).
NASTĘPNY KROK: Obrona r4 (lub Operator r5) zmierza K3 (es2020 -> przeglądarki; webview Tauri albo jawne DECISION_REQUIRED), uzupełnia SHA w ZMIANY/COMMIT i dopisuje surowe wyjście curl; następnie Evaluator r5 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
