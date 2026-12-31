# 24-obrona-r4: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Odpowiedzieć na zarzuty 1-4 Evaluatora do 22-operator-r4.md i naprawić to, co jest trafne: zmierzyć mapowanie es2020 na przeglądarki, uzupełnić SHA w raporcie operatora, zastąpić ręczny wpis HTTP surowym wyjściem. Bez zmian zależności, bez zmian w gra/, bez merge, push, PR.
ZMIANY/COMMIT: allowlista = katalog runu. Commit obrony r4 w gałęzi claude-wip/d5-vite-analiza (SHA: pole `commit` StructuredOutput). Pliki:
- `19-es2020-mapowanie.mjs` (nowy; skrypt pomiaru, zarzut 1),
- `19-es2020-mapowanie.txt` (nowy; surowy wynik skryptu, zarzut 1),
- `18-operator-r3.md` (K3 i K4: wpisy mapowania es2020 i statusu webview, zarzut 1),
- `18-dev-server-base-r3.txt` (przepisany: komenda, surowe wyjście curl, log serwera, zarzut 3),
- `22-operator-r4.md` (pole ZMIANY/COMMIT z SHA, BLOKADY punkt K3, zarzuty 1 i 2),
- `24-obrona-r4.md` (ten raport).
Poza katalogiem runu nic nie zmieniono. `package.json`, `package-lock.json`, `gra/`, `src-tauri/`: bez zmian. Worktree tematu nie usunięto.
BAZA: 80c97f98a87bb6f484be9910ce663d36546ce4e4 (gałąź claude-wip/d5-vite-analiza, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ, częściowo naprawione (K3 nie jest spełniona w części webview; zapisana jako DECISION_REQUIRED).
   - Mapowanie es2020 na przeglądarki: ZMIERZONE. Źródło: `@mdn/browser-compat-data` 6.1.0 (wersja przypięta, instalacja poza repo, w `<scratchpad>/k-r4/compat`). Skrypt `19-es2020-mapowanie.mjs`, wynik `19-es2020-mapowanie.txt`. Polecenie: `node 19-es2020-mapowanie.mjs <scratchpad>/k-r4/compat/package.json`.
     Wynik: cechy ES2020 przepisywane przez esbuild (`??`, `?.`, `import()`, `import.meta`, `export * as ns`, BigInt). Maksimum: chrome 80, edge 80, firefox 80, safari 14.1, safari iOS 14.5. Cecha ograniczająca: `export * as ns` (Firefox 80, Safari 14.1, iOS 14.5).
     Kontrola: `@babel/compat-data` 7.26.8 (`data/plugins.json`) daje dla `transform-optional-chaining` chrome 91 (z powodem błędu V8 przy spread w `?.`, `data/plugin-bugfixes.json`). Nie zmienia to wyniku dla Firefox/Safari; MDN przyjęty jako źródło, rozbieżność odnotowana.
   - Minimum webview Tauri: NIE ZMIERZONE, DECISION_REQUIRED.
     - Dokumentacja Tauri (v2.app) jest nieosiągalna z sesji: `WebFetch` zwrócił `getaddrinfo ENOTFOUND v2.tauri.app` dla `reference/webview-versions/` i `start/prerequisites/`. Wymagane dopuszczenie hosta w ustawieniach sesji.
     - Lokalne źródła (crates w rejestrze cargo: `tauri-2.11.5`, `wry-0.55.1`) nie podają minimum bazowego. Znaleziono: WebKit2GTK 2.40+ tylko dla opcjonalnej funkcji `linux-body` (`~/.cargo/registry/src/*/wry-0.55.1/src/lib.rs:314`); wymagania WebView2 dla pojedynczych API (np. 86.0.616.0, 92.0.902.0, 101.0.1210.39; `wry-0.55.1/src/lib.rs:732,746,1222`). macOS 10.14/10.15 tylko przy konkretnych API (`tauri-2.11.5/src/webview/webview_window.rs:2424`). Żadne z tych nie jest minimum bazowym.
     - Natywnej aplikacji nie uruchamiano (zakaz zlecenia). Zgodnie z zarzutem K3 zapisana jako DECISION_REQUIRED, nie spełniona.
   - Zmiany w plikach: `18-operator-r3.md` tabela K3 (wiersze „A” i „B”), punkt „Oznaczenia wprost” (wpisy o es2020 i webview), sekcja K4 (pierwszy punkt). Stare wpisy „NIEZBADANE” zostały zastąpione wynikami; wiersz „baza” (wartość domyślna Vite dla vite 5.4.21) nadal nie jest sprawdzony, co jest jawnie napisane.
   - Wpływ na wybór wariantu: bez zmian. Override `build.target: 'es2020'` (`src-tauri/frontend-v2/vite.config.ts:15`) jest identyczny w A i B, więc cel i minimum przeglądarek wynikowego kodu są takie same (chrome 80 / edge 80 / firefox 80 / safari 14.1 / ios 14.5). Różnica wartości domyślnych Vite dotyczy tylko scenariusza usunięcia override.

2. PRZYJMUJĘ — pole ZMIANY/COMMIT w `22-operator-r4.md` nie zawierało SHA.
   - Naprawa: `22-operator-r4.md`, sekcja ZMIANY/COMMIT, pierwsza lista: „Commit operatora r4 (ten raport i punkty 1-2): `80c97f98a87bb6f484be9910ce663d36546ce4e4`”. Commit obrony r4 podano poza plikiem: SHA jest w polu `commit` StructuredOutput obrony r4 i w logu gałęzi `claude-wip/d5-vite-analiza`. SHA nie jest zapisane w tym pliku, bo commit nie może być wpisany do pliku, który sam jest jego częścią.
   - Dowód: `git show 80c97f98a8 --stat` pokazuje trzy pliki runu (18-dev-server-base-r3.txt, 18-operator-r3.md, 22-operator-r4.md).

3. PRZYJMUJĘ — wpis HTTP w `18-dev-server-base-r3.txt` był ręczny.
   - Naprawa: pomiar powtórzony na tym samym stanie bazy (vite 5.4.21, `./node_modules/.bin/vite --host 127.0.0.1 --port 1420 --strictPort`, log `<scratchpad>/k-r4/dev-r4.log`). Polecenie curl: `curl -s -o /dev/null -w 'GET / -> HTTP %{http_code}\n' http://127.0.0.1:1420/` oraz analogicznie dla `/src/main.ts`.
   - Surowe wyjście (zapisane w pliku bez edycji):
     GET / -> HTTP 200
     GET /src/main.ts -> HTTP 200
   - Serwer zatrzymany (SIGTERM), proces zniknął, port 1420 wolny. Log serwera z tego pomiaru dopisany do pliku.

4. DO DECYZJI CZŁOWIEKA — limit rund.
   - Zarzut sam wskazuje, że to decyzja właściciela lub orkiestratora, nie wada commita. Obrona go nie rozstrzyga.
   - Dowody sprzeczności: zlecenie rundy „Runda 4/10”; `00-dispatch.md` w gałęzi: `RUNDA: 1/5` oraz zapis „Po 5 rundach LIMIT-5-EXCEEDED”.
   - Nie zmieniano `00-dispatch.md`.

## TESTY

- Mapowanie es2020: `node 19-es2020-mapowanie.mjs <scratchpad>/k-r4/compat/package.json` → exit 0; wynik w `19-es2020-mapowanie.txt`. Składnia skryptu: `node --check` OK.
- Dev server: `GET /` = HTTP 200, `GET /src/main.ts` = HTTP 200 (surowe wyjście w `18-dev-server-base-r3.txt`).
- `git diff --check`: bez błędów.
- Bramki npm (typecheck, check, testy, vite build, harnessy) nie były powtarzane: obrona nie zmienia kodu ani zależności, a wyniki z r3 pozostają w `18-operator-r3.md`.
- CARGO_TARGET_DIR nie był używany; nic do usunięcia.

## BLOKADY

- K3 (webview): minimum webview Tauri na Linux/Windows/macOS: DECISION_REQUIRED. Dokumentacja Tauri nieosiągalna z sesji (DNS); lokalne źródła nie podają minimum bazowego; natywnej aplikacji nie uruchamiano. Do rozstrzygnięcia: dopuszczenie v2.app w ustawieniach sesji albo decyzja właściciela, czy wystarczy pomiar z dokumentacji WebView2/WebKitGTK spoza tej sesji.
- Limit rund (zarzut 4): DO DECYZJI CZŁOWIEKA.
- Wybór wariantu A/B/C oraz zakres gra/ i gra-robocza/konfigiKopiaMaster/: decyzja właściciela (bez zmian).
- Atrybucja commita: system wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`; zlecenie podaje `Claude <noreply@anthropic.com>`. Użyto wiersza systemowego (zgodnie z regułą atrybucji sesji), `Claude-Session` zgodny ze zleceniem.

RUNDY: 4/10 wg zlecenia rundy; 4/5 wg 00-dispatch.md (przy RUNDA 1/5 jako start, ten sam licznik rozbieżny; patrz zarzut 4). Ostatni werdykt: FAIL (zarzuty Evaluatora r4). Decyzja wymagana: limit rund (zarzut 4) i minimum webview (K3).
NASTĘPNY KROK: Evaluator r4 weryfikuje poprawki 1-3 względem commita obrony r4 (SHA w StructuredOutput); następnie Final Control. Decyzje właściciela: minimum webview (K3), limit rund, wariant A/B/C. Bez merge, bez push, bez PR.
DEPLOY/PUSH: NIE WYKONANO
