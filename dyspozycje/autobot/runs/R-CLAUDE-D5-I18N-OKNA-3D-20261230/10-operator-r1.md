STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry.
ZMIANY/COMMIT: commit kodu 86fe96b2d47ced7252f3ef5070f112f97fcd2437 na gałęzi claude-wip/d5-okna-3d (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-okna-3d, baza 62a2ddbdfd1ae9d53909383af6607dfab17ebea6). Commit tego raportu jest kolejnym commitem tej gałęzi. Allowlista: locales/pl/common.ftl, locales/en/common.ftl (po 2 klucze), src-tauri/src/settings.rs (helpery tytułu i lang, testy), src-tauri/src/gpu3d/mod.rs (okno mapy 3D: tytuł, skrypt lang, aktualizacja po zmianie języka), src-tauri/src/gpu3d/panel_window.rs (okno paneli bitwy: tytuł, aktualizacja po zmianie języka), src-tauri/frontend-v2/src/battlePanels/page.ts (lang strony po stanie z Rust), src-tauri/frontend-v2/src/battlePanels/page.test.mjs (asercje lang), src-tauri/frontend-v2/battle-panels.html i src-tauri/frontend-v2/public/map3d/index.html (statyczne lang="pl" zmienione na "en" jako wartość zapasowa, nadpisywana skryptem). gra/ nietknięte; web tylko przez git show.

K1 spis (PRZED -> PO):
- src-tauri/src/gpu3d/mod.rs: .title("Civ The Game - 3D map") -> tytuł z window-title-map3d wg zapisanego języka.
- src-tauri/src/gpu3d/panel_window.rs: .title("Civ The Game - battle panels") -> tytuł z window-title-battle-panels.
- src-tauri/frontend-v2/public/map3d/index.html: <html lang="pl"> -> lang="en" (zapas), lang ustawiany skryptem inicjującym i przy zmianie języka; <title> nadal statyczny po angielsku, ale tytuł okna ustawia Rust.
- src-tauri/frontend-v2/battle-panels.html: <html lang="pl"> -> lang="en" (zapas), lang z init scriptu i ze stanu strony; <title> statyczny po angielsku (zastąpiony tytułem okna).
- src-tauri/tauri.conf.json: okno "main" ma tytuł "Civ The Game" (bez języka, bez zmian).
- src-tauri/frontend-v2/index.html: <html lang="pl"> statyczny, ale main.ts:212 ustawia lang w czasie działania; okno główne nie jest w zakresie D5-89, zostawione bez zmian.
- Inne html w public/: brak (tylko map3d/index.html).

K2 (klucze i mechanizm): Rust zna wybór języka przez settings::read_language (settings.json, klucz "language"; brak wyboru = None). Teksty tytułów idą przez civ_i18n::Localizer z locales/*/common.ftl (katalogi embedded przez include_str!, common.ftl już w catalog_files). Brak wyboru -> EN (FALLBACK_LANG). Uwaga: Rust nie zna języka systemu (brak zależności typu sys-locale w Cargo.lock; dodanie zależności poza allowlistą), a frontend bierze go z navigator.languages. Skutek: użytkownik z polskim systemem i bez zapisanego wyboru dostaje tytuł EN na oknie mapy 3D i lang="en" na map3d/index.html, podczas gdy główne okno pokazuje PL. Strona paneli bitwy tego nie ma, bo ustawia lang z tego samego stanu co jej warstwa i18n (navigator przy braku wyboru).
PL: web pin 07d2fbd72 (gra/) nie ma tytułów okien 3D ani paneli bitwy (sprawdzone git grep na <title> w gra/*.html; web ma tylko "Pole Bitwy" jako nazwę pola bitwy). Teksty PL "Civ The Game - mapa 3D" i "Civ The Game - panele bitwy" są więc tłumaczeniem portu, nie dosłownym cytatem z weba.

K3 (zmiana języka w trakcie gry): zrobione w kodzie.
- gpu3d/mod.rs guarded_commands: po set_language_setting wywoływane są panel_window::set_language i set_map_window_language (window.set_title + window.eval("document.documentElement.lang = ...")).
- gpu3d/panel_window.rs set_language: window.set_title dla "battle-panels"; strona paneli dostaje nowy stan z lang przez istniejący kanał, a page.ts ustawia document.documentElement.lang.
- Brak dowodu w działającym oknie: natywnej aplikacji Tauri nie uruchamiano (zakaz z dispatchu). Ścieżka set_title/eval zweryfikowana przez czytanie API Tauri 2.11.5 (WebviewWindow::set_title, eval) i kompilację; nie przez obserwację okna.

K4 (testy PL i EN, mutacje):
- Rust settings::tests (3 nowe): window_titles_follow_the_stored_language (PL i EN dla obu okien), without_a_choice_or_with_an_unknown_one_the_window_is_english (None i "de" -> EN), page_language_script_names_the_stored_language (skrypt lang PL/EN i skrypt init z DOMContentLoaded).
- Mutacja: window_language wymuszony na FALLBACK_LANG -> 2 testy FAILED (window_titles_follow_the_stored_language, page_language_script_names_the_stored_language); plik przywrócony, cmp zgodny.
- page.test.mjs, test "the language of the player, at once": dodane asercje document.documentElement.lang dla EN, PL i braku wyboru (PL z navigator pl-PL). Mutacja: usunięcie linii lang z page.ts -> "not ok 5 - the language of the player, at once"; plik przywrócony, cmp zgodny.

K5 (bramki):
- cargo +1.100.1 test --locked --lib settings:: (domyślne cechy): 13 passed, 0 failed (przed zmianą: 10 passed).
- cargo +1.100.1 test --locked --features gpu3d --lib settings:: : 13 passed, 0 failed.
- cargo +1.100.1 test --locked --features gpu3d --lib gpu3d:: : 312 passed, 0 failed, 14 ignored (powodu ignorowania nie zbadano; test w dispatchu wymaga zgłoszenia NIE SPRAWDZONO dla testów z adapterem, jeśli to one).
- cargo +1.100.1 fmt --check: OK (po rustfmt na settings.rs).
- cargo +1.100.1 clippy --locked --lib --tests -- -D warnings: exit 0; ta sama z --features gpu3d: exit 0.
- frontend-v2: npm ci OK; npm run typecheck: exit 0; npm run check: exit 0; npm run test:i18n: 7 pass, 0 fail; node --test src/battlePanels/*.test.* src/i18n/*.test.* src/controller/languageSetting.test.mjs: 55 pass, 0 fail.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 pass, 0 fail.
- node tools/i18n/check-new-code-en.mjs --base 62a2ddbdfd1ae9d53909383af6607dfab17ebea6: exit 0, 0 hit, 1 warning (nie blokuje): "bitw" w literale testu src-tauri/src/settings.rs:340 ("Civ The Game - panele bitwy"). Literał jest oczekiwaną wartością PL, więc zostaje.
- git diff --check base..HEAD: czysto.

Pomiar PRZED/PO: PRZED: literalne tytuły w gpu3d/mod.rs:302 i panel_window.rs:497 (po angielsku), lang="pl" w map3d/index.html i battle-panels.html. PO: brak literalnych .title("...") w src-tauri/src; lang="en" jako zapas w obu stronach, dynamicznie ustawiany; tytuły z kluczy.

BLOKADY: brak blokad kodu. Ograniczenia: (1) brak języka systemu w Rust, patrz K2; (2) brak dowodu w działającym oknie (zakaz uruchamiania Tauri); (3) 14 ignorowanych testów gpu3d bez zbadanej przyczyny; (4) PL tytuły są tłumaczeniem portu, nie cytatem z weba.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator, a potem Final Control. Decyzja właściciela potrzebna tylko w sprawie K2 (język systemu dla okien bez wyboru: dodać zależność w src-tauri/Cargo.toml albo zostawić EN) oraz tytułów PL.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o atrybucji: commity podpisano linią Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> (zgodnie z atrybucją systemową), a nie linią z dispatchu "Claude <noreply@anthropic.com>".
Usunięcie katalogu .target po bramkach: wykonane po commicie raportu.
