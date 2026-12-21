STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CI-UNICODE-A-20261221
GOAL: test strip_diacritics_matches_web_function_cut_verbatim deterministyczny na kazdym stable
ZMIANY/COMMIT: 04bfdae5e; diff vs 5197a957f = tylko rust-port/engine/tests/p6_1d_civ_bonuses.rs (+24/-3) = allowlista. Hash oczekiwany bez zmian.
TESTY (wlasny swiezy worktree): p6_1d_civ_bonuses 14/14 na stable 1.97 i 1.100.1; pelny engine --locked --no-fail-fast na stable: 573 suity, 4576 passed, 0 FAILED; fmt OK; clippy --all-targets -D warnings czyste; git diff --check OK. Lista znakow (diff zrzutow d197/d1100) potwierdzona: A7DD, A7E2, AB6C, AB6D.
UWAGI: (1) test wylacza 4 znaki z domeny parytetu i liczy dla nich wynik ICU; produkcyjne strip_diacritics nie zmienione (dla danych gry bez wplywu, asercja to pilnuje). (2) Przy kolejnym bumpie Unicode lista UNCHANGED_IN_ICU moze wymagac rozszerzenia. (3) Pelny engine nie uruchomiony na 1.100.1 (tylko docelowy test) - potwierdzi CI w czesci B.
RUNDY: 1/5
NASTEPNY KROK: Final Control; czesc B (CI po pushu)
DEPLOY/PUSH: NIE WYKONANO
