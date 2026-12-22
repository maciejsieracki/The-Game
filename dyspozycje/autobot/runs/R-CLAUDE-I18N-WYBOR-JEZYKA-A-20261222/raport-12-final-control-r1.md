# Final Control r1: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222
GOAL: wybór języka PL/EN w frontend-v2 (ekran startowy i ustawienia), domyślnie język systemu, fallback EN, zapis w pliku ustawień Tauri (nie w sejwie), odświeżenie widoków przez t().

## ZMIANY/COMMIT
Oceniany b8c9c220ccbf95ddcdb57d9989587bb7eb877aec (gałąź claude-wip/i18n-jezyk). FC nic nie poprawiał i nie commitował.
- Rodzic = merge-base = 71002e9e93862ad11e74ed2bac5b87ac261adcfd = bieżący koniec origin/rust-port-wip/civ3-claude-20261220 (po fetchu), czyli możliwy fast-forward.
- 7 plików, +427/-1, wszystkie w allowliście (locales/{pl,en}/common.ftl, frontend-v2/src/**). gra/ i src-tauri/src bez zmian. git diff --check czysto.

## Kryteria końca (zmierzone ponownie, świeży worktree)
Sonda własna (scratchpad/fc-lang/probe.mjs): vite build + prawdziwy EngineBridge, render_session i settings.rs przez stdio (tymczasowy test w lib.rs, potem cofnięty), atrapa tylko window.__TAURI__, Chromium 1280x720, mapa 168x120.
- de-DE -> en, pl-PL -> pl, en-US -> en; settings.json nie powstaje.
- pl-PL, wybór en: {"language":"en"}; po ponownym otwarciu zostaje en.
- Błąd zapisu (settings.json jako katalog): język przełączony, komunikat "... cannot write settings: Is a directory (os error 21)", konsola czysta.
- Przełącznik na ekranie startowym i w "Ustawieniach" widoku sesji: jest.
- Przełączenie EN->PL i PL->EN (przed i po założeniu miasta): <html lang>, etykiety, "Ustawienia", panel heksa; jedyna komenda to set_language_setting; mapa SVG zostaje; brak błędów i ostrzeżeń.
- Poprawka margin: z nią section y=0, Ustawienia y=30, scrollHeight 1520; po jej usunięciu section y=-400, Ustawienia y=-370, "Załóż miasto" y=-280, scrollHeight 1120. Teza Operatora potwierdzona.

## TESTY
typecheck 0; test:i18n 6/6; node --test 150/150; npm run check rc=0; vite build OK; harness:mapa-duza rc=0; civ-i18n cargo test --locked 6/6; src-tauri cargo test --locked --lib 22/22 (21 z repo + 1 tymczasowy test sondy).
Mutacje (languageSetting.test.mjs, baza 10/10): bez kolejkowania zapisów 1 fail; przerysowanie nieaktualnego heksa 1 fail; ignorowanie zapisanego wyboru 2 fail. Zgodne z Evaluatorem.
Liczby i tezy z raportów Operatora i Evaluatora potwierdzone; fałszywych tez nie znaleziono.

## Uwagi (nie blokują, bez Obrony)
1. Wpięcie w main.ts nie ma testu w repo (żaden test nie uruchamia boot()).
2. languageSetting.test.mjs nie chodzi w CI (package.json i workflow poza allowlistą) - kandydat na osobny temat CI.
3. Sekcja "Ustawienia" wraca zwinięta po przebudowie widoku sesji.
4. Duża część UI nadal po polsku przy EN (zakres I18N-TEKSTY-UI).
5. Commit nie ma linii Co-Authored-By.
NIE_ZMIERZONO: natywna aplikacja Tauri (zakaz), navigator.languages w WebView2/WebKitGTK, ACL komend w natywnym oknie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (FF b8c9c220c)
DEPLOY/PUSH: NIE WYKONANO
