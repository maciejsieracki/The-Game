# 19-evaluator-r3 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: pomiar zużycia dysku przez bramki przed pushem i automatyczne sprzątanie wyłącznie własnych plików (K1-K3 z 00-dispatch.md).
OCENIANY COMMIT: fcf8badc9c5ed2735fd1f73d046cc79afcc44e68 (gałąź claude-wip/d5-bdsk), baza 8169b5f0f6262c7afaf6280d424fcf587de79fec.
ZMIANY/COMMIT: Evaluator nie zmieniał kodu ani nie commitował. Zakres diffu baza..fcf8: tools/ (16 plików: bramki-dlugie.mjs, bramki-przed-push.mjs + test, gpu3d-filtr.mjs + test, i18n/check-new-code-en.mjs + test, nowe sprzatanie-biegu.mjs + test) oraz katalog runu (00, 10, 12, 14, 16, 18, 19). Poza allowlistą (tools/** i katalog runu): brak. gra/: brak zmian. Przeczytano cały diff tools/.
TESTY:
- Świeży worktree na fcf8badc9c, `node --test tools/*.test.mjs`: 812 pass, 0 fail, 0 skipped, 37 s (zgodnie z raportem operatora).
- `git diff --check 8169b5f0..fcf8`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base 8169b5f0f6262c7afaf6280d424fcf587de79fec`: 0 trafień, 440 dodanych linii w 9 plikach, mode=error.
- Kontrola negatywna K2 (cofnięcie sprzątania w kopii roboczej, potem przywrócenie z kopii; git status czysty):
  - M1: gpu3d-filtr.mjs bez `tracker.cleanup()` → gpu3d-filtr.test.mjs 23 pass / 1 fail (test 24, "main: ... removed at the end").
  - M2: bramki-przed-push.mjs bez `tracker.cleanup()` w cargoTargetProvider → bramki-przed-push.test.mjs 83 pass / 2 fail (testy 30 i 85).
  - M3: check-new-code-en.mjs bez `installGateAbortCleanup()` → check-new-code-en.test.mjs 126 pass / 1 fail (test 127, SIGTERM).
- Sprzątanie po mutacji M2 zostawiło /tmp/bramki-provider-AV6dSo (test bez try/finally, patrz uwaga 1). Katalog usunięty przez Evaluatora. Katalogi /tmp/new-code-en-* z godzin 05:43 do 08:12 i wcześniejsze nie pochodzą z tego biegu i nie zostały ruszone.
- Wolne miejsce na / w chwili oceny: 7,0 GB (poniżej progu 8 GB z K1). Uzasadnienie pominięcia długich bramek cargo w raporcie 18 jest w tej sytuacji zasadne.
- Worktree Evaluatora usunięty (git worktree remove + prune). Żaden .target nie powstał (testy cargo używają fake cargo w sandboxie).
BLOKADY: brak blokad technicznych dla K1-K3.
RUNDY: 3/10.

## OCENA KRYTERIÓW

- K2: spełnione. Sprzątanie śledzi wyłącznie ścieżki utworzone przez bieg (mkTemp/adopt); reserve() nie rejestruje istniejących ścieżek; testy z kontrolą negatywną (foreign directory, pre-existing control) są zielone i czerwienieją po cofnięciu sprzątania (M1-M3).
- K3: spełnione (812/812, diff --check, bramka języka 0).
- K1: spełnione z zawężeniem. 38 bramek szybkich zmierzonych harnessem (bezpośrednie polecenia, nie runner), 13 długich nie zmierzono z uzasadnieniem (próg 8 GB, kod przytoczony w raporcie). Bramka i18n-kod-en pominięta w harnessie, pokryta przez i18n-kod-en-testy.

## USTALENIA (nieblokujące, dla Final Control)

1. tools/bramki-przed-push.test.mjs:401-405 (pre-existing, obecne już w 8169b5f0): test "cargo target: a temporary directory is removed by cleanup..." tworzy katalog `made` przez mkdtempSync bez try/finally. Gdy sprzątanie regresuje (dokładnie to, co test ma wykrywać), katalog zostaje w TMPDIR. Poprawka (opcjonalna, poza tą rundą): owinąć asercje w try/finally z rmSync(made, {recursive:true, force:true}).
2. Katalog runu, 19-pomiar-bramki-szybkie-r3.tsv: siedem wierszy ma rc ≠ 0 (frontend-v2-szybkie 2/2/1/1/2, frontend-v2-newgame-rust-path 1, frontend-v2-harnesy-k 1, frontend-v2-harnesy-kb 1, frontend-v2-testy-node 1, testdata-gen-testy 1, clean-test-binaries-testy 1). Kolumny "po B" dla tych wierszy mierzą bieg czerwony, nie zielony, więc nie pokazują zachowania zielonego biegu. Raport 18 to zaznacza jako "nieprzyczynowo zbadane". Dla K1 to luka w wiarygodności danych, nie defekt kodu. Oczekiwane: w tabeli oznaczyć te wiersze jako "bieg czerwony, bajty niemiarodajne", albo powtórzyć po zielonym biegu (wymaga npm ci w worktree).
3. Przerwanie (pkt 2 raportu 18): wg raportu operatora handler SIGINT/SIGTERM dopiero po powrocie spawnSync, więc przerwanie długiego cargo nie jest natychmiastowe, a sprzątanie następuje po zakończeniu biegu. Evaluator nie weryfikował tego niezależnie. K2 wymaga sprzątania, nie natychmiastowego przerwania. Decyzja właściciela (pkt 2), nie blokuje.
4. GOAL wymienia node_modules i /tmp/civ-*. Raport 16 (obrona r2) uzasadnia brak pomiaru: żadna bramka nie tworzy node_modules, a /tmp/civ-* nie tworzą bramki z tools/. Evaluator potwierdził grepem: brak tworzenia /tmp/civ-* w tools/ i brak wywołań npm ci w tools/*.mjs. Uzasadnienie jest w commicie, ale raport 18 go nie powtarza. Jedno zdanie w raporcie 18 wystarczy.

## NASTĘPNY KROK
Final Control (runda 3/10) na commicie fcf8badc9c. Opcjonalnie przed FC: uwagi 2 i 4 jako korekta raportu (bez zmian kodu). Uwaga 1 to poprawka testu spoza zakresu rundy.

DEPLOY/PUSH: NIE WYKONANO
