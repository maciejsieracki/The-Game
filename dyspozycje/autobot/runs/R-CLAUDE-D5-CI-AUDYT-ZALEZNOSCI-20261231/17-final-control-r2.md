# 17-final-control-r2 — R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231
GOAL: CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.
ZMIANY/COMMIT: stan badany: aab43df3e6 (claude-wip/d5-audyt). Baza merge-base = b373280944977615510d181ab7dfb3dac7bdc8d9. Zakres (git diff --name-only, 7 plików, wszystkie w allowliście):
- .github/workflows/dependency-audit.yml (nowy, 124 linie)
- tools/bramki-przed-push.map.json (wpis dependency-audit.yml, +18)
- dyspozycje/autobot/runs/R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231/ (katalog runu)
Brak zmian w gra/, gra-robocza/, gra-kanon/, w Cargo.lock i package-lock.json (git diff --quiet: zmian 0), w tools/*.test.mjs. Brak zmian w kodzie przez Final Control. Nie commitowałem.

## Zarzuty (orzeczenia)

1. ODDAL. Brak wady do naprawy: potwierdzam, że nie ma defektu w zakresie tematu (patrz tabela K1-K4 poniżej).
2. DO DECYZJI CZŁOWIEKA. Tekst kryterium GOAL („nie czerwieni PR ani wip”) i K2 („awaria samego narzędzia jest widoczna”) są w tensji: K2 realizowany jest przez `exit 1` tylko przy awarii narzędzia (`tool_fail`, dependency-audit.yml:87-90, 121-124), a znaleziska nie kończą joba błędem (`rc=$?` przechwycone w :74-75 i :109-110). Właściciel rozstrzyga, czy awaria narzędzia ma czerwienić job, czy tylko być widoczna w podsumowaniu. Nie blokuje integracji w tej postaci.
3. ODDAL (notatka na przyszłość). Potwierdzone: `actions/checkout@v4` (:45) i `dtolnay/rust-toolchain@1.100.1` (:50) są przypięte tagami, nie SHA. W `.github/workflows` i `.github/scripts` nie ma żadnego pinu SHA (grep: 0 trafień), więc to zgodne z konwencją repo. Zdalnej obecności tagów nie zweryfikowano (brak dostępu GitHub API do repo w sesji).
4. ODDAL. Faktyczne linie w pliku workflow: `rc=0` i `|| rc=$?` są w wierszach 74-75 (cargo) i 109-110 (npm), co potwierdza zarzut. Nie czytałem raportu Operatora (katalog raportów poza zakresem tej roli), więc nie orzekam, jakie numery tam podano. Błąd, jeśli występuje, dotyczy numeracji linii w raporcie, nie kodu; bez wpływu na wynik.
5. ODDAL. Różnica 121 (Operator) vs 124 (Evaluator) nie wpływa na werdykt. Mój pomiar: `node tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9` → rc=0, „0 hit(s); 0 warning(s); 124 in-scope added line(s) in 1 file(s) checked; own commits 6”. Liczba zależy od zakresu commitów; rc 0 we wszystkich pomiarach.
6. DO DECYZJI CZŁOWIEKA. Realny run joba w GitHub Actions nie był wykonany: push jest poza zakresem tematu, a API GitHub dla tego repo jest niedostępne w sesji (HTTP 403). Dowód zastępczy: actionlint, shellcheck na blokach `run:` i realne uruchomienie kroków z cargo-audit 0.23.0 i npm audit (poniżej). Decyzja o pushu i weryfikacji na GitHubie należy do właściciela.

## Tabela kryteriów końca (K1-K4 z dispatchu; dopisków rund brak poza zarzutami)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: spis śledzonych Cargo.lock i package-lock.json poza gra/, gra-robocza/, gra-kanon/ | `git ls-files '*Cargo.lock' '*package-lock.json' \| grep -vE '^(gra\|gra-robocza\|gra-kanon)/'` → 9 plików: 8 × Cargo.lock (rust-port/client, engine, i18n, renderer, renderer/tools/web_compare/engine_inputs, spike-gpu-embed, view-model; src-tauri) + 1 × package-lock.json (src-tauri/frontend-v2) | spełnione |
| K1b: lokalny wynik audytu (liczby wg wagi) | `cargo audit --json --file <lock>` (cargo-audit 0.23.0, zainstalowany `cargo install --version 0.23.0 --locked`), wynik vuln / warn: client 3/7 (rc 1); engine 3/4 (rc 1); i18n 0/0 (rc 0); renderer 4/8 (rc 1); web_compare engine_inputs 3/4 (rc 1); spike-gpu-embed 5/15 (rc 1); view-model 3/3 (rc 1); src-tauri 5/18 (rc 1). Suma cargo: 26 podatności, 59 ostrzeżeń. `npm audit --package-lock-only --json` w src-tauri/frontend-v2: critical 1, high 1, moderate 1, low 0, total 3 (rc 1). Pomiar na aab43df3e6; locki nie zmienione względem bazy, więc wynik „przed” = „po”. | spełnione |
| K2a: job raportujący, wynik w GITHUB_STEP_SUMMARY | `grep -n GITHUB_STEP_SUMMARY .github/workflows/dependency-audit.yml` → zapisy tabel cargo i npm (:64-68, :77, :85, :97-103, :112, :119) | spełnione |
| K2b: znaleziska nie dają czerwonego joba, awaria narzędzia jest widoczna | rc przechwycone `|| rc=$?` (:74-75, :109-110); exit 1 tylko przy `tool_fail` (:87-90, :121-124). Test ścieżki awarii: `cargo audit --json --file /nonexistent.lock` → rc 2, brak pola `.vulnerabilities.count` → gałąź TOOL ERROR. Test ścieżki znalezisk: rc 1 z poprawnym JSON → gałąź „reported”. | spełnione |
| K3a: wersja cargo-audit przypięta | `CARGO_AUDIT_VERSION: "0.23.0"` (:42), `cargo install ... --version "${CARGO_AUDIT_VERSION}" --locked` (:55); `cargo audit --version` → cargo-audit-audit 0.23.0 | spełnione |
| K3b: akcje przypięte | :45 `actions/checkout@v4`, :50 `dtolnay/rust-toolchain@1.100.1` — przypięcie tagiem, nie SHA. Zgodne z 0 pinami SHA w repo (zarzut 3). | spełnione z uwagą (patrz zarzut 3) |
| K3c: uprawnienia contents: read | :28-29 `permissions: contents: read` | spełnione |
| K3d: bez sekretów | `grep -n 'secrets\.' .github/workflows/dependency-audit.yml` → 0 | spełnione |
| K3e: paths obejmują pliki lock | :15-17 `**/Cargo.lock`, `**/package-lock.json`; :22-23 to samo dla push; wykluczenie `!gra/**` | spełnione |
| K4a: actionlint | `actionlint .github/workflows/dependency-audit.yml` → rc 0 | spełnione |
| K4b: shellcheck | Bloki `run:` wyciągnięte z pliku (awk, 10 spacji wcięcia), `shellcheck -s bash` → rc 0 (narzędzie shellcheck 0.9.0) | spełnione |
| K4c: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 715, pass 715, fail 0 | spełnione |
| K4d: check-new-code-en --base <BAZA>, rc 0 | `node tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9` → rc 0, 0 trafień, 124 linie w zakresie | spełnione |
| K4e: git diff --check | `git diff --check b373280944977615510d181ab7dfb3dac7bdc8d9 aab43df3e6` → rc 0 | spełnione |
| Dodatkowo: test mapy bramek | `node --test tools/bramki-przed-push.test.mjs` → pass 66, fail 0 (wpis dependency-audit.yml w mapie, lokalne: actionlint, cargo-locked) | spełnione |
| Dodatkowo: allowlista | `git diff --name-only` → tylko pliki z allowlisty (patrz ZMIANY/COMMIT) | spełnione |
| Realny run joba w GitHub Actions | Niemierzalne w tej sesji: push zakazany w temacie, GitHub API dla repo: HTTP 403 | nie zmierzono (powód podany) |
| Istnienie tagów akcji w repo zewnętrznym (dtolnay, actions/checkout) | `gh api repos/.../git/refs/tags/...` → HTTP 403 (brak dostępu) | nie zmierzono (powód podany) |

Uwaga do liczby rund: dispatch podaje „RUNDA: 1/5”, zlecenie „Runda 2/10”. Raport używa numeru z zlecenia (2/10); rozbieżność do rozstrzygnięcia przez orkiestratora.

## Procedura sprzątania
Worktree FC (`fc-UDYT-ZALEZNOSCI-20261231-r2`) usunięty; katalog cargo target i narzędzie cargo-audit (w katalogu scratchpad) usunięte po bramkach. Cargo używany z prywatnym CARGO_TARGET_DIR, nie z `wt-audyt/.target`, aby nie kolidować z równoległymi tematami.

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false. Brak wad wymagających poprawki kodu. Dwa punkty do decyzji człowieka (zarzut 2 o czerwieniu awarii narzędzia; zarzut 6 o realnym runie w GitHub Actions) oraz jedna notatka na przyszłość (zarzut 3, piny SHA).

NASTĘPNY KROK: decyzja właściciela w sprawie zarzutów 2 i 6; po pozytywnej decyzji — orkiestrator wykonuje integrację według obiegu (bez deployu i pushu bez osobnej autoryzacji).
DEPLOY/PUSH: NIE WYKONANO
