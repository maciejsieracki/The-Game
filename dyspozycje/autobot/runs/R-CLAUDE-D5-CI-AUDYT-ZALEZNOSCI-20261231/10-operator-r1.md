# 10-operator-r1 — R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231
GOAL: CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.
ZMIANY/COMMIT: commit f4a1765908 na gałęzi claude-wip/d5-audyt (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-audyt), baza b373280944977615510d181ab7dfb3dac7bdc8d9.
  Allowlista: .github/workflows/dependency-audit.yml (nowy), tools/bramki-przed-push.map.json (wpis workflow, rozbieznosc dla cargo audit, wyjatek dla package-lock.json), katalog runu (ten raport).
  Lockfile'y i zależności: BEZ ZMIAN. gra/, gra-robocza/, gra-kanon/: nietknięte.

## Pomiar PRZED (K1)

Śledzone locki poza gra/ (9 plików):
- Cargo.lock: rust-port/client, rust-port/engine, rust-port/i18n, rust-port/renderer, rust-port/renderer/tools/web_compare/engine_inputs, rust-port/spike-gpu-embed, rust-port/view-model, src-tauri (8 plików)
- package-lock.json: src-tauri/frontend-v2/package-lock.json (1 plik)

Wynik cargo audit 0.23.0 (advisory-db pobrana przez proxy, bez błędów narzędzia):

| Lockfile | Podatności | Ostrzeżenia |
|---|---|---|
| rust-port/client | 3 | 7 |
| rust-port/engine | 3 | 4 |
| rust-port/i18n | 0 | 0 |
| rust-port/renderer | 4 | 8 |
| rust-port/renderer/tools/web_compare/engine_inputs | 3 | 4 |
| rust-port/spike-gpu-embed | 5 | 15 |
| rust-port/view-model | 3 | 3 |
| src-tauri | 5 | 18 |

Unikalne podatności Cargo (RUSTSEC): serde_json 1.0.151/1.0.154 (RUSTSEC-2026-0649, -0650, -0659), tokio 1.54.0 (RUSTSEC-2026-0384, tylko renderer), cookie 0.18.2 (RUSTSEC-2026-0594, spike-gpu-embed i src-tauri), url 2.5.8 (RUSTSEC-2026-0592, spike-gpu-embed i src-tauri). Advisory w wyniku JSON cargo-audit nie mają pola severity/CVSS, więc wagi Cargo nie da się podać z narzędzia (raport pokazuje liczby bez podziału na wagę).
Ostrzeżenia (nie podatności): unmaintained, unsound (spike-gpu-embed 3, src-tauri 3), yanked.

npm audit (src-tauri/frontend-v2/package-lock.json, `npm audit --package-lock-only --json`):
- critical 1: vite <=6.4.5 (bezpośrednia, fix: vite 8.4.6)
- high 1: parse5 7.0.0 - 8.1.0 (pośrednia, fix dostępny)
- moderate 1: esbuild <=0.24.2 (bezpośrednia, fix: esbuild 0.28.2)
- low 0; razem 3.

## Zmiany (K2, K3)

- Nowy workflow .github/workflows/dependency-audit.yml:
  - job `audit`, ubuntu-latest, timeout 30 min; `permissions: contents: read`; checkout z `persist-credentials: false`; brak sekretów.
  - Wyzwalacze: pull_request, push, workflow_dispatch; paths: `**/Cargo.lock`, `**/package-lock.json`, sam workflow, `!gra/**`.
  - cargo-audit przypięty do wersji 0.23.0, instalacja `cargo install --version 0.23.0 --locked`. Toolchain Rust 1.100.1 (ta sama akcja co cargo-locked.yml).
  - Krok cargo: iteruje po `git ls-files '*Cargo.lock'` poza gra/, zapisuje JSON, tabela w GITHUB_STEP_SUMMARY. Wynik nie czerwieni joba. Czerwony tylko gdy brak wyniku JSON (`.vulnerabilities.count` nieobecne), czyli awaria narzędzia / pobrania bazy.
  - Krok npm: `npm audit --package-lock-only --json` w katalogu każdego package-lock.json; tabela critical/high/moderate/low. Ta sama zasada: czerwony tylko przy awarii narzędzia (brak `.metadata.vulnerabilities.total`).
  - Komentarze i nazwy kroków po angielsku (K4, check-new-code-en).
- tools/bramki-przed-push.map.json: wpis `dependency-audit.yml` (lokalne: actionlint, cargo-locked); rozbieznosc `cargo audit --json` z powodem (raport CI-only, zewnetrzna baza RustSec); wyjatek `**/package-lock.json` z powodem (brak lokalnej bramki npm audit). Klucze w kolejności sortowania (test: map == lista workflow).

Akcje: actions/checkout@v4 i dtolnay/rust-toolchain@1.100.1 — przypięte tagiem, tak jak w istniejących workflow repo (nie SHA; zgodne z konwencją repo).

## Pomiar PO (K1/K2)

- cargo audit po zmianach: identyczne liczby jak PRZED (lockfile'y nietknięte), tabela wyżej. Różnica 0.
- npm audit po zmianach: identyczny wynik (critical 1, high 1, moderate 1, low 0) — symulacja kroku workflow lokalnie (ścieżka sukcesu; wyjście do tablicy poprawne).
- Czas: cargo audit 8 locków ~10 s wall (user 4.7 s); cargo install cargo-audit 0.23.0 ~ kilka minut (jednorazowo, poza bramkami; nie wchodzi w czas joba poza instalacją).

## TESTY (K4)

- actionlint -no-color: rc 0 (w tym shellcheck w run: blokach, shellcheck 0.9.0 lokalnie).
- shellcheck: dostępny (0.9.0); bloki run: sprawdzane przez actionlint.
- node tools/cargo-locked-check.mjs: rc 0, workflow=14, komend-cargo=58, Cargo.lock=8, naruszeń=0 (po zmianie; korekta Obrony r1: wcześniej podano workflow=13, komend-cargo=51, czyli stan bazy b373280944; baza: workflow=13, komend-cargo=51, Cargo.lock=8, naruszeń=0).
- node --test tools/bramki-przed-push.test.mjs: 66/66 ok (po dodaniu rozbieżności; przed nią 1 fail K2 dla `cargo audit`, naprawiony).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715/715 ok, rc 0.
- node tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9: rc 0, 0 trafień, 121 dodanych linii w zakresie.
- git diff --check (working tree): czysto; git diff --check HEAD~1 HEAD: rc 0.
- Nie uruchamiano: rerunów CI, push, npm ci (nie była potrzebna: npm audit działa na samym lockfile). Natywnej aplikacji Tauri: nie uruchamiano.
- Cargo target: /tmp/claude-0/s/978716030049/scratchpad/wt-audyt/.target usunięty po bramkach.

## BLOKADY

- Brak blokad technicznych. Uwaga: wynik pełnego joba w GitHub Actions nie został zweryfikowany (push zakazany w temacie); zweryfikowano składnię (actionlint), strażnik --locked, testy mapy i symulację kroków lokalnie.
- Pierwsza runda CI po pushu może wykazać błąd środowiskowy (pobranie advisory-db z GitHub albo czas cargo install > 30 min); wtedy job zgłosi TOOL ERROR i to będzie właściwe zachowanie.

## RUNDY

1/5 (00-dispatch.md: RUNDA 1/5; wiadomość zlecenia podawała 1/10 — rozbieżność do rozstrzygnięcia przez orkiestratora, bez wpływu na wynik tej rundy).

## NASTĘPNY KROK

Evaluator: weryfikacja K1-K4 na commicie f4a1765908 i ponowne uruchomienie testów wg listy wyżej. Final Control: przegląd allowlisty (dwa pliki kodu + katalog runu) i brak zmian w lockfile/gra/. Usuwanie podatności to osobne pozycje (tylko spisane w tym raporcie).

Pozycje do osobnej obsługi (nie w tym temacie): aktualizacja serde_json, tokio, cookie, url, vite, esbuild, parse5 w odpowiednich lockfile'ach.

DEPLOY/PUSH: NIE WYKONANO
