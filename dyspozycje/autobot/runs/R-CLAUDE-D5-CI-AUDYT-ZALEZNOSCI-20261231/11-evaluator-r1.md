# 11-evaluator-r1 — R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231
GOAL: CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.
ZMIANY/COMMIT: ocenia commit 2f9452380b861621e6b78fa8557d1f24643ce629 (claude-wip/d5-audyt), baza b373280944977615510d181ab7dfb3dac7bdc8d9. Diff względem bazy: 4 pliki, +253, wszystkie w allowliście: `.github/workflows/dependency-audit.yml` (nowy), `tools/bramki-przed-push.map.json` (wpis workflow), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231/00-dispatch.md` i `10-operator-r1.md`. Brak zmian w lockfile'ach, `gra/`, `gra-robocza/`, `gra-kanon/`. Ten raport nie jest commitowany.
TESTY:
- K1 (spis locków): 9 śledzonych locków poza gra/ (8× Cargo.lock, 1× src-tauri/frontend-v2/package-lock.json). Zgodne z raportem Operatora. Wyniki świeżym `cargo audit` 0.23.0 i `npm audit --package-lock-only` w świeżym worktree potwierdzają tabelę Operatora: client 3/7, engine 3/4, i18n 0/0, renderer 4/8, web_compare/engine_inputs 3/4, spike-gpu-embed 5/15, view-model 3/3, src-tauri 5/18; npm critical 1, high 1, moderate 1, low 0 (razem 3).
- K2/K3 (statyczna weryfikacja workflow): job `audit`, `permissions: contents: read` (top-level), `persist-credentials: false`, brak sekretów, paths obejmują `**/Cargo.lock` i `**/package-lock.json` z negacją `!gra/**`, cargo-audit przypięty do 0.23.0 z `--locked`. Czerwony job tylko przy braku wyniku JSON (`.vulnerabilities.count` / `.metadata.vulnerabilities.total` niebędące liczbą), co jest awarią narzędzia; podatności nie czerwienią joba. Potwierdzone: `cargo audit --file` działa, a wyniki z podatnościami dają rc=1 przy poprawnym JSON, więc jest to zgodne z logiką joba.
- K4: `actionlint -no-color .github/workflows/dependency-audit.yml` rc 0. shellcheck 0.9.0 na 3 blokach `run:` wyciągniętych z workflow: rc 0 dla każdego. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 715/715 pass, rc 0. `node tools/cargo-locked-check.mjs`: naruszeń=0, rc 0. `node tools/i18n/check-new-code-en.mjs --base b373280944977615510d181ab7dfb3dac7bdc8d9`: 0 trafień, rc 0. `git diff --check b373280944977615510d181ab7dfb3dac7bdc8d9 HEAD`: rc 0.
- Nie uruchamiano: push, rerunów CI, natywnej aplikacji Tauri (zakaz tematu). Pełny job GitHub Actions nie był wykonany; ocena jest statyczna plus symulacja komend lokalnie.
- Cargo: prywatny CARGO_TARGET_DIR w worktree usunięty po bramkach; cargo-audit zainstalowany do katalogu scratch i usunięty po ocenie. Świeży worktree ewaluatora usunięty.
BLOKADY: brak blokad technicznych.
RUNDY: 1/5 (00-dispatch.md: RUNDA 1/5). Wiadomość zlecenia podawała „1/10”; rozbieżność zgłoszona już przez Operatora i zostawiona orkiestratorowi do rozstrzygnięcia.
NASTĘPNY KROK: Obrona nie jest wymagana na podstawie tej oceny. Final Control: przegląd allowlisty i braku zmian w lockfile/gra/ oraz decyzja w sprawie rozbieżności rund 1/5 vs 1/10. Dowód w CI (pierwszy run joba po pushu) pozostaje poza zakresem agentów.

## Ustalenia (nie blokują PASS-WITH-NOTES; Obrona nie jest wymagana)

1. Pinning akcji: `actions/checkout@v4` i `dtolnay/rust-toolchain@1.100.1` są przypięte tagiem, nie SHA commita (`.github/workflows/dependency-audit.yml:45, :50`). Jest to zgodne z konwencją repo (30× checkout@v4, 17× rust-toolchain@1.100.1), więc nie traktuję tego jako wady. Dispatch K3 „akcje przypięte” jest spełnione w tym sensie. Jeśli właściciel chce pin SHA, to osobna zmiana dla całego repo.
2. Nieścisłość dowodu Operatora: raport `10-operator-r1.md` podaje `cargo-locked-check: workflow=13`. Po zmianie zmierzono `workflow=14` (baza ma 13 plików w `.github/workflows`, HEAD ma 14). Wynik bramki jest poprawny (naruszeń=0), tylko liczba w raporcie jest nieaktualna. Korekta w raporcie Operatora, bez wpływu na kod.
3. Rozbieżność numeracji rund (1/5 w dispatchu, 1/10 w wiadomości zlecenia) — do rozstrzygnięcia przez orkiestratora, opisane wyżej.
4. Ograniczenie dowodu: wynik joba w GitHub Actions nie został zweryfikowany (push zakazany). Operator słusznie oznaczył, że pierwszy run może wykazać błąd środowiskowy (advisory-db, czas `cargo install` poza 30 min). Taki wynik byłby TOOL ERROR, czyli zachowaniem zgodnym z projektem.

DEPLOY/PUSH: NIE WYKONANO
