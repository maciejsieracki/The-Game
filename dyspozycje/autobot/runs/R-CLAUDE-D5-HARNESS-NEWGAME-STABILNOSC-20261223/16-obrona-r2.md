# 16-obrona-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223
GOAL: Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.
ZMIANY/COMMIT: Obrona R2 na gałęzi `claude-wip/d5-newgame-stab` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-newgame-stab`). SHA końcowego commita w polu `commit` wyniku (nie w treści commita). Przed Obroną gałąź miała tip `d315d8a98`; po przebazowaniu na `origin/rust-port-wip/civ3-claude-20261220` (7ca13db73) tip `0a2a5d0e4`. Różnica tych dwóch SHA to wyłącznie `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (zmiana z origin); `src-tauri/` i `gra/` identyczne (`git diff --stat d315d8a98 0a2a5d0e4`). Pliki zmienione w tej Obronie (allowlista R2):
- `src-tauri/frontend-v2/tools/dom-harness/capture-settle.mjs`: nagłówek komentarza przeformułowany (tylko komentarze, bez zmiany kodu): obszar i skutek przerysowania zmierzone w CI; mechanizm oznaczony jako hipoteza; element DOM nieustalony; wprost zaznaczony wariant pomiaru CI (gałąź diag 44b0f593a) i fakt, że kod z tego commita nie był mierzony w warunkach awarii.
- `src-tauri/frontend-v2/README.md`: akapit „Cause” przepisany tak samo (obszar i skutek zmierzone, mechanizm hipoteza, element nieustalony, liczby 43/100 i 0/100 przypisane do ramienia diag, K7 wymagane dla kodu z tego commita).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223/14-operator-r2.md`: poprawione dwa wpisy K6 (M35, M36) do liczby i rodzaju różnic zmierzonych lokalnie; linia 7 (baza) nie była aktualizowana.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223/16-obrona-r2.md`: ten raport.
Nie zmieniono: kod harnessu (run-repin-ui2f.mjs, forceFullRepaint, testy), `expected-newgame-diffs.json`, progi, `.github/workflows/frontend-v2.yml`, `src/`, `gra/`, Rust, ZADANIA-DZIALOW.md, DZIALY.md. Nic nie wypchnięto.

TESTY (po wszystkich zmianach, worktree na 0a2a5d0e4 + edycje Obrony; Chromium 159 `/usr/bin/google-chrome`, HeadlessChrome):
- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs tools/native-harness/*.test.mjs` (w `src-tauri/frontend-v2`): 90/90 pass, 0 fail.
- `node --test tools/dom-harness/capture-settle.test.mjs tools/dom-harness/png-diff-map.test.mjs`: 14/14 pass.
- `npm run typecheck:harness`: rc 0.
- `actionlint .github/workflows/frontend-v2.yml`: rc 0 (plik bez zmian w tej Obronie).
- `git diff --check` (worktree względem 7ca13db73, także przed commitem): rc 0.
- `npm run harness:newgame` (pełny, 35 scenariuszy): rc 0; oczekiwane 124, known_bug 6, nieoczekiwane 0, nieaktualne 0; log `/tmp/claude-0/s/978716030049/scratchpad/bramka-newgame.log`.
- `npm run harness:i18n`: WYNIK: PASS, rc 0 (log `/tmp/claude-0/s/978716030049/scratchpad/bramka-i18n.log`).
- `npm run harness:mapa-duza`: rc 0, decodeEqualsFull true, clickMismatches 0 (log `/tmp/claude-0/s/978716030049/scratchpad/bramka-mapa.log`).
- K6, mutacja M35 (`src/ui/newGameFlow.ts:996`, `.ec.sel` rgba 28→29): `npm run harness:newgame -- --only k2-epoka` rc 1; NIEOCZEKIWANE: 1 rekord `k2-epoka [DOM:styles 1280x720,360x640]`, bez rekordu PIX, bez katalogu `newgame-diag/` (log `/tmp/claude-0/s/978716030049/scratchpad/m35-k2.log`). Plik przywrócony z kopii `newGameFlow.orig.ts`, `cmp` zgodny, `git diff -- src/` puste.
- K6, mutacja M36 (`src/ui/newGameFlow.ts:1096`, `.ec` padding góra 18→19 px): rc 1; NIEOCZEKIWANE: 3 rekordy — `DOM:styles 1280x720,360x640`, `DOM:layout 360x640`, `PIX:png 1280x720,360x640`; dowód PIX zapisany (`k2-epoka-{1280x720,360x640}-{web,port,diff}.png` + `-diff.json`), przeniesiony do `/tmp/claude-0/s/978716030049/scratchpad/m36-diag/`. Plik przywrócony, `cmp` zgodny, `git diff -- src/` puste.
- Kod harnessu nie zmieniany w tej Obronie, więc pomiary lokalne Operatora R2 (k2-epoka 120/120 rc 0, lokalnie bez awarii z poprawką i bez niej) pozostają aktualne i bez nowego wniosku. Lokalnie awarii nadal nie odtworzono.
- Nie wykonano: pętle 60/100 powtórzeń k2-epoka (ten sam kod co w R2, nic nie zmieniono w kodzie); `npm run typecheck` (pełny, poza harnessem); przebiegi CI (K7).

ODPOWIEDZI NA ZARZUTY EWALUATORA (15-evaluator-r2, ustalenia 1–5):
1. PRZYJMUJĘ — zarzut trafny; naprawione w komentarzu i w README (bez zmiany kodu i baz). Dowód: `capture-settle.mjs` linie 4–16 (nagłówek „ZMIERZONY OBSZAR I OBRAZ” / „ZMIERZONY SKUTEK PRZERYSOWANIA” / „MECHANIZM — HIPOTEZA ZGODNA Z POMIAREM, NIE POTWIERDZONA … Nie ustalono, który element DOM daje różnicę; uzupełnić z artefaktu K4”); `README.md` akapit „Cause, as measured in CI, not reproduced locally …” („The mechanism … is a hypothesis … The DOM element that produces the difference is not identified yet”). Stara fraza „Chromium zostawia … wynik zależny od historii” w tej formie jako ustalony fakt usunięta z obu miejsc; grep po `historii|histor` w `capture-settle.mjs` i README nie zwraca już twierdzeń o przyczynie.
2. PRZYJMUJĘ — zarzut trafny; naprawione w komentarzu i w README. Zweryfikowano źródło liczb: `git show 44b0f593a:src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs`, linie ok. 390–399: ramię `DIAG_ARM === 'repaint'` robi display:none, dwie klatki RAF, przywrócenie stylu, bez zapisu przewinięć i fokusu, a `doms.push(... SER)` jest PO przerysowaniu. W `d315d8a98` (teraz `0a2a5d0e4`) `run-repin-ui2f.mjs` linie 390–395: `settleForCapture`, potem `SER` PRZED `forceFullRepaint` (linia 394). Różnica jest więc realna, nie kosmetyczna. Dowód zmian: `capture-settle.mjs` linie 8–12 (ramię pomiaru CI nazwane, z gałęzią, SHA, runem i różnicami) oraz linie 24–26 („STATUS DOWODU DLA TEGO KODU … NIE był mierzony w warunkach awarii … K7”); README: „the arm without repaint failed 43/100, the arm with a full repaint … failed 0/100 … That repaint arm did not save and restore scroll or focus and serialized the DOM after the repaint … needs a CI measurement on the exact SHA after push by the team (K7)”. Wybrano wariant „d315 wymaga pomiaru po pushu (K7)”; nie wybrano pomiaru przed READY, bo dział i tak musi wypchnąć gałąź do CI.
3. PRZYJMUJĘ — zarzut trafny i wymóg R2-3 („najnowszy z origin w chwili pracy”) był niespełniony mimo spełnionego minimum. Wykonano `git rebase 7ca13db73` (lokalnie, bez push): 5 commitów przeniesionych, bez konfliktów. Tip przed: `d315d8a98`; po: `0a2a5d0e4`. `git diff --stat d315d8a98 0a2a5d0e4` = tylko `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (zmiana z origin, 10+/8−); `src-tauri/`, `gra/` bez różnicy. Wszystkie bramki powyżej wykonane już na przebazowanej gałęzi.
4. PRZYJMUJĘ — zarzut trafny, bez zmiany w tej rundzie, zgodnie z zaleceniem Evaluatora i R2-4. Dowód stanu: `.github/workflows/frontend-v2.yml` linie 61–64 — krok `node --test` ma jawną listę plików (`src/controller/languageSetting.test.mjs`, `src/main.language.test.mjs`, `src/controller/localizedError.test.mjs`, …) i nie zawiera `tools/dom-harness/*.test.mjs`. Testy helperów wejdą do CI przez wyszukiwanie plików w poz. 28 (decyzja w R2-4, poza allowlistą tej rundy). Testy działają lokalnie: 14/14 (helpery) i 90/90 (wszystkie `tools/**`).
5. PRZYJMUJĘ — zarzut trafny; poprawiono w `14-operator-r2.md` linie 34–35 (wpis K6) zamiast czekać na następną rundę. Pomiar Obrony (logi w scratchpadzie, patrz TESTY): M35 = 1 NIEOCZEKIWANA różnica DOM:styles (oba viewporty w jednym rekordzie), bez PIX, bez zapisu `newgame-diag/`. Raport Operatora twierdził „2 NIEOCZEKIWANE (DOM + PIX)”, czyli błąd. Przy okazji ten sam błąd stwierdzono dla M36: rzeczywiście 3 rekordy (DOM:styles, DOM:layout 360x640, PIX), a nie 2. Wpis M36 w `14-operator-r2.md` także poprawiony. Historyczny `10-operator-r1.md` (runda 1, linia 32) nie został zmieniony — zachowany jako zapis rundy 1, z zastrzeżeniem, że tamtejsze liczby M36 są nieprecyzyjne.

KRYTERIA KOŃCA po Obronie:
- K1: częściowo. Obszar (górny pasek k2-epoka, bbox x 35–733, y 1–73) i skutek przerysowania są zmierzone w CI działu; mechanizm to hipoteza; element DOM nieustalony — uzupełnić z artefaktu K4 po pierwszym CI-fail lub z diag-gałęzi działu.
- K2: bez zmian względem R2 (przerysowanie przed każdym zrzutem, wszystkie scenariusze z `png`, obie strony; bez stałych opóźnień).
- K3: spełnione. Bez progu, bez ponawiania, baza i liczby oczekiwane nietknięte (`expected-newgame-diffs.json` bez zmian).
- K4: spełnione z rundy 1; potwierdzone w M36 (`newgame-diag/` z web/port/diff PNG i `-diff.json`).
- K5: NIE ZAMKNIĘTE na dokładnym SHA. Dowód częstości (43/100 bez przerysowania, 0/100 z przerysowaniem) pochodzi z wariantu gałęzi diag `44b0f593a`, nie z kodu tego commita. Lokalnie awarii nie odtworzono. Wymagany pomiar CI na SHA po pushu (K7).
- K6: spełnione lokalnie na tym SHA: M35 czerwony (1 DOM), M36 czerwony (3, w tym PIX).
- K7: NIE WYKONANO (push i przebiegi CI wykonuje dział).

BLOKADY:
1. K7 — push gałęzi i pomiar CI na dokładnym SHA (częstość awarii przed/po dla kodu tego commita) wykonuje dział. Bez tego nie wystawiać READY_FOR_DEPLOY.
2. K1 — element DOM dający różnicę nieustalony; do uzupełnienia z artefaktu K4 (`newgame-diag/k2-epoka-1280x720-diff.json` i PNG).
3. K5 — dowód częstości dotyczy wariantu diag, nie kodu commita (patrz K5 wyżej).
4. Poza allowlistą tej rundy, bez zmiany: testy helperów nie są w kroku `node --test` CI (poz. 28).
5. Atrybucja commita: zgodnie z systemową regułą atrybucji (Claude Haiku 5.5), a nie z linią `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu; tak samo jak w rundzie 1. `Claude-Session` bez zmian.
6. `15-evaluator-r2.md` jest nieśledzony w gałęzi (artefakt Evaluatora); nie został dołączony do commita Obrony.

RUNDY: 2/5 (Obrona w ramach rundy 2; ten raport nie zużywa nowej rundy).

NASTĘPNY KROK: Evaluator (kolejna ocena) i Final Control na SHA commita Obrony; dział: push gałęzi i przebiegi CI harness:newgame (K7) na tym SHA, z pomiarem częstości przed/po i artefaktem K4 przy porażce. Bez tego nie wystawiać READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
