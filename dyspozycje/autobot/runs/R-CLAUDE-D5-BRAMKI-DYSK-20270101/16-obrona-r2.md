# 16-obrona-r2 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
BAZA: 8d4e306271 (gałąź claude-wip/d5-bdsk, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bdsk); zmiany rundy 3 w commicie następnym po 8d4e306271 (SHA w `git log`)

## ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 2 → 3)

1. PRZYJMUJĘ — brak testu czerwieniącego dla `tracker.cleanup()` w `main()` (`tools/gpu3d-filtr.mjs:394`).
   - Poprawka: nowy test `main: the temporary cargo target of the run is removed at the end, a foreign directory survives` w `tools/gpu3d-filtr.test.mjs:249`. Test uruchamia prawdziwe wejście `tools/gpu3d-filtr.mjs --baza <baza>` w procesie potomnym, bez `--cel-cargo` i bez `CARGO_TARGET_DIR`, z TMPDIR w prywatnej piaskownicy i fałszywym `cargo` na PATH (`exit 0`, bez budowy). Asercje: wydrukowany `CARGO_TARGET_DIR` to katalog `gpu3d-filtr-cargo-*` tego biegu w TMPDIR; po biegu nie istnieje; obcy katalog `foreign-keep/keep.txt` w tym samym TMPDIR przeżywa.
   - Baza testu wyznaczana z historii: rodzic ostatniego commita zmieniającego `src-tauri/src/gpu3d/*.rs` (bez stałego SHA); brak historii = `skip` z powodem.
   - Wynik po poprawce: `node --test tools/gpu3d-filtr.test.mjs` → 24 pass, 0 fail, 0 skipped (było 23).
   - Mutacja: usunięcie linii `tracker.cleanup();` w `main()` (kopia pliku przywrócona, `cmp` identyczny) → nowy test CZERWONY: `not ok 24 - main: the temporary cargo target ...`, `# pass 23 # fail 1`. Po przywróceniu: 24/0.

2. PRZYJMUJĘ — brak testu czerwieniącego dla hooka przerwania (`tools/bramki-przed-push.mjs:711`, `const uninstallAbort = installAbortCleanup(cargo);`).
   - Poprawka: nowy test `main: SIGTERM during a cargo gate leaves no temporary cargo target; a foreign directory survives` w `tools/bramki-przed-push.test.mjs:1512`. Prawdziwe wejście `tools/bramki-przed-push.mjs --base <baza>` jako proces potomny (`spawn`), TMPDIR w piaskownicy, fałszywy `cargo` (`--version` od razu, każde inne wywołanie `sleep 3`). Test czeka, aż w TMPDIR pojawi się `bramki-cargo-*` (bramka `bridge-contract-engine`, cargo), wysyła SIGTERM i czeka na koniec procesu. Asercje: katalog `bramki-cargo-*` tego biegu nie istnieje; obcy `foreign-keep/keep.txt` przeżywa.
   - Baza: rodzic ostatniego commita zmieniającego `rust-port/engine` (wyznaczana z historii, bez stałego SHA). Dziecko uruchamia tę samą bramkę `bramki-testy` i tym samym plikiem testów, więc test ma strażnika `BRAMKI_PRZED_PUSH_SIGTERM_CHILD=1` (w dziecku `skip`), żeby nie było rekursji.
   - Wynik po poprawce: `node --test --test-name-pattern=SIGTERM tools/bramki-przed-push.test.mjs` → 1 pass, 0 fail, 14,6 s ścienne.
   - Mutacja: zastąpienie linii 711 przez `const uninstallAbort = () => {};` (bez żadnego handlera; kopia przywrócona, `cmp` identyczny) → test CZERWONY: `not ok 1 - main: SIGTERM during a cargo gate ...`, `expected: false, actual: true` (katalog `bramki-cargo-*` zostaje po SIGTERM, bo proces ginie domyślnym SIGTERM bez sprzątania).
   - Ustalenie do wiadomości (NIE zmieniane w tej rundzie, patrz BLOKADY 1): przy działającym hooku SIGTERM w trakcie synchronicznego biegu bramek nie przerywa go natychmiast; uchwyt jest wykonywany dopiero po zakończeniu `main()`, a w `finally` hook jest już zdjęty. Zaobserwowany wynik: katalog usunięty przez `finally`, proces kończy się kodem 0 po pełnym biegu. Test nie asercjonuje kodu wyjścia ani sygnału, tylko sprzątanie.

3. PRZYJMUJĘ — K1 niepełne; udokumentowane zawężenie K1 (opcja dopuszczona w dispatchu: „albo jawne zawężenie K1”). Zawężenie poniżej zastępuje tabelę bajtów dla wszystkich bramek. Powody: tabela dla ok. 60 pozycji mapy (w tym 17 bramek cargo, m.in. clippy/testy silnika, renderera, klienta, src-tauri) oraz zimny build gpu3d (ok. 6 min wg dispatchu, wspólne 4 rdzenie z innymi tematami) nie mieszczą się w tej rundzie bez łamania reguł czasowych tematu.

   Zakres POMIERZONY (dowód):
   | Gate / ścieżka | Kto tworzy katalog | Przed | Po | Uwagi |
   |---|---|---|---|---|
   | bridge-contract-engine (cargo, `rust-port/engine`) | CARGO_TARGET_DIR prywatny | 0 B | 340 140 634 B w trakcie, 0 B po `rm -rf` | pomiar rundy 2 (14-operator-r2.md pkt 2), wynik `exit 0`, 71 passed |
   | gpu3d-filtr (main bez `--cel-cargo`) | tracker, `gpu3d-filtr-cargo-*` | 0 | 0 | pomiar tej rundy z fałszywym cargo (test pkt 1); bajtów prawdziwego cargo nie zmierzono |
   | bramki-przed-push, SIGTERM w cargo | tracker, `bramki-cargo-*` | 0 | 0 z hookiem; 1 katalog zostaje bez hooka | pomiar tej rundy z fałszywym cargo (test pkt 2) |
   | fixtures-generatory (`node tools/fixtures-generatory.mjs`) | `fixtures-generatory-*` w TMPDIR | 0 | 0 własnych | rc 2 NOT CHECKED (brak chromium-1194); zostają `fixtures-repro-ref-cache` (46 MB, współdzielony cache celowy) i `node-compile-cache` (2,6 MB), poza pomiarem własnym |

   Zakres ZBADANY STATYCZNIE (grep w `tools/`, bez pomiaru bajtów, oznaczone jako niezmierzone):
   - tworzą katalogi tymczasowe przez `mkdtemp`/`mktemp -d`: `tools/sprzatanie-biegu.mjs` (tracker), `tools/fixtures-generatory.mjs:334,377`, `tools/fixtures-repro.mjs:706`, `tools/i18n/check-new-code-en.mjs` (workDir; tracker, test przerwania w rundzie 2), gate frontend-v2 `frontend-v2-newgame-rust-path`, `frontend-v2-harnesy-k`, `frontend-v2-harnesy-kb` (`pin_dir=$(mktemp -d)`, `logs=$(mktemp -d)` w `bash -c`, z `trap ... rm -rf`; NIE zmierzone);
   - `tools/rust-testy-po-lint.test.mjs:305,320` zostawia katalogi po biegu (pre-existing, w bazie 8169b5f0; NIE zmierzone w tej rundzie; poza zakresem narzędzia bramek wg decyzji FC);
   - `tools/web-compare-lokalnie.mjs:239`: katalog pracy to trwały cache `~/.cache/civ-web-compare-lokalnie` (nie `/tmp`, nie tymczasowy; NIE zmierzone);
   - `node_modules`: żadna bramka go nie tworzy. Tekst `npm ci` występuje wyłącznie w polach `podpowiedz` mapy (`tools/bramki-przed-push.map.json`, np. linie z frontend-v2); grep nie wykazał wywołania `npm ci` w `tools/*.mjs`. Brak pomiaru, bo nie ma twórcy do mierzenia.
   - `/tmp/civ-*`: w chwili pomiaru 7 katalogów, 161 MB (`du -sc`), nie utworzonych przez żadną bramkę wykrytą w kodzie `tools/`. Nie mierzono przed/po; nie ruszano (cudze).
   - Cold build gpu3d (`tools/gpu3d-filtr.mjs` bez cache): NIE zmierzony (BLOKADY 3).
   - Pozostałe cargo bramki (`engine-clippy`, `engine-testy`, `view-model-*`, `client-*`, `i18n-*`, `renderer-*`, `engine-inputs-clippy`, `src-tauri-clippy`) i bramki npm: NIE zmierzone.

## ODPOWIEDŹ NA ZARZUT 4 (weryfikacja zielona, bez zmian w kodzie przez ocenę)

4. PRZYJMUJĘ — zarzut nie wymaga naprawy; wyniki potwierdzone ponownie po zmianach rundy 3 (dowód poniżej).
   - `node --test tools/*.test.mjs` → `# tests 812 # pass 812 # fail 0 # skipped 0` (było 810; +1 test gpu3d, +1 test bramki), 42 s ścienne.
   - `node --test tools/i18n/*.test.mjs` → `# tests 127 # pass 127 # fail 0`.
   - Bramka języka: `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s)` (na HEAD przed commitem rundy 3; ponowić po commicie, patrz NASTĘPNY KROK), rc 0.
   - `git diff --check` (niezatwierdzone zmiany rundy 3) → czysto, rc 0.
   - Mutacja `sprzatanie-biegu.mjs` z zarzutu 4 nie była zmieniana w tej rundzie (zgodnie z oceną).

## ZMIANY/COMMIT

- `tools/gpu3d-filtr.test.mjs`: nowy test main (`:249`) + importy `chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync` i `os`.
- `tools/bramki-przed-push.test.mjs`: nowy test SIGTERM (`:1512`) + `spawn` w importach.
- `tools/gpu3d-filtr.mjs`, `tools/bramki-przed-push.mjs`, `tools/sprzatanie-biegu.mjs`: BEZ zmian (po mutacjach przywrócone z kopii, `cmp` identyczny; `git status` pokazuje tylko dwa pliki testów).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-DYSK-20270101/16-obrona-r2.md` (ten raport).
- Allowlista: `tools/**` i katalog runu. `gra/` nietknięte. Pliki `11-evaluator-r1.md` i `15-evaluator-r2.md` pozostają nieśledzone i nie są częścią commita.
- Commit: `git add` konkretnych plików (bez `git add -A`), wiadomość po polsku.

## TESTY (dokładne wyniki)

- `node --test tools/gpu3d-filtr.test.mjs`: 24/24, fail 0, skipped 0. Mutacja `tracker.cleanup();` → 23 pass / 1 fail (czerwony), po przywróceniu 24/0.
- `node --test --test-name-pattern=SIGTERM tools/bramki-przed-push.test.mjs`: 1/1 zielony. Mutacja linii 711 (no-op) → 0/1 (czerwony), po przywróceniu zielony.
- `node --test tools/*.test.mjs`: 812/812, fail 0, skipped 0.
- `node --test tools/i18n/*.test.mjs`: 127/127, fail 0.
- Bramka języka na HEAD: 0 trafień, rc 0.
- `git diff --check`: czysto.
- Cargo: nie uruchamiano prawdziwego cargo w tej rundzie (testy używają fałszywego `cargo` na PATH). Katalogi `bramki-cargo-*` / `gpu3d-filtr-cargo-*` po testach w TMPDIR piaskownic: 0 (zweryfikowane przez testy). Brak katalogu `.target` w worktree (`ls -d .target` pusty). Katalog `exp-bdsk` w scratchpadzie (eksperymenty SIGTERM) usunięty.
- Nie usuwano cudzych katalogów `new-code-en-*`, `/tmp/civ-*` ani innych tematów.

## BLOKADY

1. Pre-existing / do decyzji właściciela (NIE naprawiane w tej rundzie, poza zakresem K2): SIGTERM w trakcie synchronicznego biegu bramek nie przerywa biegu natychmiast. Hook z `installAbortCleanup` jest wykonywany dopiero po `main()` i w tym momencie jest już zdjęty (`finally`). Obserwowane: proces kończy się kodem 0 po pełnym biegu, katalog usunięty przez `finally`. Sprzątanie jest poprawne; przerwanie nie jest. Zmiana wymagałaby asynchronicznego uruchamiania bramek (`spawn` zamiast `spawnSync`), czyli zmiany zachowania całego narzędzia. Decyzja: czy SIGTERM ma przerywać bieg natychmiast (wtedy osobny temat).
2. Zawężenie K1 (sekcja zarzut 3): tabela bajtów dla pozostałych bramek nie została wykonana.
3. Cold build gpu3d (ok. 6 min) nie był mierzony; dispatch pozwala na pełny build przy wolnym miejscu powyżej 8 GB, wolne miejsce na `/` w tej rundzie: ok. 10,1 GB (`df`), ale pomiar zajmuje CPU współdzielone z innymi tematami.
4. Trailer commita: system-owe zalecenie atrybucji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a dispatch wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wariant z atrybucją sesji (tak jak w rundach 1 i 2); `Claude-Session` bez zmian. Do rozstrzygnięcia przez orkiestratora, jeśli dispatch ma być dosłowny.
5. `tools/rust-testy-po-lint.test.mjs:305,320` i `new-code-en-*` z innych biegów (ok. 60 katalogów w `/tmp`) nie są objęte tym tematem i nie były ruszane.

## RUNDY

3/10 (ten sam temat i gałąź, bez zmiany ID).

## NASTĘPNY KROK

Evaluator r3 na commicie rundy 3 (ten sam ID). Przed oddaniem ponowić: `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --head HEAD` (na commicie), `node --test tools/*.test.mjs`. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
