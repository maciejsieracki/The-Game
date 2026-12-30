# 28-obrona-r5 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test to pilnuje (obrona r5 po Evaluatorze r5, baza 52e23a46f, gałąź claude-wip/d5-frontend-sciezki).
ZMIANY/COMMIT: poprawki zarzutów 1, 2, 3 i 7 (pliki: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs`, `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/26-operator-r5.md`, ten raport). Logika strażnika, lista `paths`, testy i pliki poza allowlistą bez zmian. Commit: SHA podany w polu `commit` wyniku (commit w gałęzi tematu, bez push).

## Odpowiedzi na zarzuty Evaluatora r5

1. PRZYJMUJĘ — zdanie w `26-operator-r5.md:59` brzmiało „zmierzone 3 z 9 kroków w r4”. Potwierdzone: `22-operator-r4.md:45` mówi „w ramach jednego strace kroku testów”, a `22-operator-r4.md:100` „jeden krok (testy); kroki harness nie”. Poprawka: `26-operator-r5.md:59` brzmi teraz „Pełny strace nie był powtarzany w r5 (w r4 strace objął jeden krok: testy).” Dowód: `grep -n 'strace' 26-operator-r5.md` → linia 59 z nową treścią; brak innych wystąpień „3 z 9”.

2. PRZYJMUJĘ — nagłówek `paths` obiecywał pokrycie „every repository file … that a step … reads (measured by the read probe)”, a probe patchuje tylko `existsSync, statSync, lstatSync, accessSync, readFileSync, openSync, readdirSync`. Poprawki:
   - `.github/workflows/frontend-v2.yml`, linie 4–10: nagłówek mówi „a node step”, wskazuje pełne ścieżki do sondy i strażnika oraz dopisuje blok „Known limits”: probe widzi tylko patchowane sync-funkcje node:fs; nie widzi procesów nie-node (esbuild, tsc, git, Chromium), async fs ani niepatchowanych funkcji (copyFileSync, realpathSync, opendirSync, readlinkSync); kroki Playwright nie są mierzone; takie odczyty strażnik nie sprawdza.
   - `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs`, linie 4–5: lista „Not seen” zawiera teraz copyFileSync, realpathSync, opendirSync, readlinkSync i „fs functions outside the list at line 24”.
   - Kod bez zmian, bo zarzut sam stwierdza, że kod nie wymaga poprawki. Sprawdzenie, czy te API czytają repo poza frontend-v2 w kodzie uruchamianym w CI:
     - `grep -rn copyFileSync` w `src-tauri/frontend-v2` (bez node_modules): zero trafień.
     - `opendirSync`, `readlinkSync`: zero trafień.
     - `realpathSync`: jedno trafienie, `src-tauri/frontend-v2/tools/dom-harness/mutate-k07b-copies.mjs:2,40`; czyta `V2/node_modules` (wewnątrz frontend-v2) i nie jest podpięte w `package.json` ani w `.github` (grep bez trafień).
     - `fs/promises`: tylko komentarz w probe.mjs.
     - Ewaluator zmierzył też strace (syscalle) pięciu kroków bez Chromium: zero niepokrytych odczytów.

3. PRZYJMUJĘ — komentarz „# Bramki statyczne: import-guard, kopie pinow, manifesty repin i wyjatki r4 (wymagaja pinow z kroku wyzej).” przywrócony przed krokiem „Bramki statyczne (npm run check)”. Dowód: `git show 8f365db53:.github/workflows/frontend-v2.yml` linia 93 i `frontend-v2.yml` linia 131 zawierają ten sam tekst, bajt w bajt. Krok przesunął się z 127 na 128, bez innych zmian w kroku.

4. DO DECYZJI CZŁOWIEKA — rozmiar 319 linii (`check-frontend-ci-paths.mjs` 119 + `.probe.mjs` 42 + `.test.mjs` 158 = 319, `wc -l` z tej obrony) wobec celu „rząd 250” z dopisku r4. Zarzut sam mówi, że to nie jest kryterium binarne (F1–F6 w `00-dispatch.md` nie zawierają limitu linii), i nie wymaga poprawki w tej rundzie. Nie zmniejszano kodu strażnika, bo to zmiana logiki poza zakresem obrony. Decyzja: Final Control lub orkiestrator.

5. DO DECYZJI CZŁOWIEKA — flake `src/main.mapState.test.mjs:554` jest poza allowlistą tematu. Dowód: `git diff 8f365db53 -- src-tauri/frontend-v2/src/main.mapState.test.mjs | wc -l` → 0, czyli diff tematu nie dotyka pliku testu. Nie zmieniano go. Decyzja: osobny temat albo akceptacja z notą (Final Control).

6. DO DECYZJI CZŁOWIEKA — pliki `/tc.out` i `/tmp/x` istnieją nadal: `ls -la /tc.out /tmp/x` → `/tc.out` (19:16), `/tmp/x` (19:34). Są poza repo i poza worktree, więc ich nie usuwałem. Usunięcie przez właściciela.

7. PRZYJMUJĘ (częściowo; przykład nietrafny) — komunikat „probe log missing, the probe steps did not run” był mylący. Przykład „npm ci” w zarzucie jest nieprecyzyjny: krok `Start the read log of the node steps` jest w linii 86, a `npm ci` w linii 80, więc przy błędzie `npm ci` log nie powstaje i komunikat jest w istocie prawdziwy, lecz niepełny. Poprawka: `src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs:111` brzmi teraz „probe log missing, the read log step did not run (an earlier step of this job failed or was skipped, e.g. npm ci): <log>”. Dowód: `node src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs --dynamic /nonexistent.log` → komunikat z nową treścią, rc 1. Test `check-frontend-ci-paths.test.mjs` nie asertuje treści tego komunikatu (grep bez trafień).

## Bramki (po poprawkach, worktree z node_modules frontend-v2)

- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs` → tests 11, pass 11, fail 0, rc 0.
- `node --test tools/bramki-przed-push.test.mjs` → tests 46, pass 46, fail 0.
- `actionlint .github/workflows/frontend-v2.yml` → rc 0.
- `git diff --check` → rc 0.
- `npm run typecheck` (src-tauri/frontend-v2) → rc 0.
- `npm run check` (src-tauri/frontend-v2) → rc 0; `verify-port-completeness`: src=291, bez_wpisu=0.
- `tools/i18n/check-new-code-en.mjs --base 8f365db53 --head HEAD --mode error` → 0 trafień, 396 dodanych linii w 5 plikach, rc 0.
- Mutacje i strace z r4/r5 nie były powtarzane: zmiany są komentarzami i treścią komunikatu, bez zmiany `paths` i logiki.
- Cargo: nie uruchamiano (brak zmian w Rust); katalog `.target` nie powstał, nic do usunięcia.
- Kroki Chromium i F6 (przebieg CI po pushu): NIE WYKONANO.

## BLOKADY

1. F6 (przebieg CI po pushu): NIE WYKONANO (brak pushu, zgodnie z dispatchem).
2. Atrybucja commita: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, a systemowa reguła atrybucji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit używa linii systemowej, jak w r1–r5. Decyzja Final Control (już zgłoszona w `27-evaluator-r5.md`, BLOKADA 5).
3. Zarzut 4 (rozmiar 319 wobec 250) i zarzut 5 (flake poza allowlistą): DO DECYZJI CZŁOWIEKA, patrz wyżej.
4. Zarzut 6 (pliki `/tc.out`, `/tmp/x`): do usunięcia przez właściciela.
5. Nieudokumentowane w tej obronie: `22-operator-r4.md` i `26-operator-r5.md` piszą, że „touch” logu jest przed `npm ci`; w pliku krok `Start the read log` jest w linii 86, po `npm ci` w linii 80. Nie wpływa na wynik (npm ci nie ma jeszcze `NODE_OPTIONS` z probe), ale opis w raporcie operatora jest nieprecyzyjny. Nie poprawiano, bo nie jest objęte zarzutami.

## RUNDY

5/5 (obrona r5). Po Evaluatorze r5 status PASS-WITH-NOTES, bez FAIL. Zgodnie z dispatchem po rundzie 5 bez PASS wynik to LIMIT-5-EXCEEDED, o ile Final Control nie wystawi PASS; decyzje z zarzutów 4–6 i BLOKADY 2 trafiają do Final Control.

## NASTĘPNY KROK

Final Control na commicie obrony r5 (ten sam ID, ta sama gałąź): sprawdzić poprawki 1–3 i 7, rozstrzygnąć zarzuty 4 i 5 oraz BLOKADĘ 2 (atrybucja). Zarzut 6 wymaga działania właściciela.

DEPLOY/PUSH: NIE WYKONANO
