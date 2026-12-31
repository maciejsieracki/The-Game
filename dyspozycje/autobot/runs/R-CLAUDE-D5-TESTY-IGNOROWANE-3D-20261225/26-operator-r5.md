STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Strażnik #[ignore] (tools/ignorowane-testy.mjs) nie zależy od numerów linii. Naprawa ustaleń FC runda 5, pkt 1 = DOPISEK DZIAŁU 2026-12-30, RUNDA 5 (R1–R4) z 00-dispatch.md. Reszty nie zmieniano.
ZMIANY/COMMIT: 5b6628dc91d202564a0e92194ccb2e9a8bcb26f7 na gałęzi claude-wip/d5-ignorowane-3d (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignorowane-3d). Allowlista: tools/ignorowane-testy-lista.json (usunięte pole `linia` z 14 wpisów), tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs. Dodany raport 26-operator-r5.md. Zakres diffu od df25aaf40e: 3 pliki tools, bez kodu Rust, Cargo, workflow i gra/. Push i merge nie wykonywane.

Realizacja DOPISKU RUNDA 5:
- R1: rozpoznanie #[ignore] po pliku i nazwie funkcji; porównanie `linia` usunięte z porownaj(). Nadal czerwone: #[ignore] spoza listy, wpis bez testu w kodzie, brak powodu, dwa testy o tej samej nazwie w pliku (niejednoznaczne), niezgodna liczba.
- R2: pole `linia` usunięte z listy JSON (14 wpisów, JSON poprawny). Walidacja `linia` usunięta z sprawdzListe(). Runner nie czytał tego pola (sprawdzone grep-em po tools/ i workflow); `linia` zostaje tylko w komunikatach o miejscu w pliku źródłowym, wyliczanym na bieżąco.
- R3: nowe testy: przesunięty test w pliku (wstawki nad nim) zostaje zielony; nowy #[ignore] dodany nad wpisem jest czerwony (perf_nowy spoza listy). Test sprawdzListe: lista bez pola linia jest poprawna.
- R4: bramki G8 uruchomione na bieżącym wip (poniżej).

Mutacje na prawdziwym drzewie (przywrócone, git status czysty poza commitem):
- wstawienie dwóch linii nad testem w src-tauri/src/gpu3d/runtime.rs: --straznik exit 0 (zielony)
- dopisanie nowego `#[ignore = "mutacja"]` z testem zz_nowy_mutant: exit 1, komunikat `runtime.rs:3391: zz_nowy_mutant: #[ignore] spoza listy` oraz `liczba #[ignore] ... (15) ... (14)` (czerwony)

TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 524 pass, 0 fail, exit 0 (log: /tmp/claude-0/s/978716030049/scratchpad/mut-d5r5/node-test.txt)
- node --test tools/ignorowane-testy.test.mjs: 40 pass przed commitem tej rundy po edycji testów; po commicie pełny zestaw jak wyżej
- node tools/ignorowane-testy.mjs --straznik: "OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem", exit 0
- actionlint .github/workflows/*.yml: exit 0, bez uwag
- node tools/rust-testy-po-lint.mjs: violations=0, exit 0
- node tools/rust-lint-coverage.mjs: covered=6 exceptions=1 missing=0 stale=0, exit 0
- node tools/cargo-locked-check.mjs: naruszeń=0, exit 0
- tools/bramki-przed-push.test.mjs (mapa bramek, test K2 i-18n-kod-en): 66 pass, 0 fail
- KOD-EN: node tools/i18n/check-new-code-en.mjs --mode error --base df25aaf40e: 0 hit, exit 0; 2 ostrzeżenia (nie blokują): wyraz "sprawdz" w identyfikatorze sprawdzListe w tools/ignorowane-testy.test.mjs:135 (nazwa istniejącej funkcji, nie komentarz)
- git diff --check df25aaf40e HEAD: exit 0
- Cargo nie uruchamiano w tej rundzie (zmiany tylko w tools/ w JS). Brak katalogu CARGO_TARGET_DIR do usunięcia. df -h /: 15 GB wolne przed rundą.
- G2 (pomiary lavapipe) nie był zakresem tej rundy i nie powtarzano go.

BLOKADY: brak techniczny. Zasięg R2: pole linia nie ma już w liście, więc każda przyszła decyzja o pozycji w pliku wymaga innego źródła, co jest zgodne z R1/R2.

RUNDY: 5/5 (ostatnia runda; po niej limit LIMIT-5-EXCEEDED obowiązuje, jeśli FC zgłosi kolejny FAIL). Werdykt Evaluatora i FC rundy 5 do wykonania poza Operatorem.
NASTĘPNY KROK: Evaluator R5 sprawdza commit 5b6628dc91 względem R1–R4 i mutacje powyżej; następnie Final Control. Operator nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
