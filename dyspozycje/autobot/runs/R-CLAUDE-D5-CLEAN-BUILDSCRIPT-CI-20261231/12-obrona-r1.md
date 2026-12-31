# 12-obrona-r1 — R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231
GOAL: Naprawić czerwony test "prawdziwy cargo build: proces build-script-build wystartowal" w tools/clean-test-binaries.test.sh (CI "Tools tests") bez osłabiania asercji, oraz usunąć rozbieżność z dispatchem w diagnostyce przy niepowodzeniu (drzewo procesów cargo zamiast płaskiej listy host-wide).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — zarzut trafny. Blok diagnostyczny używał `pgrep -a -f 'cargo|rustc|build-script|build_script' | head -20`, czyli listy host-wide, która nie pokazywała potomków CARGO_PID i mogła ucinać właściwe procesy.
   Poprawka (commit 9573533e67):
   - nowa funkcja `diag_cargo_tree()` w `tools/clean-test-binaries.test.sh`: wypisuje `pid`, `ppid` (z `/proc/<pid>/stat`) i `cmdline` (z `/proc/<pid>/cmdline`) dla `"$CARGO_PID"` oraz dla `descendants "$CARGO_PID"`;
   - w bloku diagnostycznym (ok. linia 431) `pgrep -a ...| head -20 | sed ...` zastąpione przez `diag_cargo_tree | sed 's/^/  diag    /'`;
   - linia z katalogami build (`diag  katalogi build: ...`) zachowana bez zmian;
   - asercja `check "prawdziwy cargo build: proces build-script-build wystartowal" [ "$bs" -eq 1 ]` nietknięta.
   Dowód funkcji: smoke test na żywym drzewie (`bash -c 'sleep 100 & ...'`) wypisał pid/ppid/cmdline korzenia i potomków, np. `pid=3918 ppid=3917 bash -c sleep 100 & ...`, `pid=3920 ppid=3918 sleep 100`. Procesy zniknięte w trakcie są pokazywane jako `ppid=?` i `<brak cmdline>` bez błędu na stderr (`2>/dev/null` ustawione przed przekierowaniem `<`).
   Bramki: `bash -n` OK; `shellcheck` 0.9.0 na pliku — czysto; `git diff --check` — czysto.

2. ODRZUCAM (brak zarzutu do naprawy) — Evaluator w pkt 2 wpisał „Bez zastrzeżeń” (diff, `git diff --check`, `stop_cargo`, `build_script_alive`, kontrola reprodukcji). Nie wskazano defektu, więc nie wprowadzono zmian w tym punkcie. Dowód stanu: `git diff --stat 6d91bd9568 HEAD` = 3 pliki (`00-dispatch.md`, `10-operator-r1.md`, `tools/clean-test-binaries.test.sh`), `git diff --check 6d91bd9568 HEAD` — czysto; kontrola reprodukcji nie była wymagana do wykonania przeze mnie w tej rundzie (wynik zgłoszony przez Evaluatora).

## Zmiany / commit

- Commit: `9573533e67` (gałąź `claude-wip/d5-cb-ci`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-cb-ci`).
- Allowlista: `tools/clean-test-binaries.test.sh` (+10/-1 w bieżącej rundzie). Katalog runu: plik `12-obrona-r1.md` zapisany lokalnie, nie w commicie (SHA końcowego commita nie może być w samym commicie).
- Plik `dyspozycje/autobot/runs/R-CLAUDE-D5-CLEAN-BUILDSCRIPT-CI-20261231/11-evaluator-r1.md` jest nieśledzony w worktree i nie został dodany do commita (zakaz `git add -A`; należy do Evaluatora).
- Commit message po polsku, trailery: `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`.

## Testy

- `CARGO_TARGET_DIR=.../wt-cb-ci/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 bash tools/clean-test-binaries.test.sh` (uid 0, root): RC=0, `== wynik: 85 ok, 0 FAIL, 0 SKIP`. Log: `/tmp/claude-0/s/978716030049/scratchpad/cb-ci-test-r1.log`.
- Asercja T10d (build-script-build wystartowal) zielona w tym przebiegu.
- Diagnostyka (`diag_cargo_tree`) nie została wyzwolona w przebiegu, bo asercja przeszła; działanie funkcji potwierdzone smoke testem (patrz pkt 1).
- `shellcheck` 0.9.0: czysto. Wymagany przez K3 shellcheck 0.11 NIE był dostępny w tym środowisku (`shellcheck --version` = 0.9.0); niewykonane.
- Mutacje 15/15 (K1): nie uruchomiono — w repo nie znaleziono osobnego harnessu mutacyjnego do tego skryptu; wynik nie jest tu podany.
- `git diff --check` — czysto.
- Usunięto `.target` w worktree po bramkach (`ls` potwierdza brak katalogu).

## Blokady

- Brak wykonalnych blokad dla tej rundy.
- Otwarte bramki z K3/K1: shellcheck 0.11 (brak narzędzia w środowisku) i mutacje 15/15 (brak harnessu w repo) — do potwierdzenia przez Evaluatora/CI.
- Nie wykonano pushu, merge, PR ani zmian w `gra/`. Nie uruchamiano natywnej aplikacji Tauri.

## Rundy

RUNDY: 1/10 (ta runda; ostatni werdykt Evaluatora: zarzut 1 do naprawy, zarzut 2 bez zastrzeżeń; decyzja wymagana: brak).

## Następny krok

Evaluator r2 na commicie `9573533e67`: weryfikacja diagnostyki (ewentualnie reprodukcja przy osobnym `CARGO_BUILD_BUILD_DIR`), shellcheck 0.11 w CI oraz mutacje 15/15.

DEPLOY/PUSH: NIE WYKONANO
