# 13 Final Control r1 — R-CLAUDE-D5-AUDYT-PO-PODBICIACH-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-AUDYT-PO-PODBICIACH-20261231
GOAL: Poz. 148 — po tematach DEP-* powtórzyć audyt podatności (npm audit dla package-lock poza gra*/, cargo audit lub porównanie z advisory-db), zgłosić co zostało. Bez zmian kodu.
ZMIANY/COMMIT: brak zmian przez FC. Stan badany: 2cc22dc311e5b327515fc91317f537b64ca66b29 (gałąź claude-wip/d5-audyt2). Baza: 6d91bd9568. Zakres zmian base..HEAD = 3 pliki, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-AUDYT-PO-PODBICIACH-20261231/` (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md) — zgodne z allowlistą („katalog runu"). Lockfile'y w base i w 2cc22dc są bajt-identyczne (`git diff --quiet 6d91bd9568 2cc22dc311 -- '*Cargo.lock' '*package-lock.json'` → brak różnic).
TESTY: patrz tabela K1–K3 poniżej.
BLOKADY: brak blokad dla integracji. Nie zmierzono w tej rundzie zgodności treści 10-operator-r1.md z tabelą K1 oraz rozdzielenia „osobno -fc" w tym raporcie (katalog raportów poza zakresem FC; wskazano w tabeli jako niezmierzone).
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (poza FC) po ewentualnym dopisaniu do raportu punktów z zarzutów 2–3 (nieblokujące).
DEPLOY/PUSH: NIE WYKONANO

## Środowisko pomiaru

- Świeży worktree detached na 2cc22dc311 (usunięty po pomiarze).
- Fetch: `git fetch origin rust-port-wip/civ3-claude-20261220` (FETCH_HEAD); potem `git fetch --prune origin` w 2026-12-31T15:35Z.
- advisory-db: `~/.cargo/advisory-db`, HEAD `3231c6234257742c4c9db43aa07cf9eaad7f9279` (2026-12-30 13:50:10 +0100).
- cargo-audit 0.23.0 (zainstalowany lokalnie do scratchpad, `cargo install cargo-audit --locked`), uruchomiony: `cargo-audit audit --no-fetch --db ~/.cargo/advisory-db -f <Cargo.lock> --json`.
- npm 10.9.9, node 22: `npm audit --package-lock-only --json` na kopii `src-tauri/frontend-v2/package-lock.json` w scratchpad (bez `npm ci`, bez zmian w repo). Źródło advisory npm: rejestr npm (live), data 2026-12-31.
- Surowe wyniki FC: `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-tools/out/*.json` oraz `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-npm/audit-frontend-v2.json`.

## Tabela K1 — lock → zgłoszenie → wersja → poprawka (pomiar FC, 2cc22dc311)

Lockfile'y poza gra*/ (wszystkie `git ls-files`): 8 × Cargo.lock + 1 × package-lock.json.

| Lock | Zgłoszenie | Pakiet / wersja | Poprawka |
|---|---|---|---|
| src-tauri/frontend-v2/package-lock.json | npm GHSA-wp8c-jm64-5g84 (high, DoS) | parse5 8.0.1 (zakres podatny `>=7.0.0 <8.1.1`, transitive) | parse5 >= 8.1.1 (npm: fixAvailable=true) |
| rust-port/client/Cargo.lock | RUSTSEC-2026-0206 (unmaintained), RUSTSEC-2026-0192 (unmaintained) | rustybuzz 0.20.1, ttf-parser 0.25.1 | brak wersji naprawczej (unmaintained) |
| rust-port/renderer/Cargo.lock | jw. | jw. | jw. |
| rust-port/spike-gpu-embed/Cargo.lock | unmaintained: RUSTSEC-2026-0543 (chrono 0.4.45), RUSTSEC-2024-0370 (proc-macro-error 1.0.4), RUSTSEC-2025-0081/0075/0080/0100/0098 (unic-* 0.9.0); unsound: RUSTSEC-2024-0429 (glib 0.18.5), RUSTSEC-2026-0717 (tao 0.35.3), RUSTSEC-2026-0386 (tokio 1.53.1) | jw. | brak wersji naprawczej dla unmaintained; unsound wymaga przeglądu (nie rozstrzygnięte w pomiarze) |
| src-tauri/Cargo.lock | unmaintained i unsound jak wyżej (rustybuzz, ttf-parser, chrono, proc-macro-error, unic-*; glib, tao, tokio) | jw. | jw. |
| rust-port/engine/Cargo.lock, rust-port/view-model/Cargo.lock, rust-port/renderer/tools/web_compare/engine_inputs/Cargo.lock | brak advisory (vulns=0, warnings tylko yanked) | — | — |
| rust-port/i18n/Cargo.lock | brak ostrzeżeń | — | — |

Yanked (ostrzeżenie, nie advisory) — występuje w wielu lockach: serde 1.0.229, serde_core 1.0.229, serde_derive 1.0.229, pin-project-lite 0.2.17 (client, engine, renderer, web_compare, spike-gpu-embed, view-model, src-tauri); owned_ttf_parser 0.25.1 (client, renderer, src-tauri); field-offset 0.3.6 (spike-gpu-embed, src-tauri). Poprawka: wersja niewycofana — nie ustalono w tym pomiarze (indeks cargo w cache nie był odczytany).

Podsumowanie cargo audit: vulns = 0 we wszystkich 8 lockfile'ach; warnings (unmaintained/unsound/yanked) jak w tabeli.

## Tabela kryteriów końca (dispatch: K1, K2, K3)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela lock → zgłoszenie → wersja → poprawka | Zmierzone tabelą powyżej: npm 1 finding (parse5 8.0.1 → >=8.1.1); cargo 8 lockfile'ów, vulns=0, warnings unmaintained/unsound/yanked z poprawką tylko dla yanked (nieustalona) | spełnione (pomiar własny FC) |
| K1 (zgodność treści raportu operatora z tabelą) | Nie zmierzone: katalog raportów poza zakresem FC | niezmierzone (patrz BLOKADY) |
| K2: stan liczony na SHA bazy | `git diff --quiet 6d91bd9568 2cc22dc311 -- '*Cargo.lock' '*package-lock.json'` → 0 różnic; base = 6d91bd9568 z dispatchu | spełnione |
| K2: osobno wskazać, co jest tylko na gałęziach -fc | Liczba refów `-fc$\|/fc$` (refs/remotes, po fetch --prune 15:35Z): 1105. Refs z non-gra lockiem (`git ls-tree -r --name-only` + grep `package-lock.json\|Cargo.lock`, bez gra*/): 699 (wszystkie to `package-lock.json`); z lockiem różniącym się od base 6d91bd9568: 697. Wynik 694 z zarzutu 2 NIE został odtworzony żadną z dwóch metod (patrz zarzut 2). | częściowo: wykonane, rozdzielenie w raporcie operatora niezmierzone |
| K3: git diff --check | `git diff --check 6d91bd9568 HEAD` → rc=0, brak wyjścia | spełnione |
| Allowlista | `git diff --name-only 6d91bd9568 HEAD` → 3 pliki w katalogu runu | spełnione |
| Brak `gra/` i brak cargo/npm w gra*/ | `git ls-files` lockfile'ów poza `gra*/` — lista powyżej; w tree nie zmieniono | spełnione |

## Orzeczenie per zarzut

1. „Brak wad w zakresie tematu do naprawy" — ODDAL (przyjęte; FC potwierdza: brak defektów w zakresie, diff hygiene OK, allowlista OK, tabela pomiarów zgodna z tezą „audyt został powtórzony, co zostało zgłoszone").
2. Liczba gałęzi -fc — NAPRAW (nieblokująca, do dopisania przy integracji). Zmierzone 2026-12-31T15:35–15:37Z: 1105 refów `-fc$|/fc$` (nie 1100); 699 refów z lockiem (nie 694); 697 z lockiem różniącym się od base. Liczby zależą od stanu remote-tracking refs w chwili fetch, więc przy raporcie trzeba podać polecenie i datę. Wnioski (które gałęzie mają lockfile) nie zmieniają się od tego, ale odniesienie „694" nie daje się odtworzyć z podanych metod — raport powinien podać definicję użytą przez operatora albo zastąpić liczbę wynikiem z tego polecenia:
   `git for-each-ref --format='%(refname)' refs/remotes | grep -E -- '-fc$|/fc$' | wc -l` oraz `git ls-tree -r --name-only <ref> | grep -E '(^|/)(package-lock\.json|Cargo\.lock)$' | grep -vE '^gra[^/]*/'`.
3. Surowe wyniki i powtarzalność — NAPRAW (nieblokująca, do dopisania przy integracji). Polecenia użyte przez FC: `cargo-audit audit --no-fetch --db ~/.cargo/advisory-db -f <lock> --json` (cargo-audit 0.23.0), `npm audit --package-lock-only --json` (npm 10.9.9) na kopii lock; advisory-db commit `3231c6234257742c4c9db43aa07cf9eaad7f9279`. Wyniki FC: scratchpad jak wyżej. Raport operatora powinien podać te same polecenia, wersje narzędzi i commit advisory-db.

## Werdykt

PASS-WITH-NOTES. Brak wady wymagającej poprawki przed integracją. Zarzuty 2 i 3 to korekty raportu operatora (liczby i powtarzalność), nie zmieniają wniosków audytu. Nie zmieniano kodu; nie commitowano; nie pushowano; nie mergowano; nie tworzono PR; nie uruchamiano natywnej aplikacji Tauri; `gra/` nietknięte.

Sprzątanie: usunięto worktree FC (`fc-T-PO-PODBICIACH-20261231-r1`) i katalog `.target` (661M) po pomiarze cargo-audit. Narzędzie cargo-audit pozostaje w scratchpad (`fc-r1-tools/root/bin`).
