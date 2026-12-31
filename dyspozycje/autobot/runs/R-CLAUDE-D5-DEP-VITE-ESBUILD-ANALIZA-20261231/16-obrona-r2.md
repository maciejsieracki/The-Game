# 16-obrona-r2: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Odpowiedzieć na zarzuty Evaluatora 1-4 z rundy 2 dowodami z wytworu; uzupełnić brakujące dowody (MSRV przeglądarek, skrypt parsera ES2020); skorygować opis w 14-operator-r2.md; nie zmieniać zależności ani gra/.
BAZA: 3f928186136658713b51016f374b4879fa474c07 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza, gałąź claude-wip/d5-vite-analiza)

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — MSRV przeglądarek/webview. Poprawka w sekcji „Minimalne wymagania przeglądarek" poniżej: podano wartości domyślne Vite 6.4.6 i 8.4.6 (z tarballi npm, pliki wskazane niżej) oraz efekt nadpisania `build.target: 'es2020'` (`src-tauri/frontend-v2/vite.config.ts:15`). Minimalnej wersji przeglądarki dla samego `es2020` nie zmapowano na wersje (nie badano tabeli esbuild/rolldown). Wymagania webview natywnej aplikacji Tauri (WebKitGTK / WebView2 / WKWebView) — NIEZBADANE.

2. PRZYJMUJĘ — dowód parsera ES2020. Skrypt skopiowano do runu jako `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/16-es-check.mjs`, log jako `.../16-es-check.txt`. Log zawiera wynik na tych samych bundlach (base, A, B) oraz dwie kontrole ujemne (ES2019 na bundlu base: 8 z 9 plików odrzuconych; `a ??= 1` przy ES2020: błąd). Skrypt wymaga `acorn` (w środowisku użytym: acorn 8.19.2 z `k-r1/tools/package.json`). Liczby plików: base 9, A 9, B 10 w `assets/` (w r2 podano te same liczby; liczba 10/11 z obrony r1 dotyczyła całego katalogu `dist`, nie `assets/`).

3. DO DECYZJI CZŁOWIEKA — limit rund. Ta odpowiedź nie rozstrzyga limitu; nie zmieniam go w tym raporcie ani w 00-dispatch.md. Dowody w repo: `00-dispatch.md` ma `RUNDA: 1/5` oraz zdanie „Po 5 rundach LIMIT-5-EXCEEDED” (plik `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/00-dispatch.md`, sekcja PROCEDURA NAPRAWCZA); szablon w CLAUDE.md (`RUNDY: <nr tej rundy>/<5`). Wartość 10 pochodzi wyłącznie z treści zlecenia tej rundy („Runda 2/10”). Ta decyzja jest wymagana przed rundą 3; do tego czasu w polu RUNDY podaję oba wyniki bez wyboru.

4. PRZYJMUJĘ — błędny opis w r2. `14-operator-r2.md` napisał, że „`10-operator-r1.md` pozostaje bez zmian”. To nieprawda: commit `2cecd57edc` (obrona r1) zmienił ten plik (`git show --stat`: 22 linie zmienione, 2 usunięte). Zmiany: w sekcji „Wniosek dotyczący zakresu” doprecyzowano grep helpera preloadu (zamiast „nie badano szczegółowo”), w sekcji pomiarów zamieniono zdanie o `npm run harness` bez pinu na odsyłacz do obrony r1, dopisano sekcję „Obrona r1: harness z pinem i zgodność target/ES”. Wnioski r1 (zakres dev-only, brak zmian zależności) nie zostały odwrócone. Korekta zapisana tutaj; plik `14-operator-r2.md` nie został zmieniony w tej rundzie.

## Minimalne wymagania przeglądarek (zarzut 1)

Źródła: tarballe npm `vite@6.4.6` i `vite@8.4.6` (pobrane i rozpakowane w `<scratchpad>/k-r2/vt/`, bez uruchamiania skryptów).

| Wariant | Wartość domyślna Vite (gdyby nie było override) | Stan projektu | Minimum przeglądarek w tym temacie |
|---|---|---|---|
| baza (vite 5.4.21) | nie sprawdzono w tej rundzie | `build.target: 'es2020'` | niezbadane |
| A (vite 6.4.6) | `target: "modules"` → lista `es2020, edge88, firefox78, chrome87, safari14` (`vite-6.4.6/package/dist/node/constants.js:57-62`) | override `es2020` z `vite.config.ts:15` nadpisuje listę | nie zmapowano es2020 na wersje przeglądarek — niezbadane |
| B (vite 8.4.6) | `target: "baseline-widely-available"` → `chrome111, edge111, firefox114, safari16.4, ios16.4` (`vite-8.4.6/package/dist/node/chunks/node.js:12464-12470`) | override `es2020` z `vite.config.ts:15` nadpisuje wartość domyślną | nie zmapowano es2020 na wersje przeglądarek — niezbadane |

Wnioski:
- Obecny projekt (`build.target: 'es2020'`, bez zmian w A i B: `git diff` pliku pusty) celowo zawęża składnię do ES2020. Dla A i B minimum przeglądarek wynika z mapowania `es2020` w esbuild/rolldown, którego ta runda nie zmierzyła. Zmierzono wyłącznie składnię (zarzut 2).
- Gdyby override usunięto, domyślne cele to: A → chrome87 / edge88 / firefox78 / safari14; B → chrome111 / edge111 / firefox114 / safari16.4 / ios16.4. To jest różnica w minimum przeglądarek, którą właściciel powinien znać przy wyborze A lub B. Nie jest to zalecenie zmiany targetu.
- Webview natywnej aplikacji Tauri (WebKitGTK na Linux, WebView2 na Windows, WKWebView na macOS): minimalnych wersji nie zbadano, nie uruchomiono natywnej aplikacji (zgodnie z dyspozycją). NIEZBADANE.

## Dowód parsera ES2020 (zarzut 2)

Skrypt: `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/16-es-check.mjs`
Log: `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/16-es-check.txt`

Wynik (acorn 8.19.2, `ecmaVersion 2020`, `sourceType module`):
- dist-base/assets: 9 plików `.js`, niesparsowane 0;
- dist-A/assets: 9 plików, niesparsowane 0;
- dist-B/assets: 10 plików, niesparsowane 0.
- Kontrola ujemna 1: dist-base przy ecmaVersion 2019 → niesparsowane 8 z 9 (skrypt wykrywa składnię ES2020).
- Kontrola ujemna 2: plik `let a; a ??= 1;` przy ES2020 → `Unexpected token (1:11)`.

Bundle (`k-r1/dist-{base,A,B}`) są poza repo i nie są częścią allowlisty; log podaje ścieżki. Odtworzenie: skopiować skrypt obok katalogu z `node_modules` zawierającym `acorn@8.19.2` i uruchomić `node 16-es-check.mjs <katalog-assets> 2020`. Dla pełnej odtwarzalności bundli: `vite build --outDir <poza repo>` w `src-tauri/frontend-v2` po `npm ci` danego wariantu (procedura w 14-operator-r2.md).

## Kontrola zakresu

- Zmieniono wyłącznie katalog runu: `16-obrona-r2.md`, `16-es-check.mjs`, `16-es-check.txt`.
- `package.json`, lock, `vite.config.ts`, `gra/`, `gra-robocza/`: bez zmian (`git status` przed zapisem czysty).
- Nie uruchamiano `npm run build` ani `npm run dev` w `gra/`; nie uruchamiano Cargo (zmiany tylko frontend, brak CARGO_TARGET_DIR do usunięcia); nie uruchamiano natywnej aplikacji Tauri.
- Brak push, merge, PR, deploy.

## BLOKADY

Brak blokad technicznych. Decyzja poza tematem: limit rund (zarzut 3) — właściciel lub orkiestrator. Wybór wariantu A/B/C i zakres gra/ — bez zmian od r2.

RUNDY: 2/<limit do decyzji: 5 wg 00-dispatch.md i procedury; 10 wg zlecenia rundy 2>. Zużyte: 2.
NASTĘPNY KROK: Decyzja orkiestratora o limicie rund przed rundą 3; następnie Evaluator weryfikuje 16-obrona-r2.md (dowody: 16-es-check.txt, tabela targetów z tarballi vite). Bez merge, bez push.
DEPLOY/PUSH: NIE WYKONANO
