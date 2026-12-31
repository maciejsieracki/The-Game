# 17-final-control-r2 — R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230
GOAL: Job msrv w rust-renderer.yml kompiluje i linkuje testy na 1.88 (`cargo test --no-run`), bez Mesa i bez wykonania; nazwa joba i komentarze mówią prawdę; decyzja zapisana (wariant V1).
ZMIANY/COMMIT: stan zmierzony na 7e5d26b35885ffef351ec2d8a49eb1f0b7c0cffa (gałąź claude-wip/d5-msrv-no-run). Baza: c74ee2b7516da3f3709e32ef55cba214d08655ef (merge-base zgodny). Zakres diffu (7 plików, +199/-21) mieści się w allowliście: `.github/workflows/rust-renderer.yml`, `tools/bramki-przed-push.map.json`, `tools/msrv-spojnosc.test.mjs` (test strażnika, dozwolony do X4), katalog runu (`00-dispatch.md`, `10-operator-r1.md`, `16-obrona-r2.md`, `wpis-REJESTR-RUST.md`). Nie dotknięto `gra/`. Brak `REJESTR-RUST.md` na gałęzi (zgodnie z dopiskiem X3). Ta runda nie zmienia kodu.

## K1 — kryteria końca, pomiar na 7e5d26b35885

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| X1: zastosowany V1 (`--locked --all-targets --features gpu --no-run`), Mesa usunięta tylko z joba msrv | `git diff c74ee2b7 7e5d26b3 -- .github/workflows/rust-renderer.yml`: job msrv (linie 162–192) ma jedyną komendę `cargo test --locked --all-targets --features gpu --no-run`; brak `mesa-vulkan-drivers` w jobie msrv (grep: linie 135 i 244 należą do jobów linux i web-compare). Zgodność z referencją: `git show FETCH_HEAD:dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230/11-wariant-V1-msrv-no-run.diff` (origin/rust-port-wip/claude-d5-msrv-dubel-fc) daje tę samą komendę. Uwaga: `--no-fail-fast` i `-- --test-threads=1` z poprzedniej komendy zostały usunięte; zgodnie z referencją V1 i strażnikiem (test msrv-spojnosc.test.mjs:327) to zamierzone. | spełnione |
| X2: nazwa joba i komentarze zgodne z nowym zachowaniem; nazwa nie wymagana jako status (część kodowa) | Nazwa joba: `MSRV 1.88 compile of test targets (feature gpu, no run)` (rust-renderer.yml:163). `git grep "MSRV 1.88 build and tests"` na 7e5d26b3: trafienia tylko w dokumentach historycznych runów (R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230/10 i 16, R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225/12 i 13); brak w kodzie i w tools/. Komentarze jobu (linie 165–171, 186–189) opisują compile-only. Część „wymagany status” — niemierzalna z sesji (patrz sekcja niemierzalne). | spełnione (część kodowa) |
| X3: wpis decyzji w tym samym commicie co zmiana workflow, w formacie rejestru | `git show --stat 40c687be58`: zmiana workflow, `wpis-REJESTR-RUST.md` (+10), map i test strażnika są w jednym commicie. Wpis zawiera: kto/kiedy (orkiestrator 2026-12-30, D5 poz. 103, wariant V1 z poz. 86), co tracimy (wykonanie testów na 1.88), numer pomiaru (R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230). Format sekcji `## data — ...` z punktami jak w `REJESTR-RUST.md` z `origin/claude/rust-sivvrn`. Plik nie jest tworzony jako REJESTR-RUST.md (zgodnie z dopiskiem). | spełnione |
| X4a: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | tests 687, pass 687, fail 0 | spełnione |
| X4b: strażniki msrv-spojnosc, rust-testy-po-lint, rust-lint-coverage, cargo-locked-check | `node tools/msrv-spojnosc.mjs` → OK, 8 crates, 13 workflow files, 20 pins (rc 0); `rust-testy-po-lint` → jobs=29, test-steps-after-lint=10, violations=0 (rc 0); `rust-lint-coverage` → covered=6 exceptions=1 missing=0 stale=0, bypass 0 (rc 0); `cargo-locked-check` → naruszeń=0 (rc 0) | spełnione |
| X4c: mapa bramek | JSON mapy parsuje się; `node --test tools/bramki-przed-push.test.mjs` → pass 66, fail 0; `bramki-przed-push.mjs --plan --base c74ee2b7…` wylicza m.in. actionlint, i18n-kod-en, git-diff-check, cargo-locked, msrv-spojnosc (rc 0) | spełnione |
| X4d: actionlint | `actionlint .github/workflows/rust-renderer.yml` → rc 0, bez wyjścia | spełnione |
| X4e: KOD-EN z --base c74ee2b7 | `node tools/i18n/check-new-code-en.mjs --base c74ee2b7516da3f3709e32ef55cba214d08655ef` → 0 hit(s), 0 warning(s), 45 in-scope added line(s) in 2 file(s), mode=error (rc 0) | spełnione |
| X4f: git diff --check | `git diff --check c74ee2b7… HEAD` → rc 0, bez wyjścia | spełnione |
| X4g: strażnik czerwieni, gdy ktoś usunie kompilację testów na 1.88 | Mutacja 1 (w kopii `git archive` na 7e5d26b3): linia `run: cargo test … --no-run` zamieniona na `run: echo removed` → `node --test tools/msrv-spojnosc.test.mjs`: fail 2, w tym „msrv job compiles the test targets on 1.88, no run, no lavapipe” (test 25). Mutacja 2: dodany krok `sudo apt-get install mesa-vulkan-drivers` w jobie 1.88 → ten sam test 25 czerwony (fail 2). | spełnione |
| X4h: cargo +1.88.0 test --no-run (lokalnie, prywatny target, usunięty po bramce) | `cargo +1.88.0 test --locked --all-targets --features gpu --no-run` w rust-port/renderer: rc 0, `Finished test profile … in 2m 30s`, 128 binarek testowych (Executable), 0 `error`, 0 `warning:`. Zgodne z pomiarem operatora (2m38s, 128 binarek). Nie uruchomiono testów (to nie jest dowód przejścia testów na 1.88). | spełnione |
| X5: realny czas joba zmierzy dział po wypchnięciu | Nie mierzone (wymaga CI po push; nie jest podstawą FAIL). | niemierzalne z sesji (poza zakresem) |

Kryteria niemierzalne z tej sesji (wymienione osobno):
- X2 część „wymagany status”: `gh api …/branches/main/protection` daje 403 (zgodnie z odpowiedzią na zarzut 3). Rozstrzyga właściciel/dział.
- X5: czas joba po push, decyzja działu.
- Liczby historii CI w wpisie (119/7/0 z 126 przebiegów; 79 czerwonych przebiegów 1.87; pomiar 588–1078 s) nie były ponownie odczytane w tej rundzie. Nie są kryterium K1, ale wpis je przytacza jako dane; traktować jako dane operatora.

## Orzeczenia per zarzut

1. Zarzut 1 (fixture `defaultWorkflows`, tools/msrv-spojnosc.test.mjs:52, stara nazwa joba): NAPRAW. Naprawiono w 7e5d26b35885 (fixture ma nazwę `MSRV 1.88 compile of test targets (feature gpu, no run)`). Zweryfikowane: testy 687/0, msrv-spojnosc OK. Fixture nadal nie czyta pliku, ale osobny test (linia ~304–327) czyta prawdziwy `rust-renderer.yml` i jest czerwony przy mutacji (X4g).
2. Zarzut 2 (historyczne nazwy w `dyspozycje/autobot/workflow/STAN-CI.md`): ODDAL. Dokument historyczny, nie jest wymaganym checkiem ani kodem. Potwierdzone: stara nazwa nie występuje w kodzie ani w tools/; w STAN-CI.md jest nazwa 1.87 (nie dotyczy tego tematu).
3. Zarzut 3 (required status checks gałęzi, stara nazwa joba): DO DECYZJI CZŁOWIEKA. Nie da się zweryfikować z tej sesji (gh api 403 dla ochrony main; rulesets puste). Warunek przed integracją: właściciel lub dział sprawdza required checks main i rust-port-wip; jeśli stara nazwa `MSRV 1.88 build and tests (feature gpu)` tam figuruje, trzeba ją zastąpić nową przed scaleniem. Ten wytwór nie rozstrzyga tego.

## Ustalenia

Brak ustaleń wymagających poprawki w tym wytworze (defenseNeeded=false). Uwagi nie blokują integracji:
- Dyspozycja X3 nie wymaga REJESTR-RUST.md na gałęzi — wpis leży w katalogu runu; orkiestrator ma wpisać go do rejestru przy integracji (miejsce docelowe wskazuje orkiestrator). Przy integracji zamienić SHA 40c687be58 na SHA końcowego commita (wpis to deklaruje).
- Komentarz w rust-renderer.yml (linie 60–62) nadal opisuje historię testów gpu na 1.88 („msrv job passed in both attempts”) jako kontekst historyczny; nie opisuje obecnego zachowania joba, więc nie jest sprzeczny.
- Wpis w `wpis-REJESTR-RUST.md` deklaruje do decyzji właściciela błąd w poz. 86 rejestru (`msrv.yml` zamiast `rust-renderer.yml`) — poza tematem, poprawnie odłożony.

## TESTY
Komendy i wyniki: patrz K1. Żadnego testu nie uruchomiono na 1.88 (tylko kompilacja). Sprzątanie: worktree `fc-RENDERER-NO-RUN-20261230-r2` usunięty (`git worktree remove --force`), prywatny target usunięty, katalog mutacji usunięty.

## BLOKADY
- Required status checks gałęzi main/rust-port-wip: niemierzalne z sesji (403); decyzja właściciela/działu (zarzut 3).
- X5 (czas joba na CI): po push, poza zakresem FC.

## RUNDY
2/10 (bieżąca runda FC: r2). Ostatni werdykt operatora-obrony: r2 (16-obrona-r2.md). Limit nieprzekroczony.

## NASTĘPNY KROK
Integracja orkiestratora (poza FC): dopisać wpis z `wpis-REJESTR-RUST.md` do rejestru, zamienić SHA na końcowy commit. Przed merge: właściciel/dział potwierdza required checks (zarzut 3). Deploy/push tylko po osobnej autoryzacji po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
