STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry.
ZMIANY/COMMIT: Stan badany: 95fbdc4e6980cfca9da5e764d86faf6d5d34ca98 (gałąź claude-wip/d5-okna-3d). Merge-base z bazą 62a2ddbdfd1ae9d53909383af6607dfab17ebea6 zgodny. Diff vs baza: 23 plików, +570/-10. Poza katalogiem runu (dyspozycje/...) zmienione: locales/{pl,en}/common.ftl; src-tauri/src/gpu3d/mod.rs, panel_window.rs; src-tauri/src/settings.rs; src-tauri/src/lib.rs (dopisek r2); src-tauri/frontend-v2/public/map3d/index.html; src-tauri/frontend-v2/battle-panels.html; src-tauri/frontend-v2/src/{main.ts, battlePanels/page.ts, controller/commands.ts, controller/languageSetting.ts}; testy (languageSetting.test.mjs, battlePanels/page.test.mjs, map3d/lang.test.mjs, rust-port/engine/tests/bridge_contract.rs, tests/bridge_contract.cjs). Cargo.toml i Cargo.lock NIE zmienione. Zakres zgodny z allowlistą poza dwiema pozycjami opisanymi w zarzucie 1 (frontend-v2/src poza literalną allowlistą; battle-panels.html w katalogu src-tauri/frontend-v2/, nie public/). Żadnych zmian kodu przez Final Control; worktree FC usunięty.
TESTY:
  Worktree FC: git worktree add --detach ... 95fbdc4e69 (usunięty na końcu).
  git diff --check 62a2dd..95fbdc4: OK (exit 0).
  cargo fmt --check (src-tauri): exit 0.
  cargo +1.95.0 test --locked --lib settings:: (default): 15 passed, 0 failed.
  cargo +1.95.0 test --locked --features gpu3d --lib -- settings:: gpu3d::: 327 passed, 0 failed, 14 ignored (wszystkie 14 to #[ignore] z adnotacją measurement / slow / run on demand, bez związku z tytułami).
  Mutacja (wymuszenie EN w window_language_for, src-tauri/src/settings.rs; przywrócono, git status czysty): 3 testy CZERWONE (window_titles_follow_the_stored_language, without_a_choice_the_window_title_follows_the_system_language, page_language_script_names_the_stored_language), 12 zielonych.
  cargo +1.95.0 clippy --locked --lib -- -D warnings (default): exit 0.
  cargo +1.95.0 clippy --locked --features gpu3d --lib -- -D warnings: exit 0.
  Uwaga toolchain: +1.100.1 nie jest zainstalowany na tym hoście; użyto +1.95.0 (zainstalowany). Wynik dotyczy 1.95.0, nie MSRV 1.100.1.
  frontend-v2: npm ci OK; npm run typecheck: exit 0; npm run check: exit 0.
  frontend-v2 node --test (cały zestaw find src -name *.test.mjs): 574 testów, 573 pass, 0 fail, 1 skipped.
  node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 pass, 0 fail.
  node tools/i18n/check-new-code-en.mjs --base 62a2ddbd...: exit 0; 0 hit, 2 warnings (settings.rs:385 i :427, literał PL "Civ The Game - panele bitwy"), mode=error, nieblokujące.
  node tests/bridge_contract.cjs --handlers-only: PASS (listy handlerów zgodne, w tym settings::set_system_language w lib.rs / bridge_contract.rs / bridge_contract.cjs); behawioralna sonda tauri NIE URUCHOMIONA (pełna kompilacja ok. 17 min; patrz BLOKADY).
  Statycznie: rejestracja settings::set_system_language w generate_handler! (lib.rs) obecna; komenda #[tauri::command] pub.
  Odczyt web (K2): git grep pin 07d2fbd72 na "mapa 3D", "panele bitwy", "3D map", "battle panels" — brak tytułów okien w gra/ (trafienia to komentarze i dokumenty, nie tytuły). PL tytuły są tłumaczeniem portu, nie cytatem z gra/.

TABELA KRYTERIÓW (K1) — stan 95fbdc4e6980cfca9da5e764d86faf6d5d34ca98:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 spis tytułów okien, stron 3D i lang (także inne html w public/ i panele bitwy) z pomiarem | grep -rn "\.title(\|<title>\|<html[^>]*lang=\|documentElement.lang" src-tauri/src src-tauri/frontend-v2 ... : okna 3D: gpu3d/mod.rs:306 (map3d, settings::window_title), gpu3d/panel_window.rs:508 (battle panels, settings::window_title); strony: public/map3d/index.html:2 lang="en" tytuł inline (fallback), battle-panels.html:2 lang="en"; index.html (okno główne, "The Game — 4X", lang pl) i src-tauri/frontend/index.html (lang pl) to nie okna 3D. Przed zmianą (baza 62a2dd): map3d lang="pl", battle-panels lang="pl", tytuły na stałe "Civ The Game - 3D map" / "Civ The Game - battle panels" (dispatch). | spełnione |
| K2 tytuły z kluczy i18n istniejącego mechanizmu; Rust zna język przez get_language_setting; PL z weba lub opis braku | locales/{pl,en}/common.ftl: window-title-map3d, window-title-battle-panels; settings::window_language_for -> civ_i18n::negotiate(stored || system || FALLBACK); git grep pin 07d2fbd72: brak tytułów okien w gra/ -> PL zapisany jako tłumaczenie portu (opisane w raporcie) | spełnione (PL nie-cytat, opisany) |
| K3 zmiana języka w działającym oknie aktualizuje okna i lang, albo opis z dowodem braku możliwości | kod: guarded_commands -> set_map_window_language (set_title + window.eval lang) oraz panel_window::set_language (set_title); test w kodzie tylko statyczny. Obserwacja działającego okna: niewykonalna (zakaz dispatchu uruchamiania natywnej aplikacji Tauri). | NIE ZMIERZONE (osobno, patrz niżej) |
| K4 test PL i EN dla tytułów i lang; mutacja czerwieni test | cargo settings:: 15 pass (default); gpu3d:: + settings:: 327 pass; lang.test.mjs, page.test.mjs (22 pass w trzech plikach); mutacja: 3 testy CZERWONE | spełnione |
| K5 cargo test --locked dotkniętych modułów (z gpu3d; bez adaptera NIE SPRAWDZONO) | cargo +1.95.0 test --locked --features gpu3d --lib -- settings:: gpu3d::: 327 passed, 0 failed, 14 ignored (measurement). Toolchain 1.100.1 niedostępny; 1.95.0 użyty | spełnione (z odstępstwem toolchain) |
| K5 fmt | cargo fmt --check: exit 0 | spełnione |
| K5 clippy -D warnings dla obu zestawów cech | default: exit 0; gpu3d: exit 0 (--lib) | spełnione (tylko --lib, bez --all-targets) |
| K5 frontend-v2 check i node --test | npm run check exit 0; npm run typecheck exit 0; node --test cały zestaw: 574, 573 pass, 0 fail, 1 skipped | spełnione |
| K5 node --test tools/*.test.mjs tools/i18n/*.test.mjs | 715 pass, 0 fail | spełnione |
| K5 KOD-EN --base 62a2dd... | check-new-code-en.mjs: exit 0, 0 hit, 2 warnings nieblokujące | spełnione |
| K5 git diff --check zielone | exit 0 | spełnione |
| K5 node --test tests/bridge_contract.cjs (kontrakt komend zielony) | --handlers-only: PASS; behawioralna sonda tauri: NOT RUN | CZĘŚCIOWO — sonda niezmierzona |

Kryteria niemierzalne, osobno z powodem:
- K3 (obserwacja zmiany języka w działającym oknie 3D i panelach bitwy): wymaga uruchomienia natywnej aplikacji Tauri, które jest zakazane w dispatchu. Ocena oparta na kodzie i testach statycznych, bez obserwacji okna.
- K5 behawioralna sonda bridge_contract.cjs (bez --handlers-only): pełna kompilacja ok. 17 min; nie uruchomiona przez FC. Zgodność list handlerów zmierzona (--handlers-only PASS).

ZARZUTY (rozstrzygnięcie per numer; brak odpowiedzi autora = PRZYJMUJĘ, ocena merytoryczna poniżej):
1. [allowlista, main.ts] DO DECYZJI CZŁOWIEKA. Zweryfikowano: main.ts (import reportSystemLanguage linia 43; wywołanie reportSystemLanguage(tauriTransport, getLanguage()) przed languageSetting.load() linia ok. 145), controller/languageSetting.ts, controller/commands.ts i battlePanels/page.ts są poza literalną allowlistą rundy 1 ("frontend-v2 public/ i strony 3D"). Dopisek r2 rozszerza allowlistę o lib.rs i kontrakt komend, nie wymienia wprost frontendowego wywołującego. Treść zmian mieści się w zapisie "komenda przekazująca język z frontendu przy starcie", nie zmienia zachowania poza nią, nie zapisuje wyboru gracza (test: transport.settings.language === null). Orkiestrator przy integracji potwierdza te cztery pliki jako część kontraktu komendy. Bez zmiany kodu.
2. [data-civ-lang po zmianie w trakcie gry] ODDAL. Zweryfikowano: data-civ-lang czytany wyłącznie w inline skrypcie public/map3d/index.html (warunek przy ładowaniu strony, linia 18) i ustawiany wyłącznie w init script settings::document_lang_init_script. set_document_lang_script ustawia tylko document.documentElement.lang. Brak odczytu data-civ-lang po załadowaniu, więc brak wpływu na wynik. Po restarcie init script ustawia oba atrybuty przy tworzeniu okna.
3. [literał PL w testach settings.rs:385, :427, ostrzeżenie KOD-EN] ODDAL. Zweryfikowano: check-new-code-en: exit 0, 0 hit, 2 warnings, mode=error, ostrzeżenie nieblokujące. Literały są oczekiwanymi wartościami testu PL (zgodnie z regułą r1). Nit na przyszłość: można zgrupować oczekiwane wartości PL w jednym miejscu testu.
4. [index.html:31, frontend/index.html poza zakresem] ODDAL. Zweryfikowano: src-tauri/frontend-v2/index.html:31 to tytuł okna głównego ("The Game — 4X"), src-tauri/frontend/index.html to okno główne (title "Civ The Game"). Żadne z nich nie jest oknem 3D; zakres D5-89 ich nie obejmuje.
5. [PL tytuły to tłumaczenie portu] ODDAL (akceptacja noty). Zweryfikowano: git grep na pinie 07d2fbd72 nie zawiera tych tytułów okien (brak cytatu z gra/). Opisane w raporcie jako tłumaczenie.
6. [niewykonane bramki] DO DECYZJI CZŁOWIEKA. Zweryfikowano: behawioralna sonda bridge_contract.cjs (17 min kompilacji) nie została uruchomiona; cargo gpu3d:: uruchomione (327 pass, 14 ignored measurement); adapter-dependent testy: w zestawie gpu3d:: z ignore tylko measurement; uruchomienie natywnej aplikacji zakazane. Decyzja orkiestratora: czy uruchomić pełną sondę bridge przy integracji.

Dodatkowe ustalenia FC (nie zarzuty autora):
- Toolchain: wymagany cargo +1.100.1 niedostępny na hoście; zmierzone na 1.95.0. Do potwierdzenia przy integracji.
- Operator worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-okna-3d/.target usunięty przez FC po wszystkich bramkach (zamiast po każdej). Nie wpłynęło na wynik.
- Nie wykryto błędu merytorycznego w zmianach: window_language_for, set_document_lang_script, document_lang_init_script i set_system_language przechodzą testy i mutację; wybór gracza nie jest zapisywany przez nową komendę (test languageSetting).

RUNDY: 2/10 (FC runda 2)
BLOKADY: K3 (obserwacja okna) niezmierzone z powodu zakazu natywnej aplikacji; behawioralna sonda bridge_contract.cjs niewykonana (kompilacja ok. 17 min); toolchain 1.100.1 niedostępny (zmierzono 1.95.0). Zakres poza literalną allowlistą: main.ts, controller/languageSetting.ts, controller/commands.ts, battlePanels/page.ts — do potwierdzenia przez orkiestratora.
NASTĘPNY KROK: Orkiestrator: (a) potwierdza allowlistę dla czterech plików frontendu i battle-panels.html; (b) decyduje, czy przed READY_FOR_DEPLOY uruchomić pełną sondę bridge_contract.cjs i na którym toolchainie (1.100.1 wymagany przez dispatch); (c) integracja bez deployu i push.
DEPLOY/PUSH: NIE WYKONANO
