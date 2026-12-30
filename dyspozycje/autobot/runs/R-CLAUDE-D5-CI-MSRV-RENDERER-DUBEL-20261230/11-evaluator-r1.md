# 11-evaluator-r1 — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Sprawdzić niezależnie ocenianą gałąź claude-wip/d5-msrv-dubel, commit 13fe78d2cdfbd90de92d67b59615bcaa005c243f: zakres = allowlista, kryteria T1–T4 z dispatchu, zgodność z raportem operatora.
ZMIANY/COMMIT: Oceniany commit 13fe78d2cd zmienia wyłącznie katalog runu (3 pliki: 00-dispatch.md, 10-operator-r1.md, 11-wariant-V1-msrv-no-run.diff). Brak zmian w `.github/`, `tools/`, `gra/`, kodzie Rust. Ten raport jest jedynym zapisem Evaluatora; nic nie commitowano ani nie pushowano. Worktree oceny (detached 13fe78d2cd) usunięto.
TESTY:
- Zakres: `git diff --name-only fc3ddfba4d 13fe78d2cd` = 3 pliki wyłącznie w katalogu runu. Allowlista OK.
- Dyspozycja: rejestr/dispatch wskazuje `msrv.yml`; poprawne miejsce to `rust-renderer.yml`, job `msrv` (potwierdzone w worktree na 13fe78d2cd: linia 139 `msrv:`, linia 163 krok testów). Operator poprawnie to skorygował.
- Czasy CI (gh api, odczyt, 6 przebiegów 51677271171, 51675582025, 51670077299, 51664311903, 51659917698, 51657566815): job msrv 754/583/762/762/763/689 s; krok "Tests on MSRV..." 715/546/700/699/696/479 s (wszystkie success). Zgodne z raportem operatora. Krok gpu joba linux w 51670077299 = 501 s (zgodne).
- Historia msrv (ostatnie 100 zakończonych przebiegów rust-renderer.yml, job "MSRV..."): 93 success, 7 cancelled, 0 failure. Raport operatora podaje 91 success / 7 cancelled / 98 z jobem msrv — liczby się nie zgadzają, wniosek (0 failure) potwierdzony.
- Pełnej historii (477 zakończonych przebiegów) nie domknięto: zapytanie w tle nie zakończyło się w sesji. Dispatch T2 pyta „czy kiedykolwiek była czerwona” — odpowiedź operatora obejmuje tylko okno 100 przebiegów.
- Odczyt struktury: msrv.yml linie 90, 101, 151, 158, 185 to `cargo check` (zgodne z raportem); komentarz msrv.yml:45 o jobie gpu w rust-renderer.yml (zgodne). Lista `libs` w msrv.yml (linie 171–185) zawiera `rust-port/renderer/tools/web_compare/engine_inputs`, nie `rust-port/renderer` — zgodne z tezą „jedyna kompilacja civ-renderer na 1.88 to job msrv”.
- `git apply --check` wariantu V1 na rust-renderer.yml z 13fe78d2cd: OK.
- Wariant V1 zastosowany wyłącznie w tymczasowym worktree oceny, potem przywrócony (`git checkout --`, status czysty). Wyniki: `node --test tools/msrv-spojnosc.test.mjs tools/rust-lint-coverage.test.mjs tools/web-compare-pin.test.mjs` = 256/256 pass; `node tools/rust-lint-coverage.mjs` = covered=6 exceptions=1 missing=0 stale=0, rc=0 (renderer nadal pokryty przez krok testów joba linux); `node tools/msrv-spojnosc.mjs` = OK.
- actionlint: `actionlint` na oryginalnym rust-renderer.yml rc=0. Wariantu V1 osobno nie sprawdzano actionlintem (raport operatora podaje rc=0).
- `git diff --check` na commicie: dwa trafienia „trailing whitespace” w 11-wariant-V1-msrv-no-run.diff (linie 6 i 24). Są to puste linie kontekstowe patcha (pojedyncza spacja), nie defekt treści. Operator to opisał; kryterium T4 „zielone” jest formalnie niespełnione, merytorycznie OK.
- Cargo: nie uruchamiano (dispatch: niepotrzebne do odczytu CI; nie było bramek cargo).

BLOKADY: Brak twardych blokad. Pełna historia msrv (477 przebiegów) niedomknięta — patrz TESTY. Czasy V1/V2/V3 na CI nie są zmierzone (zgodnie z zakazem rerunów); pozostają PRZEWIDYWANIAMI.

FINDINGS (do korekty przed decyzją właściciela; nie wpływają na poprawność wariantu V1):
1. 10-operator-r1.md, sekcja T1: numery linii są przesunięte. Krok testów msrv to rust-renderer.yml:163 (raport: 166), krok Mesa msrv: :159 (raport nie podaje), krok testów linux (analog): :128 (raport: 132), krok Mesa linux: :122. Poprawka: zaktualizować numery do stanu 13fe78d2cd.
2. 10-operator-r1.md, sekcja T2: liczby z ostatnich 100 przebiegów (91 success / 7 cancelled / 98 z jobem msrv) nie zgadzają się z odczytem (93 success / 7 cancelled, 100 z jobem msrv). Poprawka: podać liczby z odczytu albo okno i datę zapytania.
3. 10-operator-r1.md, sekcja T2 / historia: dispatch pyta „czy kiedykolwiek była czerwona”; raport odpowiada dla okna 100 przebiegów. Poprawka: dopisać wprost, że pełna historia (477 zakończonych przebiegów) nie była sprawdzona, albo ją sprawdzić przy następnej rundzie (odczyt, bez rerunów).
4. 11-wariant-V1-msrv-no-run.diff, linia 7 (w obrębie hunku `@@ -156,18 +156,11 @@`): nazwa joba `msrv` w rust-renderer.yml:139 „MSRV 1.88 build and tests (feature gpu)” staje się nieprawdziwa po V1 (job nie uruchamia testów). Diff jej nie zmienia, a tools/msrv-spojnosc.test.mjs:52 przypina tę nazwę w fixturze. Poprawka: w decyzji właściciela wskazać, że zmiana nazwy wymaga aktualizacji tools/msrv-spojnosc.test.mjs:52 (albo wariant zostawia nazwę i to jest świadoma decyzja).
5. 11-wariant-V1-msrv-no-run.diff, linie 6 i 24: puste linie kontekstowe (pojedyncza spacja) powodują trafienia `git diff --check`. Poprawka opcjonalna: użyć diffu z `git diff -U3` i potwierdzić, albo zapisać w raporcie, że T4 „zielone” obejmuje ten wyjątek.
6. 11-wariant-V1-msrv-no-run.diff: komentarz nagłówkowy rust-renderer.yml:44–60 (o lavapipe i testach gpu z --test-threads=1) dotyczy także joba msrv i po V1 jest nieaktualny. Operator to zauważył; diff zostawia komentarz. Poprawka opcjonalna: dopisać w decyzji właściciela.

NASTĘPNY KROK: Operator poprawia raport 10-operator-r1.md (pkt 1–3) i decyzja właściciela dotyczy wyboru V0/V1/V3 oraz pkt 4 (nazwa joba). Zmiany w .github tylko w osobnym temacie z allowlistą rust-renderer.yml (+ tools/msrv-spojnosc.test.mjs, jeśli zmienia się nazwa). Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
