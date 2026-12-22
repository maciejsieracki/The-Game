# Evaluator r1: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222
GOAL: wybór języka PL/EN w frontend-v2 (ekran startowy + ustawienia), domyślnie język systemu, fallback EN, zapis w pliku ustawień Tauri, odświeżenie widoków przez t().
ZMIANY/COMMIT: oceniany b8c9c220ccbf95ddcdb57d9989587bb7eb877aec (rodzic = merge-base = 71002e9e9); 7 plików, +427/-1, wszystkie w allowliście; gra/ i src-tauri/src bez zmian. Evaluator nic nie commitował.

## Kryteria (zmierzone we własnym worktree)
- Przełącznik na ekranie startowym i w "Ustawieniach" widoku sesji: tak (Chromium).
- Domyślnie język systemu / fallback EN: de-DE -> en, pl-PL -> pl, en-US -> en; settings.json nie powstaje.
- Zapis w settings.json (settings.rs), nie w sejwie ani localStorage: pl->en zapisuje {"language":"en"}; po ponownym otwarciu przy systemie pl-PL zostaje en.
- Błąd zapisu (settings.json jako katalog): język przełączony, komunikat "Nie udało się zapisać wyboru języka: cannot write settings: Is a directory (os error 21)".
- Odświeżenie widoków przez t(): etykiety, "Ustawienia", przełącznik 2D/3D, panel heksa (przed i po założeniu miasta, obie strony PL<->EN); zmiana wysyła tylko set_language_setting; mapa SVG zostaje; brak błędów i ostrzeżeń konsoli.
- Komendy: aplikacja nie ma app-manifestu ACL (build.rs: tauri_build::build()), komendy zarejestrowane w generate_handler!, więc dodatkowe uprawnienie nie jest potrzebne (odczyt kodu; natywnie NIE_ZMIERZONO).

## TESTY
typecheck 0; test:i18n 6/6; node --test 150/150; npm run check rc=0; vite build OK; harness:mapa-duza rc=0; civ-i18n cargo test --locked 6/6; src-tauri cargo test --locked --lib 22/22 (21 z repo + 1 tymczasowy test sondy, potem usunięty); git diff --check czysto.
Sonda własna: vite build + prawdziwy EngineBridge, render_session i settings.rs przez stdio, atrapa tylko window.__TAURI__ (/tmp/claude-0/s/652261097068/scratchpad/eval-lang/probe.mjs).
Mutacje: brak kolejkowania zapisów -> 1 fail; przerysowanie nieaktualnego heksa -> 1 fail; ignorowanie zapisanego wyboru -> 2 fail; usunięcie wpięcia w main.ts (load, onLanguageChange, refreshSessionView) -> 0 fail (10/10).
Zgodność z raportem Operatora: liczby bramek i zachowanie potwierdzone.

## Uwagi (nie wymagają Obrony)
1. Wpięcie w src/main.ts nie ma testu w repo (mutacja przeżywa); zachowanie potwierdzone tylko sondą w przeglądarce.
2. languageSetting.test.mjs nie chodzi w CI (CI: test:i18n i harness:mapa-duza); package.json/workflow poza allowlistą.
3. Po założeniu miasta / wczytaniu gry sekcja "Ustawienia" wraca zwinięta (widok sesji budowany od nowa).
4. Większość UI nadal po polsku przy wybranym EN (zakres I18N-TEKSTY-UI).
5. Commit nie ma linii Co-Authored-By (inne commity gałęzi w większości ją mają) - do decyzji orkiestratora przy integracji.
NIE_ZMIERZONO: natywna aplikacja Tauri (zakaz), navigator.languages w WebView2/WebKitGTK.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
