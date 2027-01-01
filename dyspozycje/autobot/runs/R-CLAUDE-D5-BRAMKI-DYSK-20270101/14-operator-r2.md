# 14-operator-r2 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
BAZA: 8169b5f0f6262c7afaf6280d424fcf587de79fec (dispatch); HEAD gałęzi claude-wip/d5-bdsk przed tą rundą: 762d4628bc
COMMIT POPRAWKI R2: 92510b0e52 (gałąź claude-wip/d5-bdsk); ten raport jest w commicie następnym

## ODPOWIEDZI NA USTALENIA FINAL CONTROL (runda 1 → runda 2)

1. NAPRAWIONE — test przerwania nie wywoływał wejścia CLI.
   - `tools/i18n/check-new-code-en.test.mjs` (test `abort: SIGTERM during a real CLI run ...`, ok. linii 1922): teraz uruchamia prawdziwe wejście `tools/i18n/check-new-code-en.mjs` w izolowanym TMPDIR. Repozytorium testowe ma `.gitattributes` z `diff=slowconv` i `diff.slowconv.textconv` (`sh -c 'sleep 2; cat "$0"'`), więc bieg zatrzymuje się w `git diff`, a katalog `new-code-en-*` istnieje w chwili SIGTERM (test czeka na niego w pętli, limit 20 s).
   - Asercje: `signal === null` (proces kończy się własną ścieżką wyjścia, nie sygnałem), `existsSync(workDir) === false`, brak jakichkolwiek `new-code-en-*` w TMPDIR, katalog kontrolny sprzed biegu przeżywa.
   - Kontrola negatywna (wykonana): usunięcie wywołania `installGateAbortCleanup();` z bloku `isMain` (`tools/i18n/check-new-code-en.mjs`, ok. linii 1610) → test CZERWONY (`actual: 'SIGTERM'`, `expected: ~`), plik przywrócony z kopii, `cmp` identyczny, test zielony.
   - Ustalenie przy pracy nad punktem (NIE zmieniane w tej rundzie, do wiadomości Evaluatora): bieg CLI jest synchroniczny (`spawnSync` do git). Node nie wykonuje handlera sygnału w czasie synchronicznej pracy, a watcher sygnału nie podtrzymuje pętli zdarzeń (unref), więc SIGTERM nie przerywa biegu w trakcie; bieg dokańcza się własnym kodem wyjścia (np. 1), a sprzątanie następuje w zdarzeniu `exit`. Sprzątanie katalogu działa, ale przerwanie nie jest natychmiastowe. SIGKILL nie jest obsługiwany przez żaden mechanizm. Wyjaśnienie w komentarzu testu.
   - Uwaga o teście wcześniejszym: poprzedni wariant (`ABORT_CHILD`, wywołanie samego `installGateAbortCleanup()`) usunięto; ten test nie pokrywa już wejścia CLI.

2. NAPRAWIONE POMIAREM — brak pomiaru bajtów cargo przed/po.
   - Bramka z mapy: `bridge-contract-engine` (`tools/bramki-przed-push.map.json`), polecenie `cargo test --locked --test bridge_contract` w `rust-port/engine`, z dispatchowym środowiskiem (`CARGO_TARGET_DIR=<wt-bdsk>/.target`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`). Pomiar przez `measureBytes` z `tools/sprzatanie-biegu.mjs`.
   - Bajty przed: 0. Po zimnym buildzie: 340 140 634 B (323 MB). Po `rm -rf`: 0 B; `/tmp/bramki-cargo-*`: 0 katalogów.
   - Wynik: `exit 0`, 71 passed, 0 failed. Czas ścienny 4 min 51 s, czas CPU user 8 min 17 s (rdzenie współdzielone z innymi tematami).
   - Wolne miejsce na `/`: przed 11 860 799 488 B, po sprzątaniu 12 182 310 912 B (powyżej progu 8 GB, więc pełny build był dozwolony).
   - Zastrzeżenie: pomiar uruchomiono poleceniem bramki z prywatnym `CARGO_TARGET_DIR` w worktree, a nie przez `bramki-przed-push.mjs` z katalogiem tymczasowym; mechanizm sprzątania tej ścieżki (`cargoTargetProvider`) pokrywa test `bramki-przed-push.test.mjs`.

3. ODDALONE (zgodnie z decyzją FC) — `fixtures-generatory.mjs` / `fixtures-repro.mjs` poza zakresem K2. Pomiar własny:
   - `node tools/fixtures-generatory.mjs` w prywatnym TMPDIR: czas 181 s, `rc=2` (NOT CHECKED: `chromium-1194 not found in /opt/pw-browsers`, BROWSER bez pinu). Wynik zgodny z pomiarem FC (rc 2, NOT CHECKED).
   - Pozostałości po normalnym wyjściu: 0 katalogów `fixtures-generatory-*`. Są 2 wpisy: `fixtures-repro-ref-cache` (46 MB, współdzielony cache celowy, nieusuwany, jak w rundzie 1) oraz `node-compile-cache` (2,6 MB; żaden skrypt w `tools/` ani `.github/scripts/` nie zawiera tej nazwy, prawdopodobnie cache kompilacji Node w środowisku).
   - Przerwanie SIGINT/SIGTERM tych narzędzi: nieobsłużone (znane ograniczenie, poza zakresem tego tematu). Odnotowane jako osobny temat do decyzji właściciela.

4. NAPRAWIONE — kolejność importów w `tools/gpu3d-filtr.mjs` (linie 47-48): `./bramki-przed-push.mjs` przed `./sprzatanie-biegu.mjs`. Zmiana wyłącznie przestawienie linii.

5. NIE ZMIENIANO (ODDALONE dla tego tematu, wg FC) — `tools/rust-testy-po-lint.test.mjs:305` i `:320` zostawiają katalogi w TMPDIR po biegu (pre-existing, także w bazie 8169b5f0). Zalecane odnotowanie jako osobny temat; nie dotyczy narzędzia bramek.

## ZMIANY/COMMIT

Commit 92510b0e52 (`git add` konkretnych plików, bez `git add -A`):
- `tools/i18n/check-new-code-en.test.mjs` — test przerwania na prawdziwym wejściu CLI (pkt 1); usunięty import `pathToFileURL` (nieużywany), dodany `readdirSync`.
- `tools/gpu3d-filtr.mjs` — kolejność importów (pkt 4).

Allowlista: `tools/**` oraz katalog runu. Nie zmieniono `gra/`, progów ani wyników bramek. `tools/sprzatanie-biegu.mjs` i `tools/i18n/check-new-code-en.mjs` bez zmian (po mutacji przywrócone, `cmp` identyczne).

Nieśledzony plik `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-DYSK-20270101/11-evaluator-r1.md` (raport Evaluatora z rundy 1) nie jest częścią tego commita i nie został dodany.

## TESTY

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 937/937 zielone, fail 0, rc 0 (po commicie 92510b0e52; zawiera test przerwania).
- `node --test tools/i18n/check-new-code-en.test.mjs tools/gpu3d-filtr.test.mjs`: 150/150 zielone.
- `node --test --test-name-pattern=abort tools/i18n/check-new-code-en.test.mjs`: 1/1 zielony; z usuniętym wywołaniem z `isMain`: 0/1 (czerwony).
- `git diff --check 8169b5f0f6262c7afaf6280d424fcf587de79fec HEAD`: czysto.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --head HEAD`: `new-code-en: 0 hit(s); 0 warning(s); 327 in-scope added line(s) in 8 file(s) checked; own commits 5; ... mode=error`, exit 0.
- Pomiar katalogów `new-code-en-*` w `/tmp`: 60 przed i 60 po (te 60 pochodzą z innych biegów, nie zostały dotknięte; bieg testu przerwania nie zostawił żadnego).
- Pomiar cargo: pkt 2. Pomiar fixtures: pkt 3.

## BLOKADY

1. Ustalenie: SIGTERM nie przerywa synchronicznego biegu CLI w trakcie (kończy się własnym kodem wyjścia, sprzątanie w `exit`); SIGKILL nieobsłużony. Nie zmieniano w tej rundzie; do decyzji Evaluatora/właściciela, czy wymagać natychmiastowego przerwania.
2. Pełny pomiar bramki `bridge-contract-engine` wykonany poleceniem bramki, nie przez `bramki-przed-push.mjs` z katalogiem tymczasowym (pkt 2).
3. Zimny build gpu3d (`tools/gpu3d-filtr.mjs`, ok. 6 min wg dokumentacji) nie był mierzony w tej rundzie; mechanizm sprzątania pokryty testami.
4. `fixtures-*`: poza zakresem (pkt 3); przerwanie SIGINT/SIGTERM nieobsłużone, do osobnego tematu.
5. Wpisy `new-code-en-*` z innych biegów (60 katalogów) nadal w `/tmp`; do sprzątnięcia przez właściciela lub temat, który je utworzył.
6. Trailer `Co-Authored-By`: zgodnie z atrybucją sesji podano `Claude Haiku 5.5 <noreply@anthropic.com>`, a nie dosłowne `Claude <noreply@anthropic.com>` z dispatchu (tak samo jak w rundzie 1). `Claude-Session` bez zmian.

## RUNDY

2/10 (dispatch: RUNDA 2/10; poprawka po ustaleniach Final Control z rundy 1, ten sam temat i gałąź).

## NASTĘPNY KROK

Evaluator, potem Final Control (ten sam ID, runda 3/10) na commicie 92510b0e52 i commicie raportu. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
