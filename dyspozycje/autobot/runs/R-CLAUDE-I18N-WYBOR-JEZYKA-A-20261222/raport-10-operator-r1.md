# Operator r1: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-WYBOR-JEZYKA-A-20261222
GOAL: wybór języka PL/EN w frontend-v2: na ekranie startowym i w ustawieniach; domyślnie język systemu, fallback EN; zapis w pliku ustawień Tauri (nie w sejwie); po zmianie odświeżenie widoków przez t().

## ZMIANY/COMMIT
Commit `b8c9c220ccbf95ddcdb57d9989587bb7eb877aec` (baza `71002e9e9`, gałąź claude-wip/i18n-jezyk). 7 plików, +427/-1, wszystkie w allowliście.
- `src/controller/languageSetting.ts` (nowy): `load()` stosuje zapisany wybór (brak/nieznany/błąd odczytu = język systemu, nic nie zapisuje); `choose()` przełącza od razu i zapisuje; zapisy kolejkowane (wygrywa ostatni); błąd zapisu zwracany, nie rzucany.
- `src/ui/languageSwitch.ts` (nowy): przełącznik (nazwy języków jako endonimy) i zwijana sekcja „Ustawienia”.
- `src/main.ts`: odczyt wyboru przed pierwszym widokiem z t(); przełącznik na ekranie startowym; „Ustawienia” w widoku sesji; jedna subskrypcja zmiany języka (`<html lang>`, przełącznik 2D/3D, ustawienia, panel heksa).
- `src/controller/hexInfoPresenter.ts`: opcjonalne `registerRedraw` (przerysowanie panelu bez nowych zapytań).
- `locales/{pl,en}/common.ftl`: 4 nowe klucze (`language-label`, `language-name-pl`, `language-name-en`, `language-save-error`).
- `src/controller/languageSetting.test.mjs` (nowy, 10 testów).
- `src-tauri/src/**` bez zmian (komendy z I18N-SETTINGS wystarczyły).

## Decyzje techniczne (do weryfikacji)
- frontend-v2 nie ma montowanego ekranu ustawień (`ui/mainMenu.ts`, `gamePauseMenu.ts` to pinowane kopie, niepodpięte). „Ustawienia” = nowa minimalna sekcja w widoku sesji; na ekranie startowym przełącznik jest widoczny bezpośrednio.
- Brak opcji „język systemu” na liście po dokonaniu wyboru (dispatch jej nie wymaga, brak komendy kasującej wpis).
- Język systemu = `navigator.languages` webview (jak dotąd w I18N-INFRA-B).

## Znalezisko i poprawka poza samym przełącznikiem
`index.html` (pinowany) ma `#app { display:flex; align-items:center; height:100vh }`, więc wysoka sekcja sesji wychodziła nad ekran i nie dało się do niej przewinąć. Pomiar w Chromium 1280x720, mapa 168x120: ten sam DOM bez nowego panelu: sekcja y=-392, przycisk „Załóż miasto” y=-287 (błąd istniejący wcześniej). Bez poprawki „Ustawienia” byłyby niewidoczne (y=-370). Poprawka: `result.style.margin = 'auto 0'` w main.ts; po niej sekcja y=0, scrollHeight 1520. Nie ma testu regresji w repo (main.ts nie ładuje się w node przez `import.meta.glob`).

## TESTY
PRZED (71002e9e9): typecheck 0; test:i18n 6/6; node --test 140/140; npm run check niezgodnych=0; vite build OK; civ-i18n cargo test 6/6.
PO: typecheck 0; test:i18n 6/6; node --test 150/150; npm run check rc=0 (283 pliki, trafień=0, niezgodnych=0); vite build OK; harness:mapa-duza rc=0; civ-i18n cargo test --locked 6/6; src-tauri cargo test --locked --lib 21/21 (z nowymi locales, kod src-tauri bez zmian); git diff --check czysto.

Próba w Chromium (skrypt poza repo: scratchpad/lang/probe/probe.mjs): prawdziwy vite build + prawdziwy EngineBridge, render_session i settings.rs, atrapą był tylko IPC (`window.__TAURI__`); tymczasowy test w lib.rs usunięty przed commitem.
- de-DE bez wpisu: EN; pl-PL bez wpisu: PL; plik nie powstaje.
- wybór EN przy systemie PL: settings.json {"language":"en"}; po restarcie EN.
- po utworzeniu sesji, założeniu miasta i zaznaczeniu heksa: przełączenie na PL w „Ustawieniach” tłumaczy panel plonów EN->PL; jedyna wysłana komenda to set_language_setting; settings.json {"language":"pl"}; brak błędów i ostrzeżeń konsoli.

NIE_ZMIERZONO: natywna aplikacja Tauri (zakaz), zachowanie `navigator.languages` w WebView2/WebKitGTK.

## BLOKADY
Brak.

## Uwagi
- Większość tekstów UI frontu jest nadal na sztywno po polsku (nagłówki, „Nowa gra”, kreator, panel kafla poza plonami); po wyborze EN widać mieszankę. To zakres I18N-TEKSTY-UI, tu nie ruszany.
- CI uruchamia z testów tylko `test:i18n` i `harness:mapa-duza`; nowy `languageSetting.test.mjs` chodzi lokalnie przez `node --test`, w CI nie (package.json i workflow poza allowlistą).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
