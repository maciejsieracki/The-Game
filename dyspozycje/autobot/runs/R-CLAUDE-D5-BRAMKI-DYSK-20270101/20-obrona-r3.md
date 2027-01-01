# 20-obrona-r3 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: pomiar zużycia dysku przez bramki przed pushem i automatyczne sprzątanie wyłącznie własnych plików (K1-K3 z 00-dispatch.md). Runda 3: odpowiedzi na zarzuty Evaluatora 1-4 (19-evaluator-r3.md) i ewentualne poprawki.
BAZA: fcf8badc9c5ed2735fd1f73d046cc79afcc44e68 (gałąź claude-wip/d5-bdsk, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bdsk)

ZMIANY/COMMIT: commit w worktree tematu (gałąź claude-wip/d5-bdsk), SHA w sekcji NASTĘPNY KROK. Zmienione pliki (allowlista tools/** i katalog runu):
- `tools/bramki-przed-push.test.mjs` (test z zarzutu 1, linie 400-412): asercje owinięte w try/finally z `rmSync(made, { recursive: true, force: true })`.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-DYSK-20270101/19-pomiar-bramki-szybkie-r3.tsv`: dopisana 6. kolumna "wiarygodnosc" (zarzut 2).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-DYSK-20270101/18-operator-r3.md`: jedno akapitowe zdanie o `node_modules` i `/tmp/civ-*` (zarzut 4).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-DYSK-20270101/20-obrona-r3.md`: ten raport.
Kod narzędzi poza testem z zarzutu 1 nie został zmieniony. gra/ nietknięte. Pliki nieśledzone innych ról (11, 15, 17, 19-evaluator-r3) nie są w commicie.

## ODPOWIEDZI NA ZARZUTY EVALUATORA

1. PRZYJMUJĘ — test `cargo target: a temporary directory is removed by cleanup, a --cel-cargo directory is kept` tworzył `made` przez `mkdtempSync` bez `try/finally`. Poprawka: `tools/bramki-przed-push.test.mjs:401-410` (asercje w `try`, `rmSync(made, { recursive: true, force: true })` w `finally`; `rmSync` był już importowany, linia 9). Dowód: `node --test tools/bramki-przed-push.test.mjs` → `# pass 85`, `# fail 0`. Poprawka jest w tej rundzie, choć dispatch oznaczał ją jako opcjonalną, bo koszt był jednolinijkowy i tylko w pliku testu.

2. PRZYJMUJĘ — siedem wierszy z rc ≠ 0 oznaczone w tabeli. Dowód: `19-pomiar-bramki-szybkie-r3.tsv`, `grep -c NIEMIARODAJNE` → 7; lista: clean-test-binaries-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-harnesy-k, frontend-v2-harnesy-kb, frontend-v2-testy-node, testdata-gen-testy. Kolumna 6 = "miarodajne" (rc 0 lub 0/0) albo "NIEMIARODAJNE (rc!=0, bieg czerwony)". Wiersz i18n-kod-en ma rc "pominieta" (bramka nie uruchomiona w harnessie) i dostał etykietę "miarodajne" tylko w sensie braku czerwonego biegu; jego bajty nie zostały zmierzone (opis w raporcie 18, pkt tabeli). Kolumny "przed/po B" dla oznaczonych wierszy nie są dowodem zachowania zielonego biegu. Nie powtarzano pomiaru: wymagałoby `npm ci` w worktree; zarzut nie wymaga tego, by był przyjęty jako korekta oznaczeń. Plik TSV nie ma nagłówka, więc kolumnę 6 opisuje ten raport i 18-operator-r3.md.

3. DO DECYZJI CZŁOWIEKA — zarzut dotyczy zachowania, którego sam wytwór nie rozstrzyga co do tego, czy przerwanie ma być natychmiastowe. Stan kodu: handler rejestrowany przez `process.on('SIGINT'/'SIGTERM', onSignal)` w `tools/sprzatanie-biegu.mjs:107-108`; bieg cargo/bramki jest synchroniczny (`spawnSync` w `tools/bramki-przed-push.mjs:419-420` i `tools/gpu3d-filtr.mjs:374`). Z tego wynika, że obsługa sygnału w Node odbywa się w pętli zdarzeń, czyli po powrocie `spawnSync`; to zgodne z opisem operatora, ale niezweryfikowane pomiarem czasu przerwania. Dispatch wskazuje, że to decyzja właściciela (pkt 2 raportu 18: (a) przyjąć jako znane ograniczenie albo (b) przejść na asynchroniczny `spawn` w osobnym temacie). Nie zmieniano kodu. Nie blokuje K2: test `installAbortCleanup` i test `abort: SIGTERM during a real CLI run` sprawdzają sprzątanie po zakończeniu przerwanego biegu (`tools/i18n/check-new-code-en.mjs:897-909`, `installGateAbortCleanup`).

4. PRZYJMUJĘ — dopisano w `18-operator-r3.md` (sekcja "Uzasadnienie dla niezmierzonych bramek długich") zdanie: węzły `node_modules` i katalogi `/tmp/civ-*` nie były mierzone, bo żadna bramka z `tools/` nie tworzy `node_modules` (brak `npm ci` w `tools/*.mjs`) ani `/tmp/civ-*`; uzasadnienie i dowód grepem w `16-obrona-r2.md`. Dowód ponowny w tej rundzie: `grep -rn "npm ci\|/tmp/civ-\|civ-" tools/*.mjs` (bez testów): jedyny trafień `civ-` to `tools/web-compare-lokalnie.mjs:239`, katalog `~/.cache/civ-web-compare-lokalnie`, nie `/tmp/civ-*`; `npm ci` występuje w `tools/bramki-przed-push.map.json:227,243,253,263,273` wyłącznie jako tekst podpowiedzi dla człowieka (pole `podpowiedz`), nie jako wykonywane polecenie.

## TESTY

- `node --test tools/*.test.mjs` (na zmienionym worktree): `# tests 812`, `# pass 812`, `# fail 0`, `# skipped 0`.
- `node --test tools/bramki-przed-push.test.mjs`: `# pass 85`, `# fail 0` (po poprawce z zarzutu 1).
- `git diff --check`: rc 0, czysto.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 8169b5f0f6262c7afaf6280d424fcf587de79fec` → `0 hit(s); 0 warning(s); 440 in-scope added line(s) in 9 file(s) checked; mode=error`, rc 0.
- Cargo: nie uruchamiano w tej rundzie (kod Rust nie zmieniony); `CARGO_TARGET_DIR` nie powstał, nie było czego usuwać.
- Sprzątanie TMPDIR: test z zarzutu 1 w poprawionej wersji usuwa własny katalog także przy regresji sprzątania.

## BLOKADY

1. Zarzut 3 (SIGINT/SIGTERM po powrocie `spawnSync`): DO DECYZJI CZŁOWIEKA, nie blokuje K2.
2. Pełny pomiar bramek długich cargo (10), web-compare-lokalnie, gpu3d-lokalnie, bridge-contract-cjs: nadal NIE ZMIERZONE (próg 8 GB; wolne miejsce wg ewaluacji 7,0 GB). Decyzja właściciela.
3. Pozostałości w TMPDIR z bramek frontend-v2 i rust-testy-po-lint: pre-existing, poza zakresem K2, do osobnego tematu.
4. Trailer `Co-Authored-By`: zgodnie z atrybucją sesji podano `Claude Haiku 5.5 <noreply@anthropic.com>` zamiast dosłownego `Claude <noreply@anthropic.com>` z dispatchu (jak w r1 i r2). `Claude-Session` bez zmian.

## RUNDY

3/10 (ta sama runda, ten sam temat, ten sam ID; bez nowej rundy dla tej odpowiedzi).

## NASTĘPNY KROK

Evaluator r3 (ponowna ocena commita obrony) albo bezpośrednio Final Control (runda 3/10) na commicie obrony. Decyzje właściciela: zarzut 3 (SIGTERM, wariant a/b) i zakres pełnego pomiaru cargo. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

DEPLOY/PUSH: NIE WYKONANO
