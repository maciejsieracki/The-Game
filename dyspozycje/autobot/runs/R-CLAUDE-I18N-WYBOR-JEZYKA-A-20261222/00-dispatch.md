# DISPATCH R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: wybór języka w frontend-v2: przełącznik na ekranie startowym i w ustawieniach; domyślnie język systemu, fallback EN; zapis w pliku ustawień Tauri (I18N-SETTINGS F3), nie w sejwie; po zmianie odświeżenie widoków (helper t(), I18N-INFRA-B). Ten wybór nie istnieje w webie — to decyzja właściciela (ECHO, i18n PL/EN), więc bez parytetu webowego; brak wymyślania innych zasad gry.
ALLOWLISTA: src-tauri/frontend-v2/src/** (ekran startowy/ustawienia/i18n), locales/**, src-tauri/src/** tylko komendy ustawień języka jeśli brakuje, testy frontu, runs/<ID>/.
ZROBIONE: I18N-INFRA-A/B, I18N-SETTINGS, CI-I18N-TEST.
Nowy kod po angielsku. CARGO_TARGET_DIR prywatny, usuwany po bramce.
BRAMKI: npm run typecheck, test:i18n, node --test, npm run check, diff --check; cargo test src-tauri jeśli zmieniany.
