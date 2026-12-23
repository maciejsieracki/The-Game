# 14-operator-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223
GOAL: Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.
ZMIANY/COMMIT: jeden commit na gałęzi lokalnej `claude-wip/d5-newgame-stab` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-newgame-stab`); SHA w polu `commit` wyniku (SHA nie może być wpisany do treści commita, który go zawiera). Gałąź przebazowana na `origin/rust-port-wip/civ3-claude-20261220` (1f3686a84, zawiera 0bd2ba4f7). Przebazowanie zmieniło SHA commitów z rundy 1 i dispatchu; nic nie wypchnięto. Pliki (allowlista R2 + `.gitignore`):
- `src-tauri/frontend-v2/tools/dom-harness/capture-settle.mjs`: przepisany. `forceFullRepaint()` (R2-1): zapis przewinięć elementów i okna, fokusu i zaznaczenia w polu; `documentElement.style.display = 'none'`; dwie klatki RAF; przywrócenie poprzedniej wartości i usunięcie pustego atrybutu `style`; przywrócenie przewinięć, fokusu i zaznaczenia; dwie klatki RAF. `settleForCapture()` czeka tylko na `document.fonts.ready` (uzasadnienie w komentarzu: warunek deterministycznego układu tekstu, nie część poprawki). Usunięte: `img.decode()` (błędna diagnoza z rundy 1) i czekanie na animacje (pomiar: wyłączone animacje 41/100, bez wpływu).
- `src-tauri/frontend-v2/tools/dom-harness/capture-settle.test.mjs`: przepisany pod nowe funkcje, 6 testów (kolejność display/RAF, przywrócenie niepustego `style`, przewinięcia elementów i okna, fokus i zaznaczenie, brak zmian bez utraty fokusu).
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs`: przed każdym zrzutem PNG (wszystkie scenariusze z `png`, obie strony) wywołanie `forceFullRepaint`, po serializacji DOM (DOM nie jest zmieniany przed porównaniem). Wynik przerysowania trafia do dowodu PIX (`extra.repaint`). Komentarze zaktualizowane. Próg 0, baza `expected-newgame-diffs.json` i liczby oczekiwane bez zmian (plik nietknięty).
- `src-tauri/frontend-v2/README.md`: opis stabilności zrzutów zgodny z przyczyną i pomiarami CI (bez błędnej diagnozy).
- `src-tauri/frontend-v2/.gitignore` (R2-4): dopisany `newgame-diag/`.
- `.github/workflows/frontend-v2.yml`: bez zmian w tej rundzie (krok artefaktu z rundy 1 zostaje; poz. 28 nie ruszany).
- Nie zmieniono: `gra/`, `src/`, `expected-newgame-diffs.json`, progów, `mutate-repin-ui2f.mjs`, Cargo.

PRZYCZYNA (dowód: DOPISEK 2026-12-23 18:13 UTC w 00-dispatch.md, runy CI 51396109692, 51398920687, 51401537708 działu; przyjęte bez szukania innej przyczyny):
- k2-epoka, 1280×720: Chromium zostawia w górnym pasku (y 1–73, x 35–733) wynik zależny od historii rysowania poprzednich kroków. Dwa stałe obrazy (6cf80d2a, 2a25d472), każdy stały w czasie, po obu stronach (web 2a25d472 w 16/80, port w 25/80). 4014 px różnicy, 1839 px o 1 poziom koloru. 360×640 zawsze zgodne.
- Pomiar CI, 100 prób k2-epoka na ramię: bez zmian 43 awarie; `--disable-partial-raster` 29; wyłączone animacje i przejścia od wczytania 41; pełne przerysowanie przed zrzutem 0 (200/200 zrzutów to 6cf80d2a).
- Czekanie nie zmienia wyniku. Nie jest to błąd gry ani niedokończone dekodowanie obrazu.
- Element, który daje różnicę, na poziomie DOM nie został zidentyfikowany lokalnie; obszar potwierdzony pomiarem CI (górny pasek). Dowód na poziomie elementu: `-diff.json` z artefaktu K4 w CI.

TESTY (lokalnie, Chromium 159.0.0.0 HeadlessChrome; CI używa 153; bez obciążenia celowego, hostem dzieli zasoby inny temat):
- `node --test tools/dom-harness/capture-settle.test.mjs tools/dom-harness/png-diff-map.test.mjs`: 14/14 OK.
- `node --test` wszystkich `tools/**/*.test.mjs` (10 plików): 90/90 OK.
- `npm run harness:i18n`: rc 0.
- `npm run harness:mapa-duza`: rc 0.
- `npm run typecheck:harness`: rc 0.
- `actionlint .github/workflows/frontend-v2.yml`: OK (bez zmian w pliku).
- `git diff --check`: OK.
- `npm run harness:newgame`, pełny, 2 przebiegi (R2-5): rc 0 oba; wall 79 s i 88 s; user 20,2 s i 19,4 s; sys 9,4 s i 9,1 s. Scenariuszy 35, zrzutów PNG 24×2, pageerror+console.error 0, oczekiwane 124, known_bug 6, NIEOCZEKIWANE 0, NIEAKTUALNE 0.
- `k2-epoka` (`--only k2-epoka`), po poprawce: 20 prób (rc 0 × 20) i osobno 100 prób (rc 0 × 100). Razem 120/120.
- Kontrola A/B lokalnie (ten sam kod, bez jednej linii wywołania `forceFullRepaint`, kopia poza repo w `scratchpad/nofix2`): 100 prób k2-epoka, rc 0 × 100. Lokalnie awaria nie występuje ani bez poprawki (0/100), ani z poprawką (0/100), zgodnie z wcześniejszymi 180 przebiegami z rundy 1.
- K6, mutacje wizualne ekranu epoki (skrypt poza repo `scratchpad/mut-scratch.mjs`, kopia źródeł, wzorzec jak `mutate-repin-ui2f.mjs`):
  - M35 (kolor `.ec.sel` 1 jednostka RGB, `src/ui/newGameFlow.ts:996`): EXIT 1, 1 NIEOCZEKIWANA różnica (DOM:styles, obejmuje 1280x720 i 360x640), bez różnicy PIX, bez zapisu `newgame-diag/`. Poprawiono z pierwotnego „2 NIEOCZEKIWANE (DOM + PIX)” wg pomiaru Obrony R2 (`16-obrona-r2.md`, log `m35-k2.log`).
  - M36 (`.ec` padding góra +1 px, `src/ui/newGameFlow.ts:1096`): EXIT 1, 3 NIEOCZEKIWANE (DOM:styles, DOM:layout 360x640, PIX 1280x720 i 360x640), dowód PIX zapisany. Poprawiono z pierwotnego „2 NIEOCZEKIWANE (DOM + PIX)” wg pomiaru Obrony R2 (log `m36-k2.log`).
- Cargo: nie uruchamiano (brak zmian w Rust), nic do usunięcia. Aplikacja Tauri nie uruchamiana.

K-KRYTERIA:
- K1: częściowo. Obszar różnicy i jego pochodzenie (górny pasek k2-epoka, historia rysowania) są na dowodzie CI działu. Element w DOM nieustalony; do uzupełnienia z artefaktu K4 po pierwszym CI-fail lub z diag-gałęzi działu.
- K2: spełnione dla wszystkich scenariuszy z `png` i obu stron (przerysowanie przed każdym zrzutem). Bez stałych opóźnień.
- K3: spełnione. Bez progu, bez ponawiania, baza i liczby oczekiwane nietknięte.
- K4: spełnione z rundy 1 (dowód PIX web/port/diff + JSON z `repaint` i `settle`; artefakt w workflow tylko przy porażce, 7 dni).
- K5: nie da się wykazać lokalnie (0/100 bez poprawki i 0/100 z poprawką; lokalne przebiegi nie odtwarzają awarii). Zaliczenie wynika z pomiaru CI działu: ten sam układ 43/100 awarii bez przerysowania, 0/100 z przerysowaniem (reguła przeciw samooszukiwaniu spełniona w CI, nie lokalnie).
- K6: spełnione (M35 i M36 czerwone).
- K7: NIE WYKONANO (przebiegi CI na gałęzi po pushu przez dział).

R2-1..R2-5: wykonane (R2-1 w `capture-settle.mjs` i `run-repin-ui2f.mjs`; R2-2 usunięcie błędnej diagnozy z `capture-settle.mjs`, README i komentarzy, przyczyna i liczby wpisane; R2-3 przebazowanie na 1f3686a84, zawiera 0bd2ba4f7; R2-4 testy helperów w `tools/dom-harness/*.test.mjs` (wejdą do CI przez wyszukiwanie plików z poz. 28, nie dodawano kroku), `newgame-diag/` w `.gitignore`; R2-5 pomiary lokalne jak wyżej).

BLOKADY:
1. K7 — przebiegi CI na gałęzi wymagają pushu przez dział. NIE WYKONANO.
2. K5 lokalnie niewykazywalne (patrz wyżej); dowód CI działu jest jedynym dowodem częstości przed/po.
3. K1 — element w DOM nieustalony lokalnie.
4. Poza allowlistą, bez zmiany: testy nowych helperów nie są w liście `node --test` kroku CI (zależą od poz. 28); `mutate-repin-ui2f.mjs` nie zawiera M35/M36 (mutacje uruchamiane skryptem poza repo).
5. Odchylenie od dispatchu: linia `Co-Authored-By` w commicie to `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową (jak w rundzie 1), a nie `Claude <noreply@anthropic.com>` z dispatchu. `Claude-Session` bez zmian.
6. Jedna próba usunięcia katalogu w scratchpadzie (przygotowanie kopii kontrolnej) została zablokowana przez kontrolę bezpieczeństwa; nie wykonano; kopię utworzono innym sposobem (katalog nie istniał, nic nie usunięto).

RUNDY: 2/5 (zużyte: 2; ostatni werdykt: runda 1 DECISION_REQUIRED; w rundzie 2 wykonano R2-1..R2-5 i K6, nie wystawiono werdyktu Evaluatora).

NASTĘPNY KROK: Evaluator i Final Control na tym SHA. Dział: push gałęzi i przebiegi CI harness:newgame (K7), z artefaktem K4 przy porażce, i pomiar częstości na gałęzi. Bez pushu i bez decyzji właściciela nie wystawiać READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
