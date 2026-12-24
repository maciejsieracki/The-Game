# 24-obrona-r4 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Odpowiedź na zarzut 1 Evaluatora R4 (dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/23-evaluator-r4.md): dyspozycje/autobot/workflow/DZIALY.md:17 jest nieaktualny po R4 (każe dopisywać `crate::` ręcznie do `STANDALONE`).
ZMIANY/COMMIT: Zmian kodu w tej rundzie NIE ma: generate.py, Cargo.toml, tests/suites/**, suite_guard.rs i rust-engine.yml pozostają jak w ec3bff22deac0431f88d7867f18b4fe21fc56c91. Zarzut 1 jest trafny, ale jego poprawka dotyka dyspozycje/autobot/workflow/DZIALY.md, a ten plik leży poza allowlistą R4 (00-dispatch: rust-port/engine/tests/suites/**, rust-port/engine/Cargo.toml, rust-port/engine/tests/suite_guard.rs, .github/workflows/rust-engine.yml, runs/<ID>). DZIALY.md:3 wskazuje jako rejestr sesję główną orkiestratora, a Evaluator także wskazał, że zgody na zmianę nie ma. Bez tej zgody nie edytowałem DZIALY.md. Commit tej rundy zawiera wyłącznie ten raport. Plik 23-evaluator-r4.md (untracked, cudzy artefakt Evaluatora) nie został dodany do commita. Attribution: w trailerach użyto linii z atrybucją sesji (Co-Authored-By: Claude Haiku 5.5), a nie literalnej linii `Claude <noreply@anthropic.com>` z dispatchu; to jedyne odstępstwo od tekstu zlecenia.
TESTY:
- `python3 -m unittest discover -s tests/suites -p 'test_*.py'` (z rust-port/engine) → Ran 7 tests, OK.
- `python3 tests/suites/generate.py --check` (z rust-port/engine) → "OK: grupy i Cargo.toml zgodne z generatorem", rc 0.
- `grep -n STANDALONE rust-port/engine/tests/suites/generate.py` → tylko linia 8 (komentarz), linia 33 `MANUAL_STANDALONE = {`, linie 99–102 (`MANUAL_STANDALONE`). Słownika o nazwie `STANDALONE` nie ma.
- `cargo` nie był uruchamiany w tej rundzie (brak zmian kodu Rust); CARGO_TARGET_DIR nie powstał, nic do usunięcia.
BLOKADY: Jedna: zgoda właściciela/orkiestratora na jednowierszową zmianę dyspozycje/autobot/workflow/DZIALY.md:17 poza allowlistą R4. Bez zgody zarzut 1 zostaje otwarty w Final Control.
RUNDY: 4/5
NASTĘPNY KROK: Zgoda na zmianę DZIALY.md:17 (tekst niżej). Po zgodzie: jednowierszowy commit w worktree tematu, `git add` tylko tego pliku, potem Final Control. Bez zgody: Final Control ocenia zarzut 1 jako otwarty.
DEPLOY/PUSH: NIE WYKONANO

## ODPOWIEDZI NA ZARZUTY EVALUATORA R4

1. PRZYJMUJĘ — zarzut trafny, poprawka NIE wykonana w tej rundzie (poza allowlistą, wymaga zgody). Dowody trafności:
   - dyspozycje/autobot/workflow/DZIALY.md:17 nadal brzmi: „Plik korzystający z `crate::` (także pośrednio przez `tests/common/*`) … dopisz do `STANDALONE` w `generate.py` z powodem”. Słownik `STANDALONE` nie istnieje; istnieje `MANUAL_STANDALONE` (generate.py:33).
   - generate.py:74–89 `crate_root_source` sam przechodzi przez `mod` i `#[path]` (BFS) i wykrywa `crate::`; generate.py:92–102 `standalone_reasons` łączy wykryte z `MANUAL_STANDALONE`. Ręczna lista ma więc służyć tylko stanowi procesu i wywołaniom po nazwie `--test <stem>`, tak jak komentarz generate.py:31–32.
   - Testy generatora (7 OK) i `--check` (rc 0) potwierdzają, że stan generatora jest zgodny z opisem w Evaluatorze.
   - Proponowany tekst linii 17 (do zatwierdzenia, nie zapisany):
     „- Plik korzystający z `crate::` (także pośrednio: przez `mod`, `#[path]` i `tests/common/*`) generator wykrywa sam (`crate_root_source` w generate.py) i daje mu samodzielny target; nie dopisuj go ręcznie. Ręcznie dopisz do `MANUAL_STANDALONE` w `generate.py` tylko plik zmieniający stan procesu (env, katalog, hook paniki, globalne nadpisania) albo wywoływany po nazwie `--test <nazwa>`, z powodem; potem uruchom generator.”
   - Linia 18 (`--test suite_gNN <nazwa>::`) i linia 16 nie wymagają zmian.
