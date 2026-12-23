# 10-operator-r1 — R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223
GOAL: Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.
ZMIANY/COMMIT: jeden commit na gałęzi `claude-wip/d5-newgame-stab` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-newgame-stab`); SHA podany w polu `commit` wyniku (SHA nie może być wpisany do treści commita, który go zawiera). Allowlista zachowana. Pliki:
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs`: przed każdym zrzutem `settleForCapture` zamiast ręcznego czekania (`complete` + 2 RAF); zapis dowodu PIX (web/port/diff PNG + JSON) przy nieoczekiwanej różnicy zrzutu, do `--diag-dir` (domyślnie `newgame-diag/`); opcja diagnostyczna `--cpu-throttle N` (CDP). Porównanie, próg 0, baza `expected-newgame-diffs.json` i liczby oczekiwane bez zmian.
- `src-tauri/frontend-v2/tools/dom-harness/capture-settle.mjs` (+ `.test.mjs`): nowy pomocnik — fonty, `img.decode()` dla każdego obrazu, skończone animacje/przejścia CSS (nieskończone pomijane), 2 klatki RAF. Bez stałych opóźnień i progów.
- `src-tauri/frontend-v2/tools/dom-harness/png-diff-map.mjs` (+ `.test.mjs`): nowy pomocnik — dekoder/enkoder PNG (zlib), mapa różnic (bbox, siatka 64 px), obraz różnic, `writePixDiagnostics`.
- `src-tauri/frontend-v2/README.md`: opis stabilności zrzutów i dowodu PIX.
- `.github/workflows/frontend-v2.yml`: jeden nowy krok na końcu joba — `actions/upload-artifact@v4`, `if: failure()`, ścieżka `src-tauri/frontend-v2/newgame-diag/`, `retention-days: 7`, `if-no-files-found: ignore`. Krok harnessu i pozostałe kroki nietknięte.
- Nie zmieniono: `gra/`, `src/`, `expected-newgame-diffs.json`, progów, `mutate-repin-ui2f.mjs`.

TESTY:

Przed zmianą (kod bazowy, Chromium lokalny 159.0.0.0; CI używa 153.0.8010.12):
- `k2-epoka`, bez obciążenia: 60/60 przebiegów OK (rc 0).
- `k2-epoka`, 8 pętli CPU (obciążenie na 4 rdzeniach, równoległe tematy): 60/60 OK.
- `k2-epoka`, CDP `Emulation.setCPUThrottlingRate` 6×: 30/30 OK; 20×: 30/30 OK.
- Pełny `npm run harness:newgame`: 7 przebiegów, wszystkie rc 0 (3 z nich równolegle, czas ok. 190 s/przebieg przy obciążeniu hosta ~20).
- Eksperyment czasowy (8 przebiegów z 0 ms i 8 z 400 ms dodatkowego czekania przed zrzutem): sha256 PNG web i port identyczne we wszystkich 16 przebiegach (jeden hash `56518fe6…`).
- Sonda: po `DRIVER` obraz tła `.hero-bg img` (1672 px, data: URL) ma `complete=true`, dekodowanie zajmuje 0,4–0,7 ms (k1 i k2, web i port).
- Razem przed zmianą lokalnie: 180 przebiegów k2 i 7 pełnych, 0 awarii.
- CI (dane z zadania, potwierdzone logiem runu 51375830713, job `Typecheck i harness:mapa-duza`): 3 z 15 przebiegów padło, zawsze `k2-epoka [PIX:png 1280x720]` jako NIEOCZEKIWANE, `brak wpisu w bazie`; DOM wszystkich scenariuszy zgodny; `k1-intro` i pozostałe OK; `pageerror+console.error=0`.

Po zmianie:
- `k2-epoka`: 60/60 OK (rc 0), lokalnie, bez obciążenia.
- Pełny `npm run harness:newgame`: 5/5 przebiegów rc 0 (z bazą oczekiwanych różnic, `nieoczekiwane=0`, `nieaktualne=0`, pageerror=0).
- K6 (mutacje wizualne ekranu epoki, uruchomione skryptem pomocniczym poza repo, `/tmp/claude-0/s/978716030049/scratchpad/mut-scratch.mjs`, bo `mutate-repin-ui2f.mjs` jest poza allowlistą):
  - M35: kolor zaznaczonej karty `.ec.sel` `rgba(28,24,14,.88)` → `rgba(28,24,15,.88)`: EXIT 1, 2 nieoczekiwane (DOM styles + PIX), dowód zapisany.
  - M36: `.ec` padding góra 18 → 19 px (1 px): EXIT 1, 2 nieoczekiwane (DOM + PIX), dowód zapisany.
- Dowód PIX (K4) zweryfikowany na prawdziwych PNG Chromium: `diff-map` (bbox 301,209–998,397; 23 734 różnych pikseli przy M36, siatka 64 px), obraz różnic poprawnie czytany przez niezależny dekoder (Pillow).
- Bramki:
  - `node --test tools/dom-harness/capture-settle.test.mjs tools/dom-harness/png-diff-map.test.mjs`: 12/12 OK.
  - `node --test` testów z listy CI dla tools (i18n-data-coverage, i18n-overlay, i18n-visible-text, verify-repin-r4-exclusions, verify-repin-ui3-copies): 53/53 OK.
  - `npm run harness:i18n`: PASS (wall 3375 ms, CPU 1661 ms).
  - `npm run harness:mapa-duza`: rc 0 (clickMismatches 0, consoleErrors 0).
  - `npm run typecheck:harness`: rc 0.
  - `actionlint .github/workflows/frontend-v2.yml`: OK.
  - `git diff --cached --check`: OK.
- Cargo: nie uruchamiano (brak zmian w Rust); `CARGO_TARGET_DIR` nie był tworzony, nic do usunięcia.
- `npm ci` w `src-tauri/frontend-v2` własnego worktree (wymagane przez harness; katalog ignorowany przez git).

BLOKADY:
1. K1 NIE SPEŁNIONE (nie da się odtworzyć lokalnie). Lokalnie 0 awarii w 180 przebiegach k2 i 7 pełnych, także przy CPU throttling 20× i 8 pętlach CPU; zrzut nie zależy od czasu (eksperyment 0 ms vs 400 ms). Różnica CI występuje przy Chromium 153 (CI) — lokalnie 159 — i prawdopodobnie zależy od środowiska rastrowania/GPU runnera, którego nie da się tu odtworzyć. Nie zachowano PNG z CI, więc obszar różnicy i element nie są potwierdzone na dowodzie.
   Hipoteza (NIEPOTWIERDZONA): `render()` kreatora wstawia nowy `<img>` z `hero-intro.png` (2 MB, data: URL); w chwili zrzutu bitmapa/raster tła mogła być jeszcze niegotowa, a zrzut różni się tylko obszarem tła pod półprzezroczystymi kartami. Zgodne z obrazem błędu (PIX bez różnicy DOM, tylko k2), ale zweryfikowana sonda dekodowania to 0,4–0,7 ms, więc nie ma na to dowodu lokalnie.
2. K5 NIE SPEŁNIONE w pełnym sensie. Reguła przeciw samooszukiwaniu wymaga pokazania, że ten sam układ bez poprawki pada, a z poprawką nie. Bez odtworzenia przed poprawką nie da się tego pokazać. Wyniki po zmianie (60/60 k2, 5/5 pełnych) są zgodne z poprawką, ale przy częstości CI ok. 20% nie dowodzą naprawy.
3. K7 (przebiegi CI na gałęzi): NIE WYKONANO — wymaga pushu przez dział.
4. Luki poza allowlistą (do decyzji właściciela):
   - Nowe testy (`capture-settle.test.mjs`, `png-diff-map.test.mjs`) nie są w liście `node --test` kroku CI (krok workflow poza allowlistą), więc w CI nie biegną, dopóki nie zostaną dopisane.
   - `newgame-diag/` nie jest w `.gitignore` (poza allowlistą): lokalny nieudany przebieg PIX zostawi nieśledzony katalog.
   - Mutacje M35/M36 nie są w `mutate-repin-ui2f.mjs` (poza allowlistą); są uruchamiane skryptem poza repo.
5. Odchylenie od dispatchu: linia `Co-Authored-By` w commicie ustawiona zgodnie z atrybucją systemową (`Claude Haiku 5.5 <noreply@anthropic.com>`), a nie `Claude <noreply@anthropic.com>` z dispatchu. `Claude-Session` bez zmian.

RUNDY: 1/5 (zużyte: 1; ostatni werdykt: brak — pierwsza runda Operatora; decyzja wymagana: patrz NASTĘPNY KROK).

NASTĘPNY KROK: DECISION_REQUIRED dla właściciela (nie operator sam):
- Czy zamknąć D5-42 na podstawie prewencyjnej poprawki (`settleForCapture`) i dowodu PIX (K4), bez dowodu przed/po (K5), z zamknięciem K1 dopiero po pierwszym CI-failu z artefaktem?
- Albo wymagać przebiegów CI na gałęzi po pushu przez dział (K7), z liczeniem częstości przed/po w CI, zanim uznany zostanie K5.
- Jeśli właściciel zaakceptuje tę gałąź: w następnej rundzie (wymaga zgody na poszerzenie allowlisty) dopisać M35/M36 do `mutate-repin-ui2f.mjs`, testy pomocników do listy `node --test` w CI oraz `newgame-diag/` do `.gitignore`.
- Bez decyzji nie należy wystawiać READY_FOR_DEPLOY ani pushować.

DEPLOY/PUSH: NIE WYKONANO
