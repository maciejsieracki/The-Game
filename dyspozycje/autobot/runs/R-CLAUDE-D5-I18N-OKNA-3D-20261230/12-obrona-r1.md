STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: tytuły okien 3D i atrybut lang strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry.
ZMIANY/COMMIT: runda 2 (obrona r1), commit na gałęzi claude-wip/d5-okna-3d w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-okna-3d (SHA końcowego commita w polu commit). Baza kodu oceniana: 86fe96b2d4; raport operatora: b379c21381.
Allowlista: src-tauri/src/settings.rs; src-tauri/frontend-v2/public/map3d/index.html; src-tauri/frontend-v2/src/map3d/lang.test.mjs (nowy); katalog runu (12-obrona-r1.md). Nie dotknięto gra/, nie dodano 11-evaluator-r1.md (plik Evaluatora, nieśledzony, zostawiony).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ dla strony map3d (lang) — naprawione. Tytuł okna bez wyboru gracza pozostaje EN; to DO DECYZJI CZŁOWIEKA (patrz niżej).
   Dowód poprawki:
   - Przed: src-tauri/frontend-v2/public/map3d/index.html:2 `lang="en"`, a settings::document_lang_init_script(None) ustawiał "en" przed skryptami strony (settings.rs, dawne linie 126-133), więc skrypt strony nie mógł wybrać PL.
   - Po: settings.rs `document_lang_init_script(None)` zwraca pusty skrypt (linie ok. 126-131), a przy wyborze gracza ustawia `data-civ-lang` obok `lang` (cytat: `document.documentElement.setAttribute('data-civ-lang', document.documentElement.lang);`).
   - Po: public/map3d/index.html, skrypt inline w <head> (linie 15-26): jeśli brak `data-civ-lang`, bierze pierwszy język z navigator.languages pasujący do ^(pl|en) (zgodnie z regułą civ_i18n::negotiate: pierwszy pasujący, inaczej EN); inaczej zostawia wybór gracza.
   - Wynik: `node --test src/map3d/lang.test.mjs` 4/4 zielone (brak wyboru + ['pl-PL','en-US'] → pl; ['de-DE','pl'] → pl; ['fr-FR','en-GB'] → en; ['de-DE'] i [] → en; wybór 'en' przy systemie pl → en; wybór 'pl' przy systemie de → pl).
   - Mutacja 1 (usunięty warunek `hasAttribute('data-civ-lang')`): 1 czerwony test (wybór gracza nadpisany systemem). Mutacja 2 (fallback 'en' zamieniony na 'pl'): 1 czerwony test. Plik przywrócony, 4/4 zielone.
   - Tytuł bez wyboru: settings.rs window_title(None, …) nadal daje EN (test `without_a_choice_or_with_an_unknown_one_the_window_is_english` zielony). Rust nie zna języka systemu; główne okno (frontend, i18n/index.ts:16 navigator.languages) pokazuje PL. Pozostaje rozbieżność: lang strony PL, tytuł EN, przy systemie PL i bez wyboru.
   - DO DECYZJI CZŁOWIEKA (w tej samej pozycji 1): tytuł okna 3D bez wyboru gracza ma być (a) zawsze EN jak dotąd, czy (b) językiem systemu? Wariant (b) wymaga przekazania języka systemu z frontendu do Rust (nowa komenda w lib.rs, poza allowlistą tematu) albo dodania crate sys-locale (zmiana Cargo.lock, poza allowlistą). Do czasu decyzji zostaje (a).

2. PRZYJMUJĘ — dodano test lang strony map3d: src-tauri/frontend-v2/src/map3d/lang.test.mjs (PL, EN, brak wyboru, wybór przy niezgodnym systemie). Wynik: 4/4 zielone; mutacje jak w pkt 1 dają czerwone. Test uruchamia prawdziwy skrypt inline ze strony (nie kopię). Wybór z init scriptu jest odtwarzany w teście jako ta sama składnia, co zwraca Rust; po stronie Rust test `page_language_script_names_the_stored_language` sprawdza teraz obecność `data-civ-lang`, a `without_a_choice_the_init_script_leaves_the_language_to_the_page` sprawdza pusty skrypt dla braku wyboru. Uwaga: test jest w src/map3d/ (istniejący katalog); czy trafia do `npm test`, nie sprawdzono — uruchomiono bezpośrednio `node --test`.

3. PRZYJMUJĘ — lista 14 ignorowanych testów gpu3d (wszystkie `#[ignore]` w src-tauri/src/gpu3d/, nazwy z atrybutu):
   - runtime.rs: window_list_cost_168x120, perf_large_map_frame_times, perf_window_frame_handoff (measurement / llvmpipe)
   - resize_leak_tests.rs: battle_over_a_drawn_map_changes_free_gpu_resources (slow), perf_battle_frame_over_a_distant_map
   - map_ui_tests.rs: map_ui_cost_168x120
   - scene.rs: window_decor_cost_168x120, window_overlay_cost_168x120, window_unit_owner_cost_168x120
   - siege_tests.rs: perf_bars_to_the_camera, perf_siege_step_and_frame, perf_battle_panels, perf_battle_layer (+ jeden kolejny wpis `#[ignore]` w siege_tests.rs:1931-1933 dotyczy perf_siege_step_and_frame)
   - state_event.rs: perf_refresh_reads_on_the_largest_map
   Żaden nie dotyczy tytułów ani lang okien (wszystkie to pomiary wydajności/zasobów). Nie uruchamiano ich (NIE SPRAWDZONO: wymagają adaptera GPU, pomiary na llvmpipe). Pełny pakiet gpu3d:: z adapterem: NIE SPRAWDZONO.

4. PRZYJMUJĘ — poprawne SHA: kod oceniany 86fe96b2d4 (commit „Tytuły i język okien 3D zgodne z językiem gry (PL/EN)”), raport operatora b379c21381 (gałąź claude-wip/d5-okna-3d wskazuje na niego; `git cat-file -t b379c2138115e7a36f2a8a71b5a1c0e2c0bc9c79` → bad object). Dispatch w gałęzi (00-dispatch.md) nadal podaje b379c2138115…; nie zmieniano go w tej rundzie (nie jest w allowliście obrony); do poprawy przez orkiestratora.

5. PRZYJMUJĘ — bez zmiany, zgodnie z notą. Dowód: raport operatora 10-operator-r1.md, linia 17: „Teksty PL … są więc tłumaczeniem portu, nie dosłownym cytatem z weba”; web pin 07d2fbd72 nie zawiera tych tytułów (sprawdzone wcześniej `git grep` na <title>). Brak zmiany w kodzie.

## Testy i bramki (worktree, po zmianach obrony)

- cargo +1.100.1 test --locked --lib settings:: — 14/14 zielone (bez cechy); z `--features gpu3d` — 14/14 zielone.
- cargo +1.100.1 clippy --locked --lib -- -D warnings — zielone; z `--features gpu3d` — zielone.
- cargo +1.100.1 check --locked --features gpu3d --lib — zielone.
- cargo fmt --check src/settings.rs — bez różnic.
- node --test src/battlePanels/page.test.mjs src/map3d/lang.test.mjs — 10/10 zielone.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs — 715/715 zielone.
- npm run check (frontend-v2) — rc=0 (verify-port-completeness: bez_wpisu=0).
- git diff --check — czysto.
- NIE SPRAWDZONO: testy gpu3d:: z adapterem GPU (14 ignorowanych nie uruchamiane, patrz pkt 3); KOD-EN --base (nie uruchamiano w tej rundzie); uruchomienie natywnej aplikacji Tauri — zakazane przez dispatch.
- Katalog docelowy cargo (.target w worktree) usunięty po bramkach.

## Blokady i ryzyka
- Decyzja właściciela: tytuł okna 3D bez wyboru gracza (EN vs język systemu), patrz pkt 1. Bez tej decyzji GOAL jest spełniony tylko dla lang strony, nie dla tytułu, przy systemie PL bez wyboru.
- Zmiana init scriptu dla braku wyboru dotyczy także okna paneli bitwy (panel_window.rs:509 używa tej samej funkcji); strona paneli sama ustawia lang w page.ts (texts → setLanguage + lang), więc nie traci języka; testy page.test.mjs zielone.

## NASTĘPNY KROK
Evaluator i Final Control: weryfikacja rundy 2 wg zarzutów 1-5; orkiestrator: decyzja właściciela o tytule okna 3D bez wyboru (pkt 1).

DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/10
