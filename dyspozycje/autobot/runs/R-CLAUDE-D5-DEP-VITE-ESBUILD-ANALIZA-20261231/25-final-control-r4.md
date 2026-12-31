# 25-final-control-r4: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231
GOAL: Final Control rundy 4 na stanie 681183911f0111a730d5ee26dbbe85e65957a4c0 (gałąź claude-wip/d5-vite-analiza): ocena zarzutów 1-4 i odpowiedzi obrony r4 oraz ponowny pomiar kryteriów końca K1 z dispatchu i dopisków rund.
ZMIANY/COMMIT: allowlista = katalog runu. Ten raport nie jest commitowany. Diff ae7cf251dc..681183911f dotyczy wyłącznie katalogu runu (15 plików, same dopiski). Brak zmian w gra/, gra-robocza/, src-tauri/ (poza node_modules w tymczasowym worktree, usuniętym), package.json i lock. Merge-base 681183911f z bazą ae7cf251dc = ae7cf251dc. `git diff --check`: bez błędów.
TESTY: patrz tabela K1 poniżej.
BLOKADY: DECISION_REQUIRED (minimum webview Tauri, K3/K4) oraz DO DECYZJI CZŁOWIEKA (limit rund). Szczegóły w sekcji Zarzuty.
RUNDY: 4/10 wg zlecenia; 4/5 wg 00-dispatch.md (tam RUNDA: 1/5 na starcie). Rozbieżność to zarzut 4.
NASTĘPNY KROK: obrona r5 (tylko korekta tekstu z punktu F1 poniżej, bez zmian merytorycznych); decyzje właściciela: minimum webview (K3), limit rund, wariant A/B/C.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty: werdykty

1. (K3, mapowanie es2020 i webview) — PRZYJMUJĘ CZĘŚCIOWO, naprawione częściowo; webview: DO DECYZJI CZŁOWIEKA.
   - Mapowanie es2020 ZWERYFIKOWANE odtworzeniem: `@mdn/browser-compat-data` 6.1.0 (wersja potwierdzona `require(...).version`), skrypt `19-es2020-mapowanie.mjs` uruchomiony na czystej instalacji poza repo, wynik bajt-w-bajt zgodny z `19-es2020-mapowanie.txt` (chrome 80, edge 80, firefox 80, safari 14.1, safari_ios 14.5).
   - Minimum webview Tauri: NIE ZMIERZONE. Próba pobrania https://v2.tauri.app/reference/webview-versions/ zakończyła się `getaddrinfo ENOTFOUND v2.tauri.app` (host spoza dozwolonych domen sesji). WebSearch nie znalazł oficjalnego minimum WebKitGTK ani WebView2 (tylko przykładowe wiersze dystrybucji i ogólne informacje). Zgodnie z zasadą dispatchu (natywnej aplikacji nie uruchamiano) K3 dla webview pozostaje DECISION_REQUIRED, a nie „spełnione”. Poprawna klasyfikacja w 18-operator-r3.md:84-86, 22-operator-r4.md (BLOKADY) i 24-obrona-r4.md jest zgodna z tym stanem.
2. (SHA operatora w 22-operator-r4.md) — NAPRAW (wykonano); powiązany błąd tekstowy patrz F1.
   - `80c97f98a87bb6f484be9910ce663d36546ce4e4` istnieje, jest przodkiem 681183911f i zawiera trzy pliki runu (`git show --stat`: 18-dev-server-base-r3.txt, 18-operator-r3.md, 22-operator-r4.md). Pole ZMIANY/COMMIT jest poprawne.
3. (nit, dowód HTTP dev servera) — NAPRAW (wykonano).
   - `18-dev-server-base-r3.txt` zawiera komendę, surowe wyjście curl i log serwera. Odtworzono: `npm ci --ignore-scripts` w worktree, `vite --host 127.0.0.1 --port 1420 --strictPort` (vite 5.4.21, esbuild 0.21.5), wynik `GET / -> HTTP 200`, `GET /src/main.ts -> HTTP 200`, proces zatrzymany (PROCESS GONE), log startu „VITE v5.4.21 ready”. Zgodne z plikiem.
4. (limit rund) — DO DECYZJI CZŁOWIEKA.
   - Sprzeczność potwierdzona: `00-dispatch.md` ma `RUNDA: 1/5` i zapis o LIMIT-5-EXCEEDED; zlecenie FC podaje „Runda 4/10”. Final Control nie rozstrzyga limitu i nie zmienia 00-dispatch.md.

## Tabela K1: kryteria końca z dispatchu i dopisków rund, pomiar na 681183911f

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: który package.json/lock ma vite/esbuild (też gra/ tylko odczyt) | `grep -n '"vite"\|"esbuild"'` w src-tauri/frontend-v2/package.json (:70 esbuild 0.21.5, :73 vite 5.4.21), gra/package.json (:18 esbuild ^0.28.2, :24 vite ^5.4.10), gra-robocza/konfigiKopiaMaster/package.json (:23 vite ^5.4.10). `gra/package-lock.json:2148` `node_modules/vite/node_modules/esbuild` 0.21.5; `:1160` esbuild, `:1675` vite | spełnione (zgodne z 18-operator-r3.md K1; numery linii gra/ i frontend-v2 zgodne) |
| K2: audyt npm, zgłoszenia, zakres (dev vs wydawana aplikacja) | `npm audit --json` w frontend-v2: total 3 (critical 1, moderate 1, high 1); vite <=6.4.5 critical, esbuild <=0.24.2 moderate, parse5 7.0.0-8.1.0 high (nie-bezpośredni). Pełna lista 9 zgłoszeń vite/esbuild nie była re-weryfikowana pojedynczo (poza zakresem poprawek r4; zgodna z audytem liczbowo) | spełnione częściowo (agregaty zgodne; identyfikatory GHSA nie re-weryfikowane) |
| K2: czy wydawane pliki zawierają kod vite/esbuild | `vite build` do katalogu poza repo: 59 plików; `@vite/client` i `import.meta.hot`: 0 plików; `__vite__mapDeps`: 6 wystąpień; `vite:preloadError`: 1 plik | spełnione (zgodne z 18-operator-r3.md K2) |
| K3: npm ci w frontend-v2 | `npm ci --ignore-scripts` exit 0 (53 pakiety) | spełnione |
| K3: baza — npm run typecheck | exit 0 | spełnione |
| K3: baza — npm run check | exit 0 | spełnione |
| K3: baza — node --test tools/*.test.mjs | tests 207, pass 202, fail 0, skipped 5 | spełnione |
| K3: baza — vite build do katalogu poza repo | exit 0; 59 plików (`--outDir` w scratchpad) | spełnione |
| K3: baza — npm run harness:i18n | exit 0 | spełnione |
| K3: baza — dev server HTTP | GET / 200, GET /src/main.ts 200 | spełnione |
| K3: baza — npm run test:i18n, harness:newgame, harness z pinem (6 różnic) | nie powtórzono w tej rundzie | NIEZMIERZONE tutaj (wynik r3; r4 nie zmienia kodu; w rundzie r4 kod frontendu identyczny z bazą: diff tylko w katalogu runu) |
| K3: wariant A (vite 6.4.6 / esbuild 0.25.12) i B (vite 8.4.6 / esbuild 0.28.2): bramki, harnessy, ERESOLVE, czasy | nie powtórzono (wymaga instalacji wariantów, ślady w logach r1/r2 poza repo) | NIEZMIERZONE tutaj (wynik r1/r2/r3; poza zakresem zarzutów r4) |
| K3: parser ES2020 (16-es-check) | nie powtórzono | NIEZMIERZONE tutaj (wynik r2) |
| K3/K4: mapowanie es2020 → przeglądarki | odtworzone: @mdn/browser-compat-data 6.1.0, skrypt 19-es2020-mapowanie.mjs, wynik identyczny z 19-es2020-mapowanie.txt | spełnione |
| K3/K4: minimum webview Tauri (Linux/Windows/macOS) | v2.tauri.app: ENOTFOUND; WebSearch: brak oficjalnego minimum | NIESPEŁNIONE: DECISION_REQUIRED (nie do zmierzenia z sesji) |
| K4: rekomendacja A/B/C z kosztem | analiza, nie pomiar; zgodna z danymi z K1-K3 | ocena: zgodna z danymi; decyzja właściciela |

Kryteria, których nie da się zmierzyć z sesji: minimum webview Tauri (dokumentacja niedostępna, natywnej aplikacji nie uruchamiano). Kryteria nie powtórzone w tej rundzie (wyniki z r1-r3, poza zakresem zarzutów r4): harness z pinem, wariant A/B, test:i18n, harness:newgame, parser ES2020.

## Ustalenia do naprawy

F1 (nit, tekst, defenseNeeded): nieprawdziwe zdanie o SHA obrony.
- `22-operator-r4.md:37` i `24-obrona-r4.md:31` twierdzą, że SHA commita obrony r4 jest „w 24-obrona-r4.md” (lub w tym raporcie). Plik 24 nie zawiera tego SHA (`grep` 681183911f: brak), a nie może go zawierać, bo jest częścią tego commita. Poprawka: zapisać, że SHA commita obrony r4 podano poza plikiem (polu commit obrony i w logu gałęzi), bez twierdzenia o obecności w pliku.

F2 (informacyjnie, nie blokuje): stan webview pozostaje DECISION_REQUIRED; po zgodzie właściciela na dostęp do v2.tauri.app lub po decyzji o źródle wystarczy powtórzyć pomiar i zaktualizować K3/K4.

## Zakres i granice

- Repo: worktree tymczasowy (detached, 681183911f) utworzony i usunięty (`git worktree remove --force`, `git worktree list` bez wpisu). Node_modules w tym worktree usunięte wraz z nim. Scratchpad: pliki pomiarowe (`fc-r4-bcd`, `fc-r4-dist`, logi) pozostawione poza repo.
- Brak uruchomienia natywnej aplikacji Tauri, brak npm run build/dev w gra/, brak zmian w zależnościach, brak push/merge/PR.
- Commit tego raportu: nie wykonano (zgodnie z zasadą Final Control: tylko zapis raportu, bez integracji).

## Uwagi do ORKIESTRATORA

- Zarzut 4 (limit rund) i minimum webview wymagają decyzji człowieka przed integracją; to nie jest powód do FAIL tej rundy.
- Wybór wariantu A/B/C pozostaje decyzją właściciela.
