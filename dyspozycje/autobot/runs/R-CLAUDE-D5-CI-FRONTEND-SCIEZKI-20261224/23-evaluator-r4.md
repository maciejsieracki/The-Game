# 23-evaluator-r4 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość (dopisek D5 r4: skaner i wyjątki usunięte, zostaje probe w czasie działania i porównanie z paths)
OCENIANY COMMIT: 5c88ba20cc31f67729a7f70e91678d65e5a0f82c (gałąź claude-wip/d5-frontend-sciezki)
ŚRODOWISKO OCENY: świeży worktree --detach w scratchpad (usunięty na końcu), npm ci w src-tauri/frontend-v2, node 22.24.0. Bez push, merge, PR, zmian w gra/ i bez commitów.

## ZMIANY/COMMIT

Allowlista, zakres r4 (dddb61c1b..5c88ba20c, 8 plików): zgodna.
- `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths.{mjs,test.mjs,probe.mjs,probe-hooks.mjs}`, `tools/bramki-przed-push.map.json`, `dyspozycje/.../22-operator-r4.md`; usunięty `check-frontend-ci-paths.exceptions.json`.

Zakres względem wip-tip 8f365db53 (18 plików, łącznie z r1–r3): zgodny z allowlistą, w tym `tools/bramki-przed-push.test.mjs` i raporty runs/. Zero zmian w `gra/`. Dyspozycja mówi o bazie 290eb9f81, ale diff względem niej obejmuje 948 plików z dołączonego wip (dopisek r4 nakazał dołączenie); to nie jest zarzut wobec tematu.

Zmierzone: `paths` push i pull_request identyczne (po 15 wpisów). Strażnik 110 linii, test 127, probe 41, hooks 25 = 303 linie (cel z dopisku „rząd 250" nieosiągnięty; operator to odnotował).

## FINDINGS (do naprawy przez Operatora, ta sama gałąź, runda 5/5)

1. `.github/workflows/frontend-v2.yml:109,124,132,138,146,156,178,185,198` — `env: NODE_OPTIONS: --import=...` ZASTĘPUJE ambientowe NODE_OPTIONS w 9 krokach node. W tym środowisku ambient = `--use-openssl-ca --max-old-space-size=8192`. Po zastąpieniu limit sterty spada do domyślnych 2 GB i `src/main.newgame-error.test.mjs` kończy się `FATAL ERROR: Reached heap limit` (reprodukowane: pełny krok 1 raz, izolowany plik 2 razy; ten sam plik z ambientem dopisanym przechodzi 21/21, a z probe i limitem 8000 MB też 21/21). Nie wynika to z samego probe. Poprawka: nie zastępować, tylko dopisać. Najprościej: przenieść krok `Start the read log` za `npm ci` i zapisać do `$GITHUB_ENV` wartość `NODE_OPTIONS=${NODE_OPTIONS:-} --import=${GITHUB_WORKSPACE}/src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs` oraz `CI_PATHS_PROBE_LOG`, a potem usunąć `NODE_OPTIONS:` z 9 kroków. Nie sprawdzono, czy runner GitHub ustawia NODE_OPTIONS; nawet jeśli nie, zastępowanie jest błędem.
   Dodatkowo: `22-operator-r4.md:99` (BLOKADA 2) pisze, że pomiar dopisywał ambient i to usuwa błąd, ale zatwierdzony workflow nadal zastępuje. Raport i commit się rozjeżdżają.

2. `22-operator-r4.md:47` — liczba „przed 37, po 40 (+3, wszystkie trzy to commity zmieniające src-tauri/src/gpu3d/*.rs)" nie jest odtwarzalna. Mój przelicznik: `git rev-list --first-parent -100` na FETCH_HEAD (origin rust-port-wip/civ3-claude-20261220); dla każdego commitu `git diff --name-only c^ c`; dopasowanie wzorców w semantyce GitHub `paths`. Wynik: wip-tip (8 wpisów) 23 → 5c88ba20c (15 wpisów) 36, czyli +13. Względem stanu dddb61c1b (r3, 26 wpisów) 34 → 36. Z 13 nowych uruchomień: 9 tylko przez `.github/workflows/**` (nowe wyzwolenie od zmian w workflowach), 2 tylko przez `src-tauri/src/gpu3d/*.rs` (89503c1c8, b40cf0f4c), 2 mieszane (63f633d5b, fd0740bcd). Teza „wszystkie trzy to gpu3d" jest błędna. Poprawka: przeliczyć, podać bazę i metodę, a koszt glob `.github/workflows/**` opisać jako świadomą decyzję.

3. `src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs:64` (`within(feDir, abs)` — przodkowie frontend-v2 pomijani bez komentarza) i `:66` (`!existsSync(abs)` — sonda nieistniejącego pliku poza paths nie daje błędu). Zweryfikowane: test z `existsSync(new URL('../../../NOT-A-FILE-XYZ.md', ...))` poza paths nie czerwieni strażnika. Dopisek r4 pkt 1 wymaga krótkiej reguły z powodem w skrypcie, a tu go nie ma; F2 mówi, że ścieżki nierozstrzygnięte nie mogą być po cichu pomijane. Test `check-frontend-ci-paths.test.mjs:49` utrwala tę lukę. Poprawka: komentarz z uzasadnieniem przy obu warunkach albo rejestrowanie sond istnienia z wymogiem wpisu w paths; zmienić test tak, żeby asercja odpowiadała wybranemu zachowaniu.

## TESTY I BRAMKI (wyniki własne)

- Test kroku „Testy”, pełny (78 plików, 711 testów), ambient zachowany i probe dopisany: 709 pass, 1 fail (`main.mapState.test.mjs:554`, patrz NOTY). Strażnik na tym logu: 84 odczyty poza frontend-v2, 0 niepokrytych, rc=0.
- Ten sam krok bez probe: 710 pass, 0 fail, 1 skipped.
- Sześć kroków node z probe (`harness:i18n`, `typecheck:harness`, `check`, `typecheck`, `harness:mapa-duza`, `harness:newgame`): wszystkie rc=0. Strażnik na logu: 162 odczyty, 0 niepokrytych, rc=0.
- Cross-check strace (`-f -e trace=file`) tych sześciu kroków: 62 repo-ścieżki poza frontend-v2. Probe widział wszystkie oprócz dwóch przodków katalogowych (`src-tauri`, `rust-port/engine`), które strażnik pomija celowo (finding 3). Repo-testy nie używają async fs (grep: brak `fs/promises`, `readFile(` async, `opendir`).
- F2/F3 mutacje (własne):
  - nowy test czyta `README.md` poza paths → probe + strażnik rc=1 „read outside paths: README.md (read by src/zz-eval-mut.test.mjs)”;
  - workflow bez `src-tauri/src/gpu3d/**` w obu triggerach → czerwono (niepokryty `testdata/map-press.json`);
  - bez wpisu tylko w push → „paths of push and pull_request differ” + czerwono.
- `node --test tools/check-frontend-ci-paths.test.mjs`: 8/8 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 46/46 pass. `bramki-przed-push.mjs --plan --base dddb61c1b` dobiera `frontend-v2-typecheck` i `frontend-ci-sciezki-testy` dla zmian.
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `git diff --check dddb61c1b 5c88ba20c`: rc=0.
- `tools/i18n/check-new-code-en.mjs --base dddb61c1b --head 5c88ba20c --mode error`: 0 trafień na 250 linii.
- Brak odwołań w repo do usuniętego `check-frontend-ci-paths.exceptions.json`.
- Cargo nie uruchamiano (nie dotyczy zakresu). Nie uruchamiano natywnej aplikacji Tauri.

## NOTY (nie są findings do Obrony)

- Flake `src/main.mapState.test.mjs:554` („each gesture on the map closes…”): `callsOf` czeka stałe 40 ms (linia 196–199). Mój pomiar pełnego kroku: z probe 1 fail w 2 przebiegach, bez probe 0 fail w 1 przebiegu. Izolowany plik: 4/4 pass z probe i 4/4 bez. Raport operatora: 2/6 z probe, 0/4 bez. Łącznie z probe 3/8, bez 0/5; próba za mała na wnioski statystyczne. Test jest poza allowlistą, zależy od czasu i pada pod obciążeniem. Decyzja dla Final Control: osobny temat (czekanie na zdarzenie zamiast okna czasowego) albo akceptacja z notą. Nie jest wadą r4 w sensie kodu strażnika, ale to CI-krok, w którym test będzie się czasem wywalał.
- Narzut czasu probe: nie mierzyłem w powtórzeniach (operator: +2% CPU user+sys przy 3+3 przebiegach). Nie kwestionuję, nie potwierdzam.
- Commit ma `Co-Authored-By: Claude Haiku 5.5` zamiast `Co-Authored-By: Claude` z dispatchu. Zgodnie z atrybucją systemową; operator odnotował różnicę.
- Odczyty nie-node (esbuild w procesie Go, Chromium) nie zostały zmierzone poza sześcioma krokami strace w tej sandboxie; na runnerze GitHub nie sprawdzono.
- F6 (przebieg CI po pushu): NIE WYKONANO (zgodnie z dispatchem, bez pushu).

## BLOKADY

Brak blokad technicznych oceny. Powody FAIL: finding 1 (zastępowanie NODE_OPTIONS, reprodukowany OOM, raport opisuje inną wersję workflow niż commit) i finding 2 (liczby F1 w raporcie nie odtwarzają się). Finding 3 to odstępstwo od reguły z dopisku.

## RUNDY

4/5 (ocena r4). Po FAIL zostaje 1 runda (5/5). Po r5 bez PASS: LIMIT-5-EXCEEDED i decyzja właściciela.

## NASTĘPNY KROK

Operator r5 (ten sam ID, ta sama gałąź): naprawić findings 1–3 w worktree tematu, zaktualizować 22-operator-r4 (liczby F1 i BLOKADA 2) albo dopisać 24-operator-r5 z korektą. Następnie Evaluator r5 z tym samym sposobem pomiaru. Decyzja FC w sprawie flake'a mapState (NOTY).

DEPLOY/PUSH: NIE WYKONANO
