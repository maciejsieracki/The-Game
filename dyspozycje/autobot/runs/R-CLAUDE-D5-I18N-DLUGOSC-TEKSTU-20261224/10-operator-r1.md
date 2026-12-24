# 10-operator-r1 — R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224
GOAL: Na ekranach podłączonych dziś do gry żaden tekst przycisku, karty ani nagłówka nie jest ucięty bez możliwości przeczytania i nie wychodzi poza swój element, w PL i EN.
ZMIANY/COMMIT: Gałąź claude-wip/d5-dlugosc-tekstu, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-dlugosc-tekstu, baza 17b3646007267fdb9bbc121783bb5c4e8c0f3370 (HEAD przed pracą ae1798993). Zmiany w kodzie produktu: BRAK (jedna próba poprawki CSS w src/ui/newGameFlow.ts cofnięta, patrz niżej). Nowe pliki (allowlista D5): `src-tauri/frontend-v2/tools/dom-harness/measure-text-length.mjs` (skrypt pomiaru, 358 linii), `src-tauri/frontend-v2/tools/dom-harness/text-length-backend.mjs` (atrapa Rust, 64 linie); artefakty w `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-DLUGOSC-TEKSTU-20261224/`: ten raport, `10-operator-r1-trafienia.tsv` (693 trafienia), cztery zrzuty `10-zrzut-01..04`. Commit: patrz pole `commit` w odpowiedzi. Trailery commita: wg konfiguracji sesji (Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session), a nie wg wpisu w dispatchu; zmiana świadoma. Brak zmian w gra/, locales/, Rust, workflow, WERSJE.md.
TESTY: patrz sekcja „Bramki” (wszystkie wymagane bramki zielone; check-new-code-en wykonany po commicie). Pomiar: PRZED = PO (brak zmian kodu produktu), 36 ekranów, 0 różnic; mutacja wykryta (typy: outside-element, hidden-text).
BLOKADY: (1) D1 niedomknięte: panel miasta, okno ataku i lista miast (wszystkie podłączone w main.ts: createCityPanelHost, createCityAttack, przycisk „cities”) NIE zmierzone — atrapa Rust nie ma miasta gracza ani celu ataku, więc te ekrany się nie otwierają. (2) D2, porównanie z webem (pin 07d2fbd72 / 9b019a7d8) NIE wykonane pomiarem: dla kreatora równoważność wynika z weryfikacji kopii REPIN (bramki ui2c/ui3b/ui3c/ui3d i verify-*-copies zielone), dla paneli dyplomacji i armii oraz widoku debugowego — brak pomiaru po stronie weba. (3) D4: 360x640 — trzy grupy trafień (opisy epok, siatka ustawień kreatora, nagłówek) mają ten sam CSS w webie; wg D4 tylko wypisane, bez przebudowy układu (patrz „Ustalenia”). (4) D5: skrypt ma 358 linii wobec „do ok. 200”; powód: pomiar pełnego zestawu ekranów plus mutacja i zrzuty. Nie jest to bramka CI (plik nie jest `run-*.mjs`, `check-dom-harness-ci` zielony bez wyjątku). (5) EN: w zmierzonych ekranach na 1280x720 nie ma trafień typu utraty treści, więc nie było podstaw do skracania tekstów EN; locales/en nietknięte.
RUNDY: 1/5
NASTĘPNY KROK: Runda 2 (ten sam TEMAT): (a) rozszerzyć `text-length-backend.mjs` o miasto gracza (fixture `cityPanel.fixture.mjs`/`city-panel.json`) i o cel ataku, otworzyć panel miasta i okno ataku, zmierzyć PL i EN w obu oknach, (b) zmierzyć ten sam zestaw w webie (tylko do porównania, bez zmian w gra/) lub wskazać w webie identyczną regułę CSS dla każdego trafienia z D4, (c) zdecydować w D4 (właściciel przez orkiestratora), czy trafienia 360x640 zostają jako wypis (zgodnie z dispatchem: tak, bo web ma ten sam CSS). Dopiero po (a)-(b) możliwy PASS.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Pomiar PRZED (D1)

Narzędzie: `tools/dom-harness/measure-text-length.mjs` (Playwright, Chromium HeadlessChrome/159, `/opt/pw-browsers`). Uruchamia PRAWDZIWY `src/main.ts` (bundle jak w `bootMain`), z atrapą Rust w Node (`text-length-backend.mjs`, dane z `wizardCatalog`, `render-session-full.json`, `diploList.fixture.mjs`). Język ustawiany przez odpowiedź `get_language_setting`. Okna: 1280x720 i 360x640. Na każdym ekranie każdy widoczny węzeł tekstowy: `outside-viewport`, `outside-element`, `outside-control`, `clipped-box` (scrollWidth/scrollHeight większe niż widoczny obszar przy overflow hidden/clip albo line-clamp), `ellipsis`, `hidden-text` (test trafienia: najwyżej położony element w środku fragmentu tekstu nie jest tym tekstem), `overlap`. Teksty w przewijanych kontenerach i w przewijanym dokumencie → typ `*-scrollable` (czytelne przez przewinięcie, nie liczone jako strata).

Liczba elementów z tekstem sprawdzonych na ekran (PL/EN, 1280x720 = 360x640):

| ekran | txt |
|---|---|
| start | 5 |
| wizard-intro (kreator, ekran intro) | 17 |
| wizard-1 (epoka) | 28 |
| wizard-2 (cywilizacja) | 28 |
| wizard-3 (ustawienia) | 103 |
| wizard-4 (podsumowanie) | 58 |
| game (widok gry po starcie) | 24 |
| diplomacy (lista dyplomacji, przycisk paska `data-act="diplo"`) | 72 |
| army (lista armii, przycisk paska `data-act="army"`) | 41 |

Razem 376 na kombinację, 1504 na 4 kombinacje (pl/en × 1280/360).

Trafienia (wszystkie 4 kombinacje, łącznie 693 wierszy w TSV): `outside-viewport-scrollable` 281, `hidden-text` 181, `overlap` 215, `outside-element` 10, `clipped-box` 6. Po odfiltrowaniu trafień scrollowalnych i kolizji elementów debugowych zostaje:

- 1280x720 (PL i EN, identycznie poza drobnymi różnicami tekstu): wizard-3 — 1 `hidden-text` (etykieta karty „Harappa” pod paskiem nawigacji przy przewinięciu 0; czytelna po przewinięciu, bez zrzutu w runs) i 1 `overlap` (ten sam obszar); game — 5 `hidden-text` i 2 `overlap`; diplomacy — 14 `hidden-text` i 14–15 `overlap`; army — 14 `hidden-text` i 7–8 `overlap`. Wszystkie te trafienia dotyczą elementów debugowego widoku `main.ts` (p, span, h2, button, li, i) leżących pod paskiem narzędzi mapy `.civ-map-toolbar` lub pod panelami; ŻADEN nie dotyczy elementu należącego do panelu (dl-*, al-*, sl-*, civ-newgame). Zrzut 03 pokazuje „Identyfika…” ucięte przez pasek.
- 360x640 (PL i EN): wizard-1 — 3 `clipped-box` i 3 `outside-element` (opisy epok w kartach, patrz F1), 4–5 `overlap` (nagłówek „← Menu główne” na tytule „THE GAME”, zrzut 01); wizard-3 — 14–15 `hidden-text`, 2 `outside-element`, 36–37 `overlap` (karty ustawień nachodzą na siebie, patrz F2, zrzut 04); diplomacy/army/game — `hidden-text` i `overlap` jak w 1280 plus większa liczba pozycji debugowych.

Mutacja (kontrola wykrywalności): na ekranie startowym w przycisk „Nowa gra” wstawiono celowo za długi, nie zawijany tekst i szerokość 90 px. Pomiar go zgłosił (`outside-element`, `hidden-text`). Harness: `--mutate`, EXIT 0.

## 2. Ustalenia (D2)

F1 — 360x640, kreator krok 1 („Epoka”): opisy w kartach epok (`.civ-newgame .ec .fl`, `-webkit-line-clamp:4`, `overflow:hidden`) są ucinane po czwartym wierszu. Utracona treść PL: „…Fundamenty imperium.” (ucięte po „Fundamenty..”), „…Rydwany, mury, wczesna dyplomacja.” (ucięte po „wczesna…”), „Start: cale Kamień + cały Braz juz zbadane.” (ucięte w karcie „Epoka Żelaza”, zrzut 01). EN analogicznie (zrzut 02). Trafienia: `clipped-box` 3, `outside-element` 3. Web: ta sama reguła CSS w `gra/src/ui/newGameFlow.ts:1015` (pin 86d510c66) i `:1020` (pin 9b019a7d8). Port: `src-tauri/frontend-v2/src/ui/newGameFlow.ts` (kopia REPIN, weryfikowana przez `verify-repin-ui3-copies`). Decyzja: D4 — tylko wypis, bez zmiany. Próba poprawki (usunięcie clampa, `display:block`) dała: 1280 PL 9 z 9 zrzutów pełnoekranowych BAJT W BAJT identycznych przed i po; 360 tekst pełny; ALE złamała zgodność z webem i weryfikację kopii (`check` → `verify-repin-ui3-copies` niezgodnych=3). Zmiana została cofnięta (`git checkout` tylko tego pliku); po cofnięciu `check` zielony.

F2 — 360x640, kreator krok 3 („Ustawienia”): etykiety („Rozmiar mapy”, „Liczba cywilizacji”, „Typ świata”, „Udział lądu na mapie”, „Trudność miast-państw”, „Barbarzyńcy” itd.) zasłonięte przez sąsiednie karty/strzałki (`hidden-text` 14–15); nakładanie wierszy (`overlap` 36–37); ostrzeżenia `p.v2-query-warning` w kolumnie szerokości ok. 81 px (`outside-element` 2). Układ kopii kreatora jest zweryfikowany jako identyczny z webem (bramki REPIN, zero różnic), więc to zachowanie webu na 360 px (wnioskowane z kopii, nie zmierzone w webie). Trafienia wypisane (D4), bez przebudowy.

F3 — 360x640, nagłówek kreatora: „← Menu główne” (przycisk `hdr-menu-back`) nachodzi na tytuł „THE GAME” (`overlap`), zrzut 01. Ten sam układ nagłówka. Wypis (D4).

F4 — 1280x720, kreator krok 3: karta „Harappa” (`div.cn`) przy przewinięciu 0 leży pod paskiem nawigacji (`div.nav`); po przewinięciu `.content` tekst jest czytelny. Nie strata treści; zapisane jako zależne od przewinięcia.

F5 — widok gry, lista dyplomacji i lista armii (1280 i 360, PL i EN): elementy debugowego widoku `main.ts` (wyświetlane bez stylów, tekst „Identyfikator sesji”, „Tura”, „Silnik zwrócił mapę…” itd.) są zasłonięte przez pasek `.civ-map-toolbar` i przez panele. Poza allowlistą (`main.ts`), a web nie ma tego widoku. Nie zmieniano.

Co z web: wynik pomiaru web NIE wykonany (BLOKADA 2). Dla kreatora identyczność CSS/DOM z webem wynika z weryfikacji kopii REPIN (sekcja Bramki). F1 potwierdzona grepem w obu pinach (86d510c66, 9b019a7d8); F2 i F3 w kopii REPIN, która jest zweryfikowana (zero różnic).

Zrzuty dla każdego typu trafienia (D2): `outside-element` i `clipped-box` — zrzut 01 (pełny, PL 360) i zrzut 02 (pełny, EN 360); `overlap` — zrzut 01 (nagłówek); `hidden-text` — zrzut 03 (pod paskiem, PL 1280) i zrzut 04 (kreator 3, PL 360); `outside-viewport-scrollable` — nie dołączono do runs (w scratchpadzie), typ czytelny przez przewinięcie. Limit 10 plików w runs zachowany (4 zrzuty).

Zrzut 01 — `10-zrzut-01-pl-360x640-kreator-1-pelny.png`: karty epok w PL, opisy ucięte („Fundamenty..”, „wczesna…”); nagłówek nakłada się na tytuł.

Zrzut 02 — `10-zrzut-02-en-360x640-kreator-1-pelny.png`: ten sam widok w EN.

Zrzut 03 — `10-zrzut-03-pl-1280x720-dyplomacja-tekst-pod-paskiem.png`: „Identyfika…” obcięte przez pasek narzędzi (tekst debugowy main.ts).

Zrzut 04 — `10-zrzut-04-pl-360x640-kreator-3-zakrycie.png`: wycinek kreatora ustawień, etykieta zasłonięta przez sąsiednią kartę.

Pełna tabela trafień: `10-operator-r1-trafienia.tsv` (kolumny: język, okno, ekran, typ, tekst, element, pudełko, px, liczba, pełny tekst (title/aria), prostokąt). W tabeli kolumna „pełny tekst” = czy element lub przodek ma title/aria-label.

## 3. Zmiany (D3)

Brak zmian w kodzie produktu. Powód: w 1280x720 (PL i EN) na zmierzonych ekranach nie ma utraty treści, którą byłoby można naprawić przez styl w allowliście; trafienia 1280 to debug widoku `main.ts` (poza allowlistą) i jedna zależna od przewinięcia kolizja pod paskiem. Trafienia 360x640 są opisane w F1–F3 i wg D4 zostają jako wypis. Zachowanie PL w 1280x720: bez zmian (zrzuty: pełne ekrany PL 1280 — identyczne przed i po próbie, bajt w bajt, 9 z 9).

EN: brak zmian w `locales/en` (nie znaleziono trafień wymagających skrócenia w 1280x720; nie wykonano pracy nad poz. 26).

## 4. Skrypt (D5)

`measure-text-length.mjs` (358 linii; zlecenie: ok. 200) — ręczny, nie CI. Plik nie jest `run-*.mjs`, więc `tools/check-dom-harness-ci.mjs` nie wymaga wyjątku w `tools/dom-harness-ci-exceptions.json` (sprawdzone: zielony, także test `check-dom-harness-ci.test.mjs`). Atrapa Rust: `text-length-backend.mjs` (64 linie). Komentarze i kod po angielsku (sprawdzone przez `check-new-code-en`: 0 trafień).

## 5. Bramki

Wszystkie w `src-tauri/frontend-v2` (npm ci zrobione w worktree; bez cargo — brak zmian Rust):

- `npm run typecheck` — EXIT 0.
- `npm run typecheck:harness` — EXIT 0.
- `npm run check` — EXIT 0 (po cofnięciu zmiany CSS; wcześniej EXIT 1 przez REPIN-UI3 SHA, co zdiagnozowano jako skutek tej zmiany i cofnięto).
- `npm run test:i18n` — EXIT 0.
- `npm run harness:i18n` — EXIT 0.
- `npm run harness:newgame` — EXIT 0.
- `npm run harness:mapa-duza` — EXIT 0.
- `node --test` wszystkich 78 plików `*.test.mjs` — 721 testów: 720 zaliczonych, 0 niezaliczonych, 1 pominięty (`measurement: one refresh on the largest map`, SKIP on demand, wg kodu testu), EXIT 0.
- Repin: `run-repin-ui2c.mjs --web-dir <git archive 9b019a7d8 gra/src gra/data>` — różnic 0, EXIT 0; `run-repin-ui3b.mjs` — różnic 0, EXIT 0; `run-repin-ui3d.mjs` — różnic 0, EXIT 0; `run-repin-ui3c.mjs --web-dir <WEB86U3>` (WEB86U3 = `repin-ui2-overlay.mjs --pin-dir <86d510c66> --web-dir <86d510c66> --web3-dir <9b019a7d8>`, niezgodnych=0) — różnic 0, EXIT 0.
- `git diff --check` — EXIT 0.
- `tools/check-dom-harness-ci.mjs` i `--test` — EXIT 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 17b3646007267fdb9bbc121783bb5c4e8c0f3370 --head HEAD` — EXIT 0, 0 trafień (422 dodanych linii w 2 plikach, sprawdzone po commicie).
- Pomiar: `measure-text-length.mjs --mutate` — EXIT 0, mutacja wykryta; PRZED = PO na 36 ekranach.

Katalogi pomocnicze (web pin) w scratchpadzie, nie w repo: `web-9b019a7d8`, `web-86d510c66`, `web-86-u3-composite`. Cargo nie uruchamiano, więc nie było prywatnego CARGO_TARGET_DIR do usunięcia.

## 6. Notatki

- Nie uruchomiono natywnej aplikacji Tauri (zgodnie z dispatchem); pomiar w przeglądarce z atrapą.
- `mainMenu.ts` (styl menu głównego) nie jest podłączony w `main.ts` — poza zakresem D1; ekran startowy zmierzony to widok `main.ts` (5 tekstów).
- Hot-seat / ekran drugiego fotela kreatora nie był w ścieżce pomiaru.
- Nie wykonano push, merge, PR, deployu; agenci nie uruchamiali reruna CI (D6: NIE WYKONANO).
