# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224
GOAL: Harness `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs` biegnie w CI przy każdej zmianie frontendu i czerwieni się po zepsuciu kreatora lub zmianie tekstu.

ZMIANY/COMMIT:
- Oceniany commit: `997d661a1bce4a1ceab877283856d50c42b2a25d` (gałąź `claude-wip/d5-rust-path-ci`). Baza `49fc0717b101907ce1da19bdd1dda68e85c0384b` (merge-base potwierdzony). Dispatch `b82a3df96`, commit `c6427f54d`.
- Diff względem bazy (7 plików, +435/−20, w tym dispatch): `.github/workflows/frontend-v2.yml` (+12), `src-tauri/frontend-v2/package.json` (+1), `tools/dom-harness/run-newgame-rust-path.mjs` (zmiana), nowe `tools/check-dom-harness-ci.mjs`, `tools/check-dom-harness-ci.test.mjs`, `tools/dom-harness-ci-exceptions.json`, `runs/.../00-dispatch.md`. Wszystkie w allowliście dispatchu. Poza nią: 0 zmian w `src/`, `locales/`, Rust, `gra/`.
- Ocena przeprowadzona w świeżym worktree `/tmp/claude-0/s/978716030049/scratchpad/eval-SS-RUST-PATH-CI-20261224-r1` (detached na 997d661a1), usunięty na końcu. Dodatkowo świeży płytki klon gałęzi (`git clone --depth 1`) z pinem `edb8fb56` dociągniętym `git fetch --depth=1`, usunięty na końcu. Nie zmieniałem kodu, nie commitowałem, nie pushowałem.

TESTY (wyniki własne, na 997d661a1):
- H1 (krok CI): krok „Harness Start Rust kreatora nowej gry (jsdom)” jest w istniejącym jobie `frontend-v2`, przed Playwright, z komentarzem o powodzie. Pin `edb8fb56` jest już na liście „Fetch web pin objects”, więc nie trzeba go dopisywać. Polecenie kroku wykonane w świeżym płytkim klonie (`git archive edb8fb56 gra/src gra/data | tar -x`, `npm ci`, `npm run harness:newgame-rust-path -- --pin-dir ...`): exit 0, 24 przypadki, 0 niespełnionych. Krok `rm -rf` / `mkdir` / `git -C $GITHUB_WORKSPACE archive` odtworzyłem ręcznie w tej samej postaci; `shell: bash` daje `pipefail`, więc niepowodzenie `git archive` przerywa krok.
- H2 (liczba kategorii): po `--json` na 997d661a1: **locale=7**, **brzmienie=2** (notatka „Niedostępne w tej wersji: ”, ostrzeżenie „Podgląd startu niedostępny w tej wersji gry.”, obie z komentarzem uzasadniającym), **dane=6**, **strukturalne=9**. Razem 24. Przejrzałem wszystkie 24 wywołania `check(...)`: przypadki bez kopii nie porównują z tekstem z locales ani z literałem; ustawienie `ftl()` zwraca znacznik `<brak klucza: …>`, więc brak klucza czerwieni asercję.
- H3 (24 przypadki, 3 przebiegi): 3× exit 0, 24/0, czas real 1,28 / 1,35 / 1,24 s (user 1,46 / 1,52 / 1,38 s). Przypadek nr 24 („wizard: create-game button is enabled without a block”) ma uzasadnienie w komentarzu i jest realnie czuły (patrz M2).
- H4 (mutacje, na kopiach, przywrócone sumą SHA-256 — zgodne z wartościami przed mutacją):
  - M1 usunięty klucz `ng-retry` w `locales/pl/newgame.ftl`: exit 1, „error: retry button text…” (zweryfikowane).
  - M2 `start.disabled = true` w `src/ui/newGameFlow.ts` (przycisk tworzenia zablokowany): exit 1, „wizard: create-game button is enabled without a block” (zweryfikowane).
  - M3 zmiana kolejności kroków: nie powtórzone niezależnie; wynik z raportu operatora (exit 1, 4 niespełnione) przyjmuję jako niezweryfikowany przeze mnie.
- H5 (brak wejścia): brak `--pin-dir` → exit 2 + usage; nieistniejący pin → „missing input pin: gra/src …”, exit 2; brak `locales/pl` (przeniesiony w świeżym klonie) → „locales/pl directory not found …”, exit 2. Zweryfikowane.
- H6 (strażnik): `node tools/check-dom-harness-ci.mjs` exit 0 — „harness files reached from CI: 12; run-*.mjs outside CI with an entry: 58”. `--list` wypisuje 58 plików, zgodnie z raportem operatora. Plików `run-*.mjs` jest 62 = 4 osiągalne + 58 w wyjątkach. `node --test tools/check-dom-harness-ci.test.mjs`: 11/11 pass. Mutacja: usunięcie kroku CI (zamiana na `echo skipped` w kopii workflow, przywrócone) → exit 1, „not run by CI and without an entry …: run-newgame-rust-path.mjs”.
- H7 (bramki, na 997d661a1):
  - `node --test` (wszystkie `*.test.mjs` z `find src tools`, jak w CI): exit 0, 599 testów, 598 pass, 0 fail, 1 skip (ten sam co przed zmianą).
  - `npm run check` exit 0; `npm run typecheck` exit 0; `npm run typecheck:harness` exit 0; `npm run test:i18n` exit 0; `npm run harness:i18n` exit 0; `npm run harness:i18n:mutate` exit 0.
  - `npm run harness:newgame` (Chromium, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`) exit 0; wynik `run-repin-ui2f-baza: nieoczekiwane=0 nieaktualne=0`.
  - `actionlint .github/workflows/*.yml` exit 0. `node tools/cargo-locked-check.mjs` (od korzenia repo) exit 0, „naruszeń=0”. `node tools/i18n/check-new-code-en.mjs --base 49fc0717b…` exit 0, tryb warn: 2 trafienia (patrz uwaga 2). `git diff --check 49fc0717b 997d661a1` exit 0.
- H8: NIE WYKONANO (push i CI po stronie działu), zgodnie z dispatchem; nie jest powodem DECISION_REQUIRED.
- Cargo: nie uruchamiano (harness i bramki nie wymagają Rust), więc nie powstał `CARGO_TARGET_DIR` do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.

BLOKADY: brak blokad po mojej stronie. Operator zgłosił wcześniej zatrzymanie `rm -rf` w `bash -c` przez kontrolę bezpieczeństwa (pozostawione katalogi w scratchpadzie operatora); to nie wpływa na wynik oceny.

USTALENIA (zamówione jako lista; uwagi nie blokują PASS, ale punkt 1 jest realną niezgodnością strażnika z własną dokumentacją):

1. `src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs:9-10` (nagłówek) i `:24` (`QUOTED_RE`) oraz `:58`. Nagłówek obiecuje, że cytowane nazwy plików liczą się tylko jako spawn, a wzmianki w komentarzach nie liczą się wcale. Kod liczy każdą cytowaną nazwę `*.mjs` w osiągniętym pliku, także w komentarzu. Obecnie nie daje to fałszywego pokrycia: zweryfikowałem 12 osiągniętych plików, jedyne cytowane `run-*.mjs` to odwołania wykonawcze (`mutate-repin-ui2f.mjs:35` przez `join(...)` i `run-newgame-current.mjs:54` jako spawn). Oczekiwana poprawka (małej wagi): usunąć komentarze (`//`, `/* */`) przed skanowaniem `QUOTED_RE`/`IMPORT_RE` albo zawęzić dopasowanie do wywołań spawn, plus test w `check-dom-harness-ci.test.mjs` z cytatem w komentarzu, który nie może dać pokrycia. Alternatywnie poprawić nagłówek, jeśli zachowanie ma zostać.
2. `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs:259` i `:272`: literały polskie w nowym kodzie (przypadki `brzmienie`). `check-new-code-en` ostrzega (tryb warn, exit 0). To celowe według H2. Przy przejściu na tryb block (pozycja 59 w rejestrze, KOD-EN-BLOKADA) te dwa wiersze trzeba będzie świadomie wyjąć wyjątkiem. Nie blokuje tego tematu.
3. Nie ma innych ustaleń. Zakres diffu zgodny z allowlistą, wszystkie kryteria H1–H7 zmierzone niezależnie i zgodne z raportem operatora (`10-operator-r1.md`), z wyjątkiem M3, który przyjęto z raportu operatora (patrz TESTY, H4).

RUNDY: 1/5 (runda 1).

NASTĘPNY KROK: Obrona (`12-obrona-r1.md`) może rozważyć punkt 1 (mały poprawka w strażniku plus test) i punkt 2 zostawić jako notatkę do KOD-EN-BLOKADA. Potem Final Control (`13-final-control-r1.md`) i integracja orkiestratora. Bez push, merge i PR.

DEPLOY/PUSH: NIE WYKONANO
