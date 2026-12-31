STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry. Runda 2: tytuł okna 3D bez wybranego języka idzie za językiem systemu (wariant A, decyzja orkiestratora z DOPISKU 2026-12-31, RUNDA 2).
ZMIANY/COMMIT: ocena commitu a777633be07f70f8652144817136948e72f3c130 (gałąź claude-wip/d5-okna-3d; kod w c2491a2e2a, raport w a777633be0). Baza 62a2ddbdfd1ae9d53909383af6607dfab17ebea6. Diff względem bazy: 22 pliki, 540+/10-. Pliki rundy 2 (względem r1): src-tauri/src/settings.rs, src-tauri/src/gpu3d/mod.rs, src-tauri/src/lib.rs (1 linia: rejestracja settings::set_system_language), tests/bridge_contract.cjs i rust-port/engine/tests/bridge_contract.rs (+1 wpis), src-tauri/frontend-v2/src/controller/commands.ts, src-tauri/frontend-v2/src/controller/languageSetting.ts (+ test), src-tauri/frontend-v2/src/main.ts (wywołanie reportSystemLanguage przed load()), src-tauri/frontend-v2/src/map3d/lang.test.mjs (nowy). Cargo.toml i Cargo.lock NIE zmienione (potwierdzone diffem). gra/ NIE zmieniona. git diff --check base..HEAD: czysto. Allowlista: rundowy dopisek rozszerza ją o lib.rs i kontrakt komend; wszystkie pliki mieszczą się w allowliście r1 albo w tym rozszerzeniu (main.ts: patrz nota 1).
TESTY (wykonane przez Evaluatora we własnym świeżym worktree --detach a777633be0, usuniętym po ocenie; CARGO_TARGET_DIR prywatny, usunięty):
- cargo +1.100.1 test --locked --lib settings:: (domyślne cechy): 15 passed, 0 failed.
- cargo +1.100.1 test --locked --features gpu3d --lib settings:: : 15 passed, 0 failed.
- cargo +1.100.1 fmt --check : rc=0.
- cargo +1.100.1 clippy --locked --lib -- -D warnings : rc=0; z --features gpu3d -- -D warnings : rc=0.
- Mutacja (Evaluator): window_language_for z pominięciem języka systemu (language.unwrap_or(FALLBACK)) -> 1 FAILED (without_a_choice_the_window_title_follows_the_system_language); plik przywrócony (git checkout), 15/15 zielone.
- frontend-v2: npm run typecheck rc=0; npm run check rc=0; npm run test:i18n rc=0; node --test src/map3d/lang.test.mjs src/controller/languageSetting.test.mjs src/battlePanels/*.test.mjs src/i18n/*.test.mjs: 61 pass, 0 fail.
- Mutacja (Evaluator) lang strony map3d: domyślna wartość zapasowa 'en' -> 'pl' w public/map3d/index.html -> lang.test.mjs 1 fail z 4; plik przywrócony.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs (z korzenia repo): 715 pass, 0 fail.
- node tools/i18n/check-new-code-en.mjs --base 62a2ddbdfd1ae9d53909383af6607dfab17ebea6 : 0 hit, 2 ostrzeżenia (literał testowy "panele bitwy" w settings.rs:385 i :427, nieblokujące).
- NIE SPRAWDZONO przez Evaluatora: node --test tests/bridge_contract.cjs (kompilacja tymczasowej kopii, ~17 min; sprawdzono statycznie, że wpis settings::set_system_language jest w generate_handler! (lib.rs) i w obu listach kontraktu, czyli zgodnie); cargo test gpu3d:: (testy z adapterem, poza zakresem tej rundy); uruchomienie natywnej aplikacji Tauri i zmiana języka w działającym oknie (zakaz dispatchu).

WERYFIKACJA KRYTERIÓW (dispatch + dopisek rundy 2):
- Wariant A zrealizowany: window_title_for(None, Some(system), key) idzie za językiem systemu (settings.rs); bez systemu i bez wyboru EN. Wybór gracza wygrywa w obu kierunkach (testy).
- Nowa komenda set_system_language nie zapisuje wyboru: brak write_key w ścieżce (settings.rs), test languageSetting „never stored as the choice” (transport.settings.language === null).
- Kolejność startu: okno 3D tytułowane w setup() (EN, bo system_language() jeszcze None), frontend zgłasza język przed load(); set_system_language -> gpu3d::system_language_changed aktualizuje tytuł (set_title) i lang (eval) tylko gdy brak wyboru. Ścieżka zgodna z kodem; dowód w działającym oknie niedostępny (zakaz), dowód to kod i testy.
- K3 (zmiana języka w trakcie gry): guarded_commands po set_language_setting wywołuje panel_window::set_language i set_map_window_language (set_title + eval lang); panel_window::set_language aktualizuje tytuł okna paneli. Zgodne z kodem.
- K4: test tytułu bez wyboru PL/EN z mutacją czerwieni (potwierdzona); test lang strony map3d dla braku wyboru, PL, EN, z wyborem gracza (lang.test.mjs, nowy w r2) z mutacją (potwierdzona).
- K5: bramki wymienione wyżej zielone; kontrakt komend zgodny statycznie.

BLOKADY: brak blokad bramek. Ograniczenia (zgodne z dispatchem): brak dowodu w działającym oknie Tauri.
PRZEGLĄD DIFFU - ustalenia (żadne nie jest wadą w zakresie tematu; wszystkie nieblokujące):
1. [nota, allowlista] src-tauri/frontend-v2/src/main.ts (1 wywołanie reportSystemLanguage + import) nie jest wymieniony wprost w allowliście ani w dopisku rundy 2. Jest to wiring frontendowy komendy „przekazującej język z frontendu przy starcie”, więc mieści się w duchu dopisku. Orkiestrator powinien to świadomie potwierdzić przy integracji; bez zmiany kodu.
2. [nota, zachowanie] public/map3d/index.html: po zmianie wyboru w trakcie gry (guarded_commands -> set_document_lang_script) atrybut data-civ-lang nie jest ustawiany (tylko lang). Skutek ograniczony: skrypt inline sprawdza data-civ-lang tylko przy ładowaniu strony, a okno nie jest przeładowywane; po restarcie init script ustawia oba atrybuty. Bez wpływu na wynik; do rozważenia w przyszłości.
3. [nota, KOD-EN] settings.rs:385 i :427 — literał testowy „Civ The Game - panele bitwy” (oczekiwana wartość PL); ostrzeżenie nieblokujące, zgodnie z regułą z r1.
4. [nota, poza zakresem] src-tauri/frontend-v2/index.html:31 tytuł okna głównego „The Game — 4X” i src-tauri/frontend/index.html (stary frontend) nie są oknami 3D; nie zmieniano, zgodnie z zakresem D5-89.
5. [nota, PL] tytuły PL „Civ The Game - mapa 3D” i „Civ The Game - panele bitwy” są tłumaczeniem portu, nie cytatem z gra/ (web pin 07d2fbd72 nie ma tych tytułów); r1 to opisuje poprawnie, bez zmiany.
NASTĘPNY KROK: Final Control (runda 2) po decyzji orkiestratora o noty 1; integracja dopiero po Final Control.
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO
