# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie (L1), błąd autora nadal czerwony (L2), scalenie HEAD sprawdza własne linie drugiej strony względem wip bez zgłaszania linii już obecnych na wip (L3), zwykły przypadek bez zmiany wyniku i czasu (L4), 0 fałszywych czerwieni (L5), testy i mutacje (L6), bramki L7. Ta runda: naprawa zarzutów 1–5 Evaluatora r1 (11-evaluator-r1.md).

ZMIANY/COMMIT: `a62bc21d6c945aa9cdf7a1da5d7a566310d8bec6` w gałęzi `claude-wip/d5-kod-en-lokalnie` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-lokalnie`), na bazie `d7e6a2523` (commit Operatora r1). Allowlista, 4 pliki (`git add` po nazwie): `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`, `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`. Diff: 65 wstawień, 24 usunięć. Nie zmieniono: `gra/`, `.github/`, `WERSJE.md`, Cargo, `tools/i18n/kod-en-dopuszczenia.tsv`, `tools/bramki-przed-push.mjs`. Pliki 10, 11 i 12 nieśledzone (bez commita, żeby nie samoodnosić się do SHA).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — Test „ta sama linia historii” w `pickWipSide` bierze tylko tipy kandydatów; fallback `origin/main` działa tylko przy dokładnym dopasowaniu. Dowód: `tools/i18n/check-new-code-en.mjs:702` (`pickWipSide(repo, parents, { exact: exactRefs, candidates })`), `:1217` (`candidateRefs: excluded`), `:1239` (`pickWipSide(repo, pass.headParents, { exact: pass.refs, candidates: pass.candidateRefs })`). Test regresji `tools/i18n/check-new-code-en.test.mjs:1342` („a candidate behind wip still gives the wip side…”): kandydat za wip + scalenie z gałęzi od main, oczekiwany hit i exit 1. Mutacja (w wywołaniu `candidates: pass.refs`, czyli dawne zachowanie): test pada (0 pass / 1 fail); plik przywrócony, `cmp` identyczny; po przywróceniu 252/252.
2. DO DECYZJI CZŁOWIEKA — Zmiana zachowania CI jest faktem i wycofuję twierdzenie Operatora „CI bez zmiany zachowania” dla scaleń z nieustaloną stroną wip. Dowód: przed zmianą `git show 0e5c01c:tools/i18n/check-new-code-en.mjs | grep -c pickWipSide` daje 0 (scalenia HEAD nie sprawdzały drugiej strony, exit 0). Teraz nieustalona strona trafia do `result.unchecked`, a `runCli` zwraca 3 (`tools/i18n/check-new-code-en.mjs`, gałąź `else if (result.unchecked.length > 0) exitCode = 3`). Krok „Lint added lines (blocking mode)” w `.github/workflows/code-language.yml` nie ma `continue-on-error`, więc job pada. Dla zwykłych commitów i scaleń z ustaloną stroną wyjście się nie zmienia (testy „clean merge”, „hit”, „already on wip”). Kryteria kolidują: L3 wymaga nie-zielonego wyniku przy nieustalonej stronie, L4 mówi „CI bez zmiany zachowania”. Wybór należy do właściciela: (a) przyjąć czerwień przy nieustalonej stronie (zgodne z L3) i osobno poprawić komentarz `code-language.yml:57–61` (linia 58 „exit 2, by design” jest nieaktualna: błąd git to teraz 3, błąd samego skryptu 2); to wymaga rozszerzenia allowlisty albo osobnego tematu; (b) wymagać zieleni przy nieustalonej stronie, co łamie L3. Workflow nie został zmieniony (poza allowlistą).
3. PRZYJMUJĘ — Nieoczekiwany wyjątek skryptu to teraz `ScriptError` i exit 2 (czerwona), nie NIE SPRAWDZONO. Dowód: klasa `tools/i18n/check-new-code-en.mjs:329`; `toLintError` zwraca `new ScriptError(...)` (`:517`); `exitCodeOfFailure` (`:1362`) mapuje `ScriptError` na 2; `describeFailure` (`:1373`) pisze „błąd samego skryptu kontroli, to nie wynik sprawdzania kodu”. Błędy środowiska (brak commita, brak wspólnej historii, git, `ERR_STRING_TOO_LONG`, limit bufora, brak katalogu tymczasowego) zostają na 3, jako `LintError`; ta granica jest w testach (`new LintError` → 3). Test: `check-new-code-en.test.mjs:1036` („R6-3 errors…”) z asercjami exit 2 i tekstu. Mutacja (usunięcie `ScriptError` z `exitCodeOfFailure`): test pada (1 fail); plik przywrócony, `cmp` identyczny.
4. PRZYJMUJĘ — Komentarz „Maps an error to the one line the CLI prints.” przeniesiony nad `describeFailure` (`tools/i18n/check-new-code-en.mjs:1365–1366`); `exitCodeOfFailure` (`:1358–1362`) ma własny, aktualny komentarz.
5. PRZYJMUJĘ — Polecenie `git fetch` dla `origin/main` ma jedno źródło: komunikat checkera (`tools/i18n/check-new-code-en.mjs:548`, „gotowe polecenie”). Usunięto `podpowiedz` z bramki `i18n-kod-en` w `tools/bramki-przed-push.map.json:17–23` (zostało `kodNieSprawdzono: 3`). Mechanizm w `tools/bramki-przed-push.mjs:492` nie zmieniany, bo jest ogólny. Test L1 map (`tools/bramki-przed-push.test.mjs:1007`) sprawdza brak `podpowiedz`; test L1 real sprawdza, że polecenie występuje w powodzie dokładnie raz. Skutek uboczny: gdy brak kandydata wip, checker podaje placeholder `<gałąź wip>` (w `pickWipSide`), bo skrypt nie zna nazwy gałęzi; poprzednia konkretna komenda z mapy znikła. Do rozważenia w osobnym temacie.

## Poprawki poza listą zarzutów

- Komentarz nagłówka „Merge heads” (`check-new-code-en.mjs:82–91`) i blok kodów wyjścia (`:93–102`) zaktualizowane do nowej reguły (fallback tylko do dokładnego dopasowania; kod 2 także dla błędu skryptu). Bez tego nagłówek mówiłby co innego niż kod.
- Test L1 real w `bramki-przed-push.test.mjs` sprawdza teraz „gotowe polecenie” zamiast „co uruchomic”.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 102/102 (przed: 101/101; nowy test regresji zarzutu 1).
- `node --test tools/bramki-przed-push.test.mjs`: 62/62 (bez nowych testów; zmienione asercje L1 map i L1 real).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (L7): 252/252, 0 błędów (przed: 251/251).
- `actionlint .github/workflows/*.yml`: exit 0 (workflow nie zmieniony).
- `git diff --check`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126` (HEAD `a62bc21d6`): exit 0, 0 trafień, 22 ostrzeżenia (przed: 19; netto +3, wszystkie nieblokujące, polskie słowa bez znaków w nowych literałach, np. `check-new-code-en.mjs:713, :716, :1374`).
- Mutacje (L6) dla poprawek: patrz zarzuty 1 i 3. Mutacje z Operatora (usunięty drugi przebieg, NIE SPRAWDZONO jako CZERWONA, kod 3 jako 2) nie były powtarzane; kod, których dotyczą, nie zmienił się poza opisanymi miejscami.
- Cargo nieużywany (brak `.target`), `node_modules` nieużywane. Worktree tematu zachowany. Pliki pomocnicze w scratchpadzie usunięte.

## Ograniczenia

- L5 (0 fałszywych czerwieni na wip + gałęziach -fc) NIE powtórzono po zmianie `pickWipSide`. Trial Operatora (konflikty rozwiązane na stronę wip) dotyczy kodu sprzed poprawki zarzutu 1 i jest słaby (uwaga Evaluatora). Evaluator r2 mierzy L5 od nowa, na realistycznych scaleniach.
- L1 end-to-end w płytkim klonie: pokryte testem `L1 real` (przechodzi); nie powtórzono ręcznie w sandboxie Evaluatora.
- Trailer commitu: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, zgodnie z atrybucją sesji (system); `Claude-Session` identyczny. Odchylenie od dispatchu zgłaszam jawnie.

## Granice

- Nie pushowano, nie tworzono PR, nie mergowano, nie uruchamiano rerunów CI, nie uruchamiano natywnej aplikacji Tauri.
- `gra/`, `.github/`, `WERSJE.md` nietknięte. Web nie był potrzebny do rozstrzygnięć tej rundy.

## RUNDY

1/5 (obrona r1; Operator i Evaluator r1 także 1/5).

## NASTĘPNY KROK

Evaluator r2 mierzy L1–L7 od nowa na `a62bc21d6`, w tym L5 na realistycznych scaleniach. Przed integracją właściciel rozstrzyga zarzut 2 (czerwień CI przy nieustalonej stronie wip: akceptacja plus osobny zakres na komentarz w `code-language.yml`, albo zmiana kryterium L3/L4).

DEPLOY/PUSH: NIE WYKONANO
