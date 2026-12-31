STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-OKNA-3D-20261230
GOAL: Tytuły okien 3D i atrybut języka strony zgodne z językiem gry (PL i EN), także po zmianie języka w trakcie gry.
ZMIANY/COMMIT: ocena commitu kodu 86fe96b2d47ced7252f3ef5070f112f97fcd2437 (gałąź claude-wip/d5-okna-3d; HEAD gałęzi to b379c213819704d6f437e613fc39b7080ef1fdad, commit samego raportu operatora, 1 plik). Diff względem bazy 62a2ddbdfd1ae9d53909383af6607dfab17ebea6 = 9 plików, wszystkie w allowliście: locales/pl/common.ftl, locales/en/common.ftl, src-tauri/src/settings.rs, src-tauri/src/gpu3d/mod.rs, src-tauri/src/gpu3d/panel_window.rs, src-tauri/frontend-v2/src/battlePanels/page.ts, src-tauri/frontend-v2/src/battlePanels/page.test.mjs, src-tauri/frontend-v2/battle-panels.html (strona 3D paneli bitwy, poza public/ — uznane za "strony 3D"), src-tauri/frontend-v2/public/map3d/index.html. Brak zmian w gra/. Brak zmian w run dir poza 10-operator-r1.md. git diff --check: czysto.
TESTY (wykonane we własnym worktree --detach 86fe96b2d4, usuniętym po ocenie):
- cargo +1.100.1 test --locked --features gpu3d --lib settings:: : 13 passed, 0 failed.
- cargo +1.100.1 test --locked --features gpu3d --lib gpu3d:: : 312 passed, 0 failed, 14 ignored (przyczyna ignorowania nie zbadana; żaden z ignorowanych nie został zidentyfikowany jako dotyczący tytułów/lang).
- cargo +1.100.1 clippy --locked --lib --tests -- -D warnings: OK; z --features gpu3d: OK.
- cargo +1.100.1 fmt --check: OK (bez wyjścia).
- frontend-v2 npm ci OK; node --test src/battlePanels/*.test.* src/i18n/*.test.* src/controller/languageSetting.test.mjs: 55 pass, 0 fail.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 pass, 0 fail.
- Nie uruchamiano: npm run typecheck/check/test:i18n, check-new-code-en (raport operatora podaje wynik zielony), mutacji (raport operatora podaje czerwone mutacje; nie powtarzano). Natywnej aplikacji Tauri nie uruchamiano (zakaz dispatchu).
BLOKADY: brak blokad bramek. Ustalenia poniżej.
RUNDY: 1/10
NASTĘPNY KROK: Obrona (naprawa ustaleń 1–3 lub świadoma decyzja właściciela w ustaleniu 1), potem ponowna ocena Evaluatorem, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia:

1. [ważne, defenseNeeded] Brak wyboru języka w grze (domyślnie język systemu, np. PL): okno mapy 3D dostaje tytuł "Civ The Game - 3D map" i lang="en", a główne okno oraz panele bitwy pokazują PL. Cel GOAL nie jest spełniony dla domyślnych użytkowników z polskim systemem. Rust nie zna języka systemu (settings::window_language(None) -> FALLBACK_LANG, src-tauri/src/settings.rs ok. linii 104-110; get_language_setting zwraca None). Operator sam to opisał w raporcie (K2) i zostawił jako decyzję właściciela. Regresja względem bazy: src-tauri/frontend-v2/public/map3d/index.html:2 mial lang="pl", teraz lang="en", a init script (settings::document_lang_init_script, użyty w gpu3d/mod.rs przy budowie okna) ustawia "en" także dla braku wyboru, więc dla polskiego systemu lang strony jest błędny już od startu. Oczekiwana poprawka (jedna z dwóch): (a) strona map3d i battle-panels przy braku wyboru ustawia document.documentElement.lang z navigator.languages (w public/map3d/index.html skrypt inline, w battlePanels/page.ts już to robi), a Rust zostawia tytuł; albo (b) frontend przekazuje język systemu do Rust przy starcie (komenda w allowliście settings.rs), zamiast zakładać EN. Tytuł okna bez wyboru wymaga (b) lub decyzji właściciela, czy okno ma iść za językiem systemu, czy zawsze EN.

2. [ważne, defenseNeeded] Test K4 nie pokrywa przypadku startowego bez wyboru dla strony map3d: page.test.mjs sprawdza lang tylko dla paneli bitwy (battlePanels/page.ts), a w src-tauri/frontend-v2/public/map3d/index.html nie ma żadnego testu ani asercji lang. Oczekiwana poprawka: test (lub test statyczny) potwierdzający wartość lang strony map3d dla braku wyboru i dla PL/EN, z mutacją.

3. [nota, defenseNeeded=false, K5] 14 testów ignorowanych w gpu3d:: nie zbadano (raport operatora: "powodu ignorowania nie zbadano"). Oczekiwana poprawka: w raporcie wypisać listę ignorowanych i wskazać, że żaden nie sprawdza tytułów/lang okien (grep na set_title/title/lang w ich ciele), albo zaznaczyć NIE SPRAWDZONO dla testów z adapterem.

4. [nota, dokumentacyjna] Dispatch podaje oceniany commit b379c2138115e7a36f2a8a71b5a1c0e2c0bc9c79, którego nie ma w repo ("bad object"). Gałąź wskazuje b379c213819704d6f437e613fc39b7080ef1fdad (sam raport) i kod 86fe96b2d4. Oceniono 86fe96b2d4. Oczekiwana poprawka: w dispatchu/raporcie zapisać poprawny SHA kodu.

5. [nota] Polskie tytuły "Civ The Game - mapa 3D" i "Civ The Game - panele bitwy" są tłumaczeniem portu, nie cytatem z gra/ (potwierdzone: web nie ma tych tytułów). Raport operatora to opisuje poprawnie; bez zmiany.

Zgodność K1–K5 (ocena Evaluatora):
- K1 spis: zgodny z diffem (mod.rs .title, panel_window.rs .title, oba html lang="pl"->"en" jako zapas). Nie znaleziono innych html z lang w public/ poza map3d. OK.
- K2: klucze w locales/pl i en (po 2), Localizer z civ_i18n. PL/EN dosłownie zgodne z dispatchem. Brak wyboru -> EN: ustalenie 1.
- K3: set_map_window_language (gpu3d/mod.rs) i panel_window::set_language ustawiają tytuł i lang po set_language_setting. Zweryfikowane czytaniem kodu, nie w działającym oknie (zgodnie z zakazem). OK co do kodu, z ustaleniem 1 dla braku wyboru.
- K4: testy PL/EN w settings::tests i page.test.mjs; mutacje wg raportu operatora. Luka: ustalenie 2.
- K5: bramki wykonane i powtórzone przez Evaluatora (wyniki wyżej), z notą 3.
