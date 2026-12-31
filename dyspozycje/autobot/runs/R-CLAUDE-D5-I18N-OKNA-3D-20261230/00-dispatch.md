# 00-dispatch — R-CLAUDE-D5-I18N-OKNA-3D-20261230

TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5; pliki D2 za zgodą orkiestratora)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 62a2ddbdfd1ae9d53909383af6607dfab17ebea6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-okna-3d, gałąź claude-wip/d5-okna-3d

## WYZWALACZ
Rejestr D5 poz. 89: tytuły „Civ The Game - 3D map” i „battle panels” na stałe po angielsku (src-tauri/src/gpu3d/mod.rs, panel_window.rs), strona ma lang="pl" (frontend-v2/public/map3d/index.html:2).

## GOAL
Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry.

## KRYTERIA
- K1: spis wszystkich tytułów okien i stron 3D oraz atrybutów lang (także inne html w public/ i panele bitwy), z pomiarem przed.
- K2: tytuły z kluczy i18n istniejącym mechanizmem języka po stronie Rust/front (sprawdź, jak Rust zna język: get_language_setting); PL dosłownie z weba (gra/, pin 07d2fbd72), czego web nie ma, krótko i w raporcie.
- K3: zmiana języka w trakcie działania aktualizuje otwarte okna i lang, albo jest opisane z dowodem, dlaczego nie może.
- K4: test PL i EN dla tytułów i lang; mutacja czerwieni test.
- K5: cargo +1.100.1 test --locked dotkniętych modułów (z cechą gpu3d, jeśli kod jest za nią; bez adaptera zgłoś NIE SPRAWDZONO), fmt, clippy -D warnings dla obu zestawów cech, frontend-v2 check i node --test, node --test tools/*.test.mjs tools/i18n/*.test.mjs, KOD-EN --base 62a2ddbdfd1ae9d53909383af6607dfab17ebea6, git diff --check zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (tylko tytuły i ich aktualizacja), src-tauri/src/settings.rs (powiadomienie o zmianie języka), frontend-v2 public/ i strony 3D, locales/pl i en, testy, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
K4–K5; CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany; df przed budową (próg 8 GB). Aplikacji natywnej Tauri NIE uruchamiać.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Klucz w locales nie znaczy, że okno go używa; test ma sprawdzać wartość przekazywaną do okna/strony.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.

## DOPISEK 2026-12-31, RUNDA 2 (decyzja orkiestratora: wariant A)
Zasada z I18N-WYBOR-JEZYKA: domyślnie język systemu, fallback EN; tytuł okna 3D bez zapisanego wyboru ma się do niej stosować. Allowlista rozszerzona o src-tauri/src/lib.rs i kontrakt komend: tylko nowa komenda przekazująca język z frontendu przy starcie, bez zmian Cargo.toml/Cargo.lock. Zmiana w lib.rs ma być mała (orkiestrator równolegle zmienia src-tauri). Nowa komenda nie zapisuje wyboru gracza. Kontrakt komend (bridge_contract i listy komend) zielony; test tytułu dla braku wyboru z językiem systemu PL i EN, mutacja czerwieni.
