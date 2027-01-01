# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101
GOAL: Poz. 202: strażnik języka (tools/i18n/check-new-code-en.mjs) w bramkach przed pushem (tools/bramki-przed-push) liczy też linie wniesione scaleniem z gałęzi claude-*, tak jak CI (--unlinted-ref).
ZMIANY/COMMIT: fedee335319c5a8d80cecdb5a7314e7f999fc8b3 (gałąź claude-wip/d5-sjsc), commit d93770717a (dispatch) i fedee33531 (poprawka). Zakres eea53b98c5782ee696548ca48dadeaad978c273e..fedee335: 3 pliki, 41 dodań, 2 usunięcia:
- tools/bramki-przed-push.map.json (poz. i18n-kod-en: opis + argv dodaje `--unlinted-ref refs/remotes/origin/rust-port-wip/claude-*`)
- tools/bramki-przed-push.test.mjs (nowy test K-SJSC, linie 1493-1506)
- dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-STRAZNIK-JEZYKA-SCALENIA-20270101/00-dispatch.md (dispatch)
Allowlista zachowana. tools/i18n/ nietknięte, checker nie zmieniany, gra/ nietknięte. merge-base z bazą = eea53b98c5 (zgodnie z dispatchem).

## Zarzuty
Brak zarzutów i brak odpowiedzi (zgodnie z wejściem). Brak orzeczeń NAPRAW/ODDAL/DO DECYZJI CZŁOWIEKA.

## K1 — tabela kryteriów (pomiar na fedee335)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: CI vs bramki na scaleniu claude-* z polską linią; przed zmianą przepuszczają, CI czerwone, po zmianie czerwienieją | Syntetyczne repo (main; claude-x z linią `// zażółć` w tools/pl.mjs; work scala claude-x; kandydat civ3-main = main+1 commit). Przed zmianą, argv CI bez `--unlinted-ref` (`--mode error --base 0000 --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --own-branch work --push`): `new-code-en: 0 hit(s)`, rc=0. Argv bramki przed zmianą z `--check-merged-side`: 0 trafień, ale rc=3 ("nie sprawdzono", strony scalenia nie leżą na linii kandydata; efekt geometrii scenariusza, nie tej zmiany). Po zmianie, argv bramki (z `--unlinted-ref`, `--check-merged-side`): `1 hit(s)`, rc=1, komunikat "1 commit(s) reached through a merge from an unlinted branch ... are counted". Po zmianie, argv CI: `1 hit(s)`, rc=1. | spełnione (z zastrzeżeniem: argv bramki przed zmianą w tym scenariuszu dał rc=3, nie rc=0; patrz Notatki) |
| K2: bramki używają tej samej logiki i argumentów co CI (z .github/workflows/code-language.yml), bez zmiany progów i znaczenia strażnika | Porównanie argv: CI `--mode error --base $BASE_SHA --fallback-base origin/$DEFAULT_BRANCH --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --own-branch $OWN_BRANCH [--push]`; bramka `--mode error --base 000... --fallback-base origin/main --base-candidate ... --unlinted-ref ... --push --check-merged-side`. Zgodne: --mode, --base-candidate, --unlinted-ref, wartości. Różnice zamierzone i udokumentowane: --check-merged-side tylko w bramce (CI nie ma, komentarz w workflow); --own-branch tylko w CI (checker l. 68-70: "The local gate has no --own-branch"; test l. 1226-1228 to asercja). Różnica --base (zero vs BASE_SHA) wynika z lokalnego pushu bez `before`; CI też używa zera dla workflow_dispatch. Diff nie dotyka checkera ani progów. | spełnione |
| K3: test automatyczny czerwieniejący po cofnięciu zmiany; `node --test tools/*.test.mjs` zielone; `git diff --check` czysto | Cofnięcie map.json do wersji z eea53b98 (kopia, nie checkout) i `node --test tools/bramki-przed-push.test.mjs`: `not ok 85 - K-SJSC ...`, pass 84, fail 1. Przywrócenie z kopii: pass 85, fail 0, `git status` czyste. `node --test tools/bramki-przed-push.test.mjs`: 85/85 pass. `node --test tools/*.test.mjs`: tests 803, pass 803, fail 0. `git diff --check eea53b98..fedee335`: rc=0, bez wyjścia. | spełnione |

Dodatkowo (wymóg dispatchu przed oddaniem): `node tools/i18n/check-new-code-en.mjs --mode error --base eea53b98... --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --push --check-merged-side`: `new-code-en: 0 hit(s); ... 16 in-scope added line(s) in 1 file(s) checked ... mode=error`, rc=0.

Kryteriów niemierzalnych: brak. Limit rund (1/10) nie dotyczy tej rundy.

## Notatki (bez wymogu poprawki przed integracją)
1. Test K-SJSC sprawdza tylko --mode, --base-candidate i --unlinted-ref. Nie sprawdza --own-branch ani --fallback-base. Brak tych asercji nie jest wadą tej zmiany (różnica --own-branch jest zamierzona), ale test nie pilnuje pełnej zgodności argv.
2. Wynik rc=3 bramki z --check-merged-side w scenariuszu syntetycznym (obie strony scalenia poza linią kandydata wip) nie wynika z tej poprawki. Pochodzi z istniejącego zachowania checkera, nie został zmieniony.
3. Konfiguracja `refs/remotes/origin/rust-port-wip/claude-*` jest wpisana także w CI; poprawka nie zmienia progów.

## Sprzątanie
Worktree FC (fc-JEZYKA-SCALENIA-20270101-r1) usunięty i `git worktree prune` wykonany. Katalogi testowe k1repo i k1repo2 oraz kopia map usunięte. Cargo nie uruchamiano (poza zakresem tej rundy). Worktree wt-sjsc (autora) pozostawiony nietknięty.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora po Final Control (bez zmian kodu). Zalecenie: dopisać asercję --own-branch lub --fallback-base do testu K-SJSC w kolejnej paczce, nieblokująco.
DEPLOY/PUSH: NIE WYKONANO
