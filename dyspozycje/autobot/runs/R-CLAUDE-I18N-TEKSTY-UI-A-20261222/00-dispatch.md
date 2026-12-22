# DISPATCH R-CLAUDE-I18N-TEKSTY-UI-A-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: część A wyciągania tekstów UI frontend-v2 do Fluent: teksty polskie DOSŁOWNIE jak w webie (pin 07d2fbd72) do locales/pl/*.ftl, szkic en.ftl; zakres A = ekran startowy/kreator nowej gry, widok sesji (przyciski, panel heksa, panel miasta, ustawienia). Reszta = B (opisz listę plików w raporcie). Plus uwagi FC WYBOR-JEZYKA: test wpięcia języka w main.ts, languageSetting.test.mjs w CI (frontend-v2.yml), sekcja Ustawienia nie zwija się po przebudowie widoku.
ALLOWLISTA: src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/** (testy), locales/**, .github/workflows/frontend-v2.yml, runs/<ID>/. NIE Rust.
ZROBIONE: I18N-INFRA-A/B, I18N-SETTINGS, I18N-WYBOR-JEZYKA-A (b8c9c220c), CI-I18N-TEST.
Nowy kod po angielsku.
BRAMKI: npm run typecheck, test:i18n (brak brakujących kluczy PL/EN), node --test, npm run check, vite build, diff --check.
