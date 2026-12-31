STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Odpowiedzieć na cztery zarzuty Evaluatora rundy 6 (zarzuty 1–4) i naprawić to, co było trafne: (1) porównanie PL z `gra/` i lista rozbieżności plik:linia; (2) jawne oznaczenie wartości EN `Output:` jako tymczasowej i niezweryfikowanej; (3) parametryzacja ścieżek skryptów dowodowych zmiennymi środowiskowymi; (4) zidentyfikowanie zasobu 404 z logu przeglądarki. Zakres: `locales/en/ui-city.ftl` (komentarz), katalog runu. Kod gry, `gra/`, `WERSJE.md`, `tools/` nietknięte.

ZMIANY/COMMIT:
- `locales/en/ui-city.ftl:62-63`: dodano dwa komentarze Fluent przed kluczem `k01b-r-prod` (linia 64, wartość bez zmian: `Output:`). Komentarz mówi, że wartość jest tymczasowa, czeka na decyzję właściciela (B2) i nie jest zweryfikowana w przeglądarce (B1b).
- `dyspozycje/.../29-live-verify.mjs`: ścieżki z lokalnego środowiska (Playwright, chromium-path, dist, zrzuty) przeniesione do zmiennych `PLAYWRIGHT_DIR`, `WT_ROOT`, `LIVE_DIST`, `OUT_DIR`; brak wartości domyślnych, skrypt przerywa się z komunikatem, gdy zmiennej brak. Dodano zapis 404 po stronie serwera (metoda i URL zasobu).
- `dyspozycje/.../29-live-build.mjs`: `WT_ROOT` i `LIVE_DIR` zamiast ścieżek absolutnych (import `bundle` jest dynamiczny).
- `dyspozycje/.../29-live-verify-log.txt`: wynik ponownego przebiegu (patrz TESTY).
- Nowe zrzuty `29-live-*` (EN/PL, repeat, MUTANT dla zakładek 0–8; poprzednio zapisane były tylko zakładki 0–1 oraz ich mutanty).
- `dyspozycje/.../31-k2-pl-vs-gra.py` i `dyspozycje/.../31-k2-pl-vs-gra.txt`: skrypt porównania i wynik (lista rozbieżności).
- Ten raport: `dyspozycje/.../32-obrona-r6.md`.
- Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta`, gałąź `claude-wip/d5-panel-miasta`, `git add` konkretnych plików (bez `git add -A`). SHA w polu `commit` wyniku.
- Nieśledzone pliki sprzed rundy (`15-evaluator-r2.md`, `16-obrona-r2.md`, `23-evaluator-r4.md`, `27-evaluator-r5.md`) nie są dodawane. Worktree nie usunięty. Cargo nie użyto. Nie uruchamiano aplikacji natywnej Tauri, `npm run build`/`dev` ani `npm ci`.

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. PRZYJMUJĘ — porównanie wykonano; K2 w pełni nie jest zamknięte w tej rundzie.
   - Wykonano: `31-k2-pl-vs-gra.py` porównuje wartości PL kluczy z sekcjami `# src/ui/cityPanel/...` w `locales/pl/ui-city*.ftl` z tekstem w `gra/` (bez `node_modules`, `_backup`, `dist`). Metoda: dosłowne dopasowanie fragmentów (bez placeholderów `{ $… }`, po normalizacji białych znaków). Wynik: 1794 kluczy, 1637 OK, 154 NIE W GRA, 3 bez fragmentu. Lista 154 rozbieżności z plik:linia jest w `31-k2-pl-vs-gra.txt`. Przykłady: `ui-city.ftl:112` (`⌊Zdrowie ÷ 10⌋`; web `gra/src/ui/cityPanel.ts:3611`: `floor(Zdrowie ÷ 10)`), `ui-city.ftl:101` (web `gra/src/ui/cityPanel.ts:1631`: `Ułamek poniżej 1 zostaje w buforze (wzrostUlamkowy)…`).
   - Zastrzeżenie: to heurystyka. Każda pozycja nie została ręcznie potwierdzona. Część może być fałszywie dodatnia (np. inne cudzysłowy lub zapis w innym pliku web). Lista jest kandydatami do przeglądu, nie wyrokiem.
   - NIE zrobiono (K2 otwarte): przeniesienie tekstów frontendu z `src/ui/cityPanel/**` na klucze. Liczba literałów z polskimi znakami w `src/ui/cityPanel/*.ts` (poza komentarzami) to 158 wierszy w 67 plikach (`grep -rn "[ąćęłńóśźż…]" src/ui/cityPanel --include=*.ts`). Zmian PL nie wprowadzano: lista wymaga przeglądu właściciela albo kolejnej rundy.
   - Uwaga: sam fakt, że 1248 wywołań `t('k…')` już istnieje, nie oznacza pełnego przeniesienia; dlatego K2 zostaje PASS-WITH-NOTES, nie PASS.

2. PRZYJMUJĘ — wartość `Output:` oznaczono jako tymczasową i niezweryfikowaną wizualnie, bez cofania.
   - Dowód: `locales/en/ui-city.ftl:62` (`# TEMPORARY … awaiting the owner's decision (B2)`) i `:63` (`Not verified in a browser … (see 30-operator-r6.md, B1b)`), klucz w `:64`.
   - Dlaczego nie cofnięto do `Prod.:`: wartość `Prod.:` to polski skrót w pliku EN, czyli dokładnie błąd, który ta część tematu ma usunąć. Wybrano oznaczenie zamiast cofnięcia. Owner może wybrać inną wartość (B2).
   - Test: `src-tauri/frontend-v2/src/main.cityPanel.test.mjs:784-785` już deklaruje, że test nie widzi `k01b-r-prod`. Bez zmian.
   - Dodatkowe sprawdzenie: `npm run -s test:i18n` → `# pass 7 / # fail 0`; `npm run -s harness:i18n` → `WYNIK: PASS`. Zmiana tylko w komentarzu, klucz i wartość bez zmian.

3. PRZYJMUJĘ — `29-live-verify.mjs` nie ma już ścieżek absolutnych.
   - Dowód: `29-live-verify.mjs:6-12` (zmienne `PLAYWRIGHT_DIR`, `WT_ROOT`, `LIVE_DIST`, `OUT_DIR`, funkcja `need()` przerywa przy braku zmiennej). `grep -n "/tmp/\|/opt/" 29-live-verify.mjs` → 0 trafień.
   - `29-live-build.mjs:1-6`: to samo dla `WT_ROOT` i `LIVE_DIR`. `31-k2-pl-vs-gra.py` przyjmuje korzeń repo jako argument. 0 trafień `/tmp/` i `/opt/` w tych trzech plikach.
   - Zastrzeżenie: `29-live-mock.mjs:2-4` nadal ma trzy statyczne importy ze ścieżką absolutną (`city-panel.json`, `render-session-full.json`, `ui-params.json`). Nie były w zarzucie, ale kompletna odtwarzalność katalogu runu wymagałaby ich przepisania. Nie wykonano tego w tej rundzie; wpis zostaje jako otwarty nit.
   - Skrypt wywołano z tymi zmiennymi (rc=0), patrz TESTY.

4. PRZYJMUJĘ — 404 zidentyfikowano.
   - Dowód: nowy przebieg `29-live-verify-log.txt`, linia `404 (serwer, metoda i URL zasobu): ["GET /favicon.ico"]`. Serwer testowy zapisuje każde 404 (`29-live-verify.mjs`, zmienna `notFoundServer`). Lista `404 responses (strona)` jest pusta, więc 404 nie pochodzi z zasobu strony, tylko z żądania przeglądarki o ikonę.
   - Wpis w logu `page errors: console: Failed to load resource … 404` to komunikat przeglądarki o tym samym żądaniu. Nie dotyczy panelu miasta.

BLOKADY:
- B1b (OTWARTA, R-PROC-AUTOBOT §9 pkt 6): wizualna weryfikacja `Output:` w k01b-r w przeglądarce. Brak stanu z budynkiem-konwerterem w fixture (`src-tauri/src/gpu3d/testdata/city-panel.json`, 0 trafień `conv`). Wymaga fixture z konwerterem.
- B2 (OTWARTA, decyzja właściciela): wartość EN `Output:` (`locales/en/ui-city.ftl:64`).
- B3 (OTWARTA, decyzja właściciela): nazwy z danych silnika zostają po polsku w EN (Rzym, Wojownik, Zwiadowca, stolarnia).
- B4 (OTWARTA, decyzja właściciela): pomiar obejmuje jeden stan miasta (`CITY_WITH_UNITS`).
- K2 (OTWARTA, PASS-WITH-NOTES): (a) lista 154 rozbieżności PL vs `gra/` do przeglądu (`31-k2-pl-vs-gra.txt`); (b) 158 wierszy z polskimi znakami w `src/ui/cityPanel/*.ts` nie przeniesionych na klucze.
- Nit (OTWARTY): `29-live-mock.mjs:2-4` — statyczne ścieżki absolutne (patrz zarzut 3).
- Informacyjnie: 404 `GET /favicon.ico` (zarzut 4) — nie jest blokadą.

TESTY:
- `node 29-live-build.mjs` (z `WT_ROOT`, `LIVE_DIR`): `built`.
- `node 29-live-verify.mjs` (z `PLAYWRIGHT_DIR`, `WT_ROOT`, `LIVE_DIST`, `OUT_DIR` ustawionymi na katalog runu): rc=0. Wynik w `29-live-verify-log.txt`:
  - zakładki 0–8: EN bez `Prod.`, `Production` obecne; mutant FALSE we wszystkich 9 zakładkach;
  - `29-live-EN-tab0.png` i `29-live-EN-tab0-repeat.png` identyczne bajt w bajt (`cmp`);
  - strona bez `pageerror`; jedyne 404: `GET /favicon.ico`.
- `npm run -s test:i18n`: pass 7, fail 0.
- `npm run -s harness:i18n`: WYNIK: PASS.
- `python3 -I 31-k2-pl-vs-gra.py <repo>`: KLUCZE_CITYPANEL_PL=1794 OK=1637 NIE_W_GRA=154 BEZ_FRAGMENTU=3.
- `git diff --check`: czysty.
- Nie uruchamiano bramek `typecheck`, `check`, `harness:newgame`, `node --test tools` ani mutacji: zmiana nie dotyka kodu TS ani testów; ftl dodaje tylko komentarze.
- Uwaga o atrybucji: w tej rundzie stosowano linie z nagłówka sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`), a nie linię `Co-Authored-By: Claude <noreply@anthropic.com>` z tekstu skryptu. Ta sama rozbieżność jest w 30-operator-r6.md.

RUNDY: 6/10 (runda obrony; limit nie osiągnięty).

NASTĘPNY KROK: Evaluator i Final Control sprawdzają zarzuty 1–4 i wpisy B1b–B4, K2. Decyzje właściciela: B2, B3, B4 oraz wybór, czy przeniesienie tekstów `src/ui/cityPanel` i przegląd 154 rozbieżności są w zakresie tego tematu. Orkiestrator nie integruje tematu przed tymi decyzjami.

DEPLOY/PUSH: NIE WYKONANO
