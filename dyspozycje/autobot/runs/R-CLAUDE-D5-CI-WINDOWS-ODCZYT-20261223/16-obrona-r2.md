# 16-obrona-r2 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Znany jest aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i z listą tego, czego CI na Windows w ogóle nie sprawdza.
ZMIANY/COMMIT: Allowlista: wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/`. Zmienione: `RAPORT.md` (pkt 1–3 z zarzutów Evaluatora oraz jedna korekta wykryta przy weryfikacji, patrz nota) i nowy plik `16-obrona-r2.md`. Baza: 74138c95e. Pełny SHA commita: pole `commit` w StructuredOutput. Kod, workflow, `src-tauri/`, `rust-port/`, `gra/` bez zmian. Pliki `13-final-control-r1.md` i `15-evaluator-r2.md` są nieśledzone w worktree i nie zostały dodane do commita (nie są wytworem Obrony).
ODPOWIEDZI:
1. PRZYJMUJĘ — zarzut trafny. `gh api repos/maciejsieracki/The-Game/actions/jobs/<id>` (GET) potwierdza czasy jobów Windows: 158403135171 = 46 min 28 s, 158451284038 = 61 min 26 s, 158155870167 = 43 min 33 s, 158491127638 = 42 min 41 s (anulowany, z wynikiem testów). Żaden job w tabeli K1 nie trwał 75 min. Poprawka: RAPORT.md:52 (pkt 5 w wnioskach K1) podaje teraz „42 min 41 s – 61 min 26 s” z wartościami z tabeli.
2. PRZYJMUJĘ — zarzut trafny. Brak źródła dla „krok testów 34–60 min”. Poprawka: RAPORT.md:177 (K5, pkt 5) podaje czas całego joba z K1 („42 min 41 s – 61 min 26 s”) i zaznacza, że czasu samego kroku testów w tym odczycie nie zmierzono. Sprawdzone: w RAPORT.md nie ma już ciągu „34–60” ani „43–75” (grep, brak trafień).
3. PRZYJMUJĘ — zarzut trafny, poprawka dopisana. RAPORT.md:51 (K1, pkt 4) zawiera teraz: engine zależy od `rust-port/view-model` (`rust-port/engine/Cargo.toml:11`, `civ-view-model = { path = "../view-model" }`), ścieżka jest poza filtrem workflow (`rust-engine.yml`, linie 5–13), `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port/view-model` daje 0 plików, `git cat-file -e 4a0c6d4dc:rust-port/view-model/Cargo.toml` potwierdza istnienie crate. Dopisano też zdanie o `locales/{en,pl}/session.ftl`: `git diff --name-only f4e4568f0 4a0c6d4dc -- locales rust-port/i18n` zwraca te dwa pliki, `grep -n i18n rust-port/engine/Cargo.toml` nie daje wyników (engine nie zależy od civ-i18n), a `git grep session.ftl 4a0c6d4dc -- rust-port` nie daje wyników. Wniosek „kod engine S-tip = f4e4568f0” pozostaje prawdziwy.

Nota (poza listą zarzutów, korekta wykryta przy weryfikacji pkt 5): RAPORT.md podawał limit „`rust-engine.yml:29`”. Linia 29 w `4a0c6d4dc:.github/workflows/rust-engine.yml` to `timeout-minutes: 90` jobu `linux`. Job Windows (`windows:`, linia 128) ma `timeout-minutes: 90` w linii 131. Poprawiono na `rust-engine.yml:131` z dopiskiem, że linia 29 dotyczy joba Linux (RAPORT.md:52 i :177). Wartość limitu nie zmienia się.

TESTY:
- Zarzut 1 i 2: wartości czasów z `gh api` (GET, 2026-12-23), jak wyżej. Kontrola tekstu: `grep -nE '75 min|34–60|linia 29\)|43–75' RAPORT.md` → brak trafień (exit 1).
- Zarzut 3: `git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port/view-model | wc -l` → 0; `git diff --name-only f4e4568f0 4a0c6d4dc -- locales rust-port/i18n` → `locales/en/session.ftl`, `locales/pl/session.ftl`; `git grep session.ftl 4a0c6d4dc -- rust-port` → brak wyników; `rust-port/engine/Cargo.toml` → brak zależności i18n.
- Limit joba: `git show 4a0c6d4dc:.github/workflows/rust-engine.yml | sed -n 128,131p` → `windows:`, `runs-on: windows-latest`, `timeout-minutes: 90`.
- `git diff --check` w worktree: czysto (exit 0). `git diff --stat` przed commitem: 1 plik tracked (RAPORT.md), 3 wstawienia, 3 usunięcia; plik 16-obrona-r2.md nowy.
- Bramki cargo/npm: nie dotyczą (zmiany tylko w dokumentacji). Nie uruchamiano CI, nie robiono rerunów, nie pushowano.

BLOKADY: brak w zakresie poprawek. Stan CI w RAPORT.md to odczyt z 2026-12-23 ok. 11:11Z (przebieg 51313722316 w toku w chwili odczytu); nie aktualizowano go, bo poprawki dotyczą wyłącznie opisu liczb.

RUNDY: 2/5.
NASTĘPNY KROK: Final Control r2 — weryfikacja pkt 1–3 i noty o linii 131 w RAPORT.md na commicie tematu.
DEPLOY/PUSH: NIE WYKONANO
