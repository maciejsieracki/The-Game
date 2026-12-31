# 12-obrona-r1 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: gałąź claude-wip/d5-macierz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-macierz. Baza obrony: 47d1a72502. Zmieniono: tools/ignorowane-testy.mjs (trzy komunikaty na angielski), ten raport 12-obrona-r1.md. Commit: patrz pole commit w wyniku strukturalnym. Zakres allowlisty rozszerzony o nowy job `ignorowane-plan` (patrz odpowiedź 1). Nie dotknięto gra/, nie użyto git add -A, nie pushowano.
TESTY:
- `node tools/ignorowane-testy.mjs --straznik` = `ignorowane-testy: OK: 17 #[ignore] w zrodle, 17 wpisow na liscie, wszystkie z powodem`, exit 0.
- `node tools/ignorowane-testy.mjs --uruchom --grupa` (bez klucza) = `ignorowane-testy: --grupa needs a group key (see --grupy)`, exit 2.
- `node tools/ignorowane-testy.mjs --uruchom --grupa nie-ma` = `ignorowane-testy: --grupa nie-ma: no such group (available: ...)`, exit 2 (komunikat z błędem bez zmian; angielski od bazy 625e500a).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` = tests 763, pass 763, fail 0.
- `actionlint .github/workflows/tauri-gpu3d.yml` = exit 0.
- `git diff --check` = czysto (exit 0).
- Testów GPU ani natywnej aplikacji nie uruchamiano. Cargo nie był potrzebny (brak zmian w Rust), więc katalog CARGO_TARGET_DIR nie powstał.
- Kontrola K4 po zmianach: `git diff 625e500a8d9f6aa685dfd9642d9dce8fd069f11d -- tools/ignorowane-testy.mjs | grep '^+' | grep blad|error:` — nowe komunikaty po angielsku; jedyne pozostałe polskie `blad:` to kod sprzed tematu (linie 577, 693 w bazie 625e500a, nie należą do diffu).
BLOKADY:
- Pierwszy realny przebieg macierzy na runnerze z lavapipe nie jest weryfikowalny lokalnie; wymaga ręcznego workflow_dispatch z testy_ignorowane=true po integracji, decyzja właściciela.
- Rezerwa 3600 s na konfigurację runnera nie jest zmierzona (szacunek).
- Brak. Zarzuty 1–3 obsłużone w tej rundzie (patrz niżej), żaden nie wymaga decyzji człowieka.

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):

1. PRZYJMUJĘ — nowy job `ignorowane-plan` jest technicznie konieczny: matrix w jobie `ignorowane` nie może czytać `needs.ignorowane-plan.outputs.grupy` bez wcześniejszego joba. Dowód: `.github/workflows/tauri-gpu3d.yml:278` = `  ignorowane-plan:`; `:311` = `  ignorowane:`; `:319` = `        grupa: ${{ fromJSON(needs.ignorowane-plan.outputs.grupy) }}`. Zakres allowlisty zostaje zaktualizowany tym raportem o: (a) job `ignorowane-plan` (manualny, ten sam warunek `workflow_dispatch && inputs.testy_ignorowane`, timeout 10 min, tylko checkout, setup-node, `--straznik` i `--grupy`, bez budowy i bez testów); (b) `needs` i `strategy.matrix` w jobie `ignorowane`. Zmian poza tym jobem w pliku nie ma. Operator nie opisał tego w ZMIANY/BLOKADY — ten raport to uzupełnia.

2. PRZYJMUJĘ — komunikat z linii 400 zmieniony na angielski. Dowód: `tools/ignorowane-testy.mjs:400` = `    return { blad: 'ignorowane-testy: --grupa needs a group key (see --grupy)' };`. Wynik uruchomienia: `ignorowane-testy: --grupa needs a group key (see --grupy)`, exit 2. Testy node 763/763 zielone.

3. PRZYJMUJĘ — komunikat z linii 601 zmieniony na angielski. Dowód: `tools/ignorowane-testy.mjs:601` = `    return { kod: 2, linie: [\`ignorowane-testy: error: cannot read ${WORKFLOW_PLIK}: ${err.message}\`] };`. Komunikat z linii 577 (`LISTA_PLIK`, istniejący w bazie 625e500a) pozostaje bez zmian, zgodnie z uwagą Evaluatora. Poza zarzutem, w tej samej klasie (K4, nowy kod): komunikat `blad:` w nowym bloku `--grupy` w `main()` zmieniony na `error:` — `tools/ignorowane-testy.mjs:677` = `      process.stderr.write(\`ignorowane-testy: error: ${err.message}\n\`);`. Linia 693 (blok `--uruchom`) jest sprzed tematu i nie była zmieniana.

4. PRZYJMUJĘ (ustalenie informacyjne, bez poprawki) — szacunek +30–40 min runnera zostaje jako szacunek, zgodnie z K2 i raportem Operatora `10-operator-r1.md` (sekcja „Koszt (szacunek, nie pomiar)”). Nic nie zmieniono.

ODCHYLENIA OD DISPATCHU (dla Final Control):
- Commit trailery: system wymaga atrybucji `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` (jak w commicie Operatora). Dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto wersji systemowej; różnica tylko w tej linii.
- Plik `11-evaluator-r1.md` jest nieśledzony w worktree; nie został dodany do commita.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ponowna ocena z tym samym ID: K1–K4 dla zmienionych plików i poprawek 1–3). Po PASS: Final Control, potem integracja orkiestratora. Pierwszy realny przebieg macierzy wymaga ręcznego workflow_dispatch po integracji.
DEPLOY/PUSH: NIE WYKONANO
