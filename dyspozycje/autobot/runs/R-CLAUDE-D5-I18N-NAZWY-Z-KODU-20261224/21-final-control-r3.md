> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21 Final Control, runda 3 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (zgodnie z dispatchem; zmiany dotyczą tekstów widocznych dla gracza)
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (dispatch, GOAL).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 0f1b4a87bed6db420265f414d1f79b6790fc6476 (gałąź claude-wip/d5-nazwy-z-kodu), merge-base z bazą e7d23dacae672655e25ebf5355700eb9c9a2d12c potwierdzony. Zakres diffu: 62 pliki, wszystkie w allowliście (w tym B3). Brak zmian w gra/, src-tauri/src/ (Rust), .github/, WERSJE.md. `git diff --check` czysty. Świeży worktree FC i worktree bazy usunięte; ten raport zapisany w głównym checkoucie, niecommitowany.
TESTY: patrz tabela bramek poniżej.
BLOKADY: brak blokad integracji. Nie zmierzone przez FC: K1 w części listy kluczy (katalog raportów poza zakresem FC) oraz K6/B1 (zrzuty w Chromium) — patrz sekcja „Kryteria nie zmierzone”.
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora po decyzjach działu D1 i D2 (poniżej); bez nich integracja jest możliwa, ale decyzje muszą być zapisane w raporcie integracji.
DEPLOY/PUSH: NIE WYKONANO

## 1. Rozstrzygnięcie zarzutów (numer = numer zarzutu)

1. NAPRAW. EN `err-field-power-fields` (locales/en/ui-errors.ftl:4): „Field power: unit no. { $where } must have exactly three parts: attack, defence and total.” Pisownia brytyjska, bez „defense”. PL bez zmian. Zmienna `{ $where }` = numer jednostki (nr od 1), zgodnie z T10. Wynik sprawdzony w pliku i w teście K5 (PASS).
2a. NAPRAW. `boot-rust-unavailable-text`: PL locales/pl/session.ftl:8 „Uruchom aplikację desktopową. Tryb testowy nie zastępuje zwykłego startu.”, EN locales/en/session.ftl:6 „Run the desktop application. Test mode does not replace a normal start.”. Wywołanie src-tauri/frontend-v2/src/main.ts:125 bez zmian (K5 PASS).
2b. NAPRAW. `mlo-unknown-error`: PL „nieznany błąd (brak wartości błędu)”, EN „unknown error (no error value)”. Wywołanie src/ui/mapLoadingOverlay.ts:140 bez zmian. Wpis `pl/nazwa-z-kodu` w tools/i18n-web-divergence.json istnieje (web ma null/undefined).
2c. NAPRAW. `k06b-garnizon-brak-hooka-silnika`: PL „(silnik jeszcze tego nie obsługuje)”, EN „(the engine does not support this yet)”; `k09a-tabs-podzial-pracy-niedostepny-brak`: PL „Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).”, EN „Labour split unavailable (the engine does not support this yet).”. Oba wpisy `pl/nazwa-z-kodu` w rejestrze istnieją. Wywołania w src/ui/cityPanel/k06b-garnizon.ts:133 i k09a-tabs.ts:101 bez zmian.
2d. NAPRAW. tools/i18n-nazwy-z-kodu-lib.mjs:13 — `word` obejmuje Rust, serde, DTO, CreateSession, NOT_IMPLEMENTED, Tauri, MOCK, null, undefined, hook\w*. Odstępstwo `hook\w*` od `hook` uzasadnione (PL „hooka” nie łapie się na `\bhook\b`); asercje w tools/i18n-nazwy-z-kodu.test.mjs:66–69 zgodne z kodem. Pomiar: test K2 na bazie e7d23da CZERWONY (`pl:ng-loading: word`, `pl:ng-civ-none: camel`, itd.), na HEAD ZIELONY.
3. NAPRAW. Komunikaty `message` kontrolerów (fieldPower.ts, saveLoad.ts, foundFirstCity.ts) są po angielsku; w kodzie niekomentarzowym nie ma już polskiego tekstu (sprawdzone grepem po znakach diakrytycznych i po typowych polskich słowach). Gracz widzi tekst z locales, nie `message`: ścieżki `errorMessage(error, t)` → `textKey` są w src/ui/hexInfoPanel.ts:159, src/ui/foundFirstCityPanel.ts:106, src/ui/saveLoadPanel.ts:70 i :82. Nie sprawdzałem numerów linii w odpowiedzi co do linii; treść zgodna. Odwołanie „patrz DECYZJE (a)” w odpowiedzi nie jest częścią materiału, który otrzymałem; nie jest potrzebne, bo rozstrzyga je dispatch („Nowy kod i komentarze po angielsku”).

## 2. Kryteria końca (K1–K7) i dopiski (B1–B3, T1–T10)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: wszystkie klucze z listy zmienione w PL i EN albo wyłączone z powodem; tabela przed/po | `node` porównanie locales/{pl,en} HEAD vs e7d23da: 156 zmienionych kluczy w PL, 156 w EN, ten sam zbiór; 0 dodanych, 0 usuniętych; parytet kluczy pl/en bez zmian względem bazy; zestawy zmiennych `$x` zmienionych kluczy bez zmian. Lista 102 kluczy + 10 fałszywych trafień i tabela 10b-k1 leżą w katalogu raportów, którego FC nie czyta. | NIEZMIERZONE w części „każdy klucz z listy” (patrz sekcja 3). Część zmierzona: spełniona. |
| K2: strażnik camelCase/snake/UPPER/plik/backtick/funkcja(); krótka lista wyjątków z powodem; wyjątek bez trafienia czerwieni; czerwony na bazie | `node --test tools/i18n-nazwy-z-kodu.test.mjs` na HEAD: 3/3 testów ok (pięć wyjątków w tools/i18n-nazwy-z-kodu.exceptions.json, każdy z powodem ≥30 znaków). Na bazie e7d23da z nowym testem: test „values contain no code names” CZERWONY z trafieniami. | SPEŁNIONE |
| K3: odstępstwa w i18n-web-divergence.json jako osobny rodzaj z powodem; SHA weba bez zmian; porównania ścisłe; rozszerzenie nie osłabia | Rodzaj `nazwa-z-kodu`: 90 wpisów (90 unikalnych klucz+język), każdy z powodem odsyłającym do decyzji właściciela 2026-12-23 (poz. 44). Rodzaj `plural`: 52 jak w bazie; 2 wpisy zmienione (dodane „handelBrutto” do changedWords, patrz N2). `npm run check` (verify-pin-copies, verify-repin-ui2/ui3/r4, verify-port-completeness): exit 0. | SPEŁNIONE z uwagą N2 |
| K4: harness:newgame i surowe repin (ui2c, ui3b, ui3c, ui3d) bez nieopisanych różnic: liczby jak na bazie albo jawne wpisy | harness:newgame HEAD: EXIT 0, nieoczekiwane=0, nieaktualne=0; baza: EXIT 0. Kategorie oczekiwanych: baza 139, HEAD 141 (NOT_IMPLEMENTED_DISABLED 46→17, RUST_START_STEP 60→48, NAZWY_Z_KODU_WARIANT_B 0→43), wszystkie jawne wpisy. Repin ui2c: baza 560 różnic, HEAD 557 (–3 w grupie „panel”, efekt normalizacji `{" "}` w run-repin-ui2c.mjs przez k4DomText). Repin ui3b: 37 = 37, PIX różnych 6 = 6; HEAD dodaje 3 jawne rozbieżności PIX (siege 360×640, smpl-prebattle-bitwa-z-murem, wpis pl/nazwa-z-kodu). Repin ui3c (referencja z repin-ui2-overlay.mjs): baza 40 różnic, HEAD 0 (mechanizm odstępstw, wartość webValue po dopasowaniu wartości). Repin ui3d: 0 = 0. | SPEŁNIONE z uwagami N3, N4 |
| K5: test pełnych tekstów dla ≥15 kluczy z różnych rodzin, PL i EN, przez @fluent/bundle | tools/i18n-nazwy-z-kodu-tekst.test.mjs: 39 przypadków (sesja, nowa gra, miasto, handel, praca, porządek, garnizon, zasoby, silnik, błędy, interfejs), każdy PL i EN przez FluentBundle; test zielony. | SPEŁNIONE |
| K6: dowód wizualny w Chromium, ≥3 ekrany przed/po, 1280×720 i 360×640, tekst w ramce | FC nie wykonał zrzutów trzech ekranów (start, panel handlu, panel porządku) przed/po. Pomiar pośredni: harness ui2c/ui3b/ui3c/ui3d w Chromium (PIX) na portach — różnice tekstowe wyjaśnione, bez rozbieżności układu niewyjaśnionej. | NIEZMIERZONE (patrz sekcja 3, D2) |
| K7: CI po pushu | Poza zakresem FC (dispatch: NIE WYKONANO; nie jest powodem BLOCK ani DECISION_REQUIRED). | NIE WYKONANO (poza zakresem) |
| B1: zrzuty przed/po (= K6) | Jak K6. Dopisek działu: brakujące zrzuty nie są blokadą. | NIEZMIERZONE (D2) |
| B2: ui3c +4 → 0; ui3b +3 PNG z jawną listą scen i testem na nieaktualny wpis | ui3c: 40 → 0 (sekcja K4). ui3b: lista jawna w tools/dom-harness/pix-text-divergence.mjs (3 sceny), test pix-text-divergence.test.mjs zielony w pełnym zestawie 480/480. | SPEŁNIONE |
| B3: allowlista rozszerzona o pliki rundy 1 i $where w fieldPower.ts | Wszystkie 62 pliki diffu w rozszerzonej allowliście (locales, controller/*, rendering/visibleMapSvg.ts, tools/native-harness, i18n-visible-text.allow.json, tools/dom-harness, manifesty repin-ui3 z uzasadnieniem zmiany src). Brak plików spoza allowlisty. | SPEŁNIONE (uwaga N1 o zawartości visibleMapSvg.ts) |
| T1 create-unconfirmed-text/title | PL „Nie wiadomo, czy gra powstała. Nie próbowano ponownie. { $message }”; title bez kropki. EN analogicznie. | SPEŁNIONE |
| T2 ng-loading, ng-create-session, start-catalog-read, start-opening-wizard, ng-unsupported-note, ng-hotseat-unavailable, ng-sum-no-preview, session-title | Wszystkie brzmienia zgodne z dopiskiem (odczyt locales/pl i locales/en). | SPEŁNIONE |
| T3 session-render-info, error-stale-render | Zgodnie z dopiskiem (PL i EN; test K5 dla session-render-info). | SPEŁNIONE |
| T4 „Procent równowagi” / „Utrzymanie = procent równowagi × pieniądz miasta” w rodzinach k04c-zamoznosc-* i k08d-wealth-* | k04c-zamoznosc-rownowaga-w, k08d-wealth-rownowaga-w: „Procent równowagi”/„Equilibrium rate”; utrzymanie i wzory zmienione. | SPEŁNIONE |
| T5 EN „gross trade” w kcs-/k08d-handel-stratakorupcji | „Corruption loss = gross trade × …” w obu kluczach; zero wystąpień „trade gross” w EN. | SPEŁNIONE |
| T6 sld-idb-warning | PL/EN zgodnie z dopiskiem; exact-match w teście K5. | SPEŁNIONE |
| T7 kcs-potencjal-szare-zloze-widoczne bez powtórzenia | PL „…wymagają zapasu w magazynie państwa; stamtąd pochodzi też koszt budowy.”; EN „…state storage; the construction cost also comes from there.” | SPEŁNIONE |
| T8 „+=” zniknęło z tekstów | `grep -c '+='` w locales/pl i locales/en: 0 wystąpień. „Skarbiec rośnie o: Σ pieniądz netto miast − wydatki”; „postęp rośnie o część na budynki”. | SPEŁNIONE |
| T9 religia z „Porządkiem:”, „Grupy budynków w kolejności:”, „(starsza wersja silnika?)”, „Handel brutto = Σ …” | Zgodnie z dopiskiem (testy K5 i odczyt). | SPEŁNIONE |
| T10 zmienne z nazwami z kodu (err-field-power-*) | `{ $where }` w err-field-power-* = numer jednostki; ścieżka `units[i].power` tylko w `message` (logu). Pełna lista zmiennych wskazanych przez Operatora nie jest sprawdzona (raport poza zakresem FC). | SPEŁNIONE w zakresie err-field-power-*; lista zmiennych NIEZMIERZONA |
| Q4 (rozstrzygnięcie działu, runda 2) | err-field-power-finite: „wartość siły jednostki nr N musi być skończoną liczbą”; EN „a power value of unit no. N must be a finite number”. | SPEŁNIONE (EN: „Field power: a power value of unit no. { $where } must be a finite number, got { $value }.”) |

Bramki (uruchomione przez FC na świeżym worktree 0f1b4a87):
- `npm ci` w src-tauri/frontend-v2: OK.
- `node --test` wszystkich 58 plików *.test.mjs (src i tools): 480/480 pass, 0 fail.
- `npm run check`: exit 0.
- `npm run harness:i18n`: WYNIK PASS, exit 0.
- `npm run typecheck`: exit 0. `npm run typecheck:harness`: exit 0.
- `npm run harness:i18n:mutate`: exit 0 (mutacje czerwone, zgodnie z oczekiwaniem).
- `npm run harness:newgame` (Chromium 159 z /usr/bin/google-chrome, Playwright 1.63.0): exit 0.
- `npm run harness:mapa-duza`: exit 0 (WYNIK, 1062 kliknięć, 0 niezgodności).
- Repin ui2c/ui3b/ui3c/ui3d: patrz K4.
- Nie uruchomiono: cargo i natywna aplikacja Tauri (zakazane przez dispatch).

## 3. Kryteria nie zmierzone przez FC (z powodem)

- K1, część „każdy klucz z listy”: lista 102 kluczy + 10 fałszywych trafień jest w runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/10b-k4-tabela-r1.md, a tabela przed/po w bieżącym katalogu raportów. Instrukcja zlecenia FC zabrania czytania katalogu raportów, więc członkości listy nie sprawdzono. Zmierzono: zbiór 156 zmienionych kluczy jest identyczny w PL i EN, nic nie dodano ani nie usunięto, zestawy zmiennych bez zmian. Pełne domknięcie K1 wymaga przeglądu listy przez dział lub zgody na odczyt katalogu.
- K6 / B1: zrzuty ekranów (start gry, panel handlu miasta, panel porządku) przed i po w Chromium w 1280×720 i 360×640 nie zostały wykonane przez FC. Dopisek działu B1 uznaje brak zrzutów za niebłokujący. Zobacz D2.
- K7: CI po pushu, poza zakresem FC.

## 4. Ustalenia (notes, nie blokują integracji)

N1 (nit, DO DECYZJI DZIAŁU, D1). src-tauri/frontend-v2/src/rendering/visibleMapSvg.ts:23 — `aria-label` jest na sztywno po polsku: `Mapa ${w} × ${h}, generacja sesji ${g}`; test src/rendering/visibleMapSvg.test.mjs asertuje ten tekst. Zmiana tego zdania w tym temacie zastąpiła w etykiecie nazwę z kodu („sessionGeneration”) polskimi słowami, ale pozostała część jest nadal twardo polska także w wersji EN (czytnik ekranu w EN czyta polski tekst). Łata pre-existing (w bazie też była twarda „Mapa”). Poprawka wymaga nowego klucza locales (poza listą 10b-k4), więc decyzja działu: (a) nowy klucz w PL i EN, albo (b) zostawić jako znany dług i odnotować w raporcie integracji.

N2 (nit, K3). tools/i18n-web-divergence.json: wpisy pl/plural `kcs-trasy-handlowe-z-budynkiem` i `k08d-handel-trasy-handlowe-z-budynkiem` mają w changedWords także „handelBrutto” i w powodzie opis zmiany nazwy z kodu. Rozbieżność nazwy z kodu nie ma więc osobnego wpisu rodzaju `nazwa-z-kodu`, co osłabia separację rodzajów wymaganą przez K3. Poprawka: osobny wpis `nazwa-z-kodu` dla tych dwóch kluczy (PL), a wpisy plural zostają tylko z odmianą. Nie blokuje.

N3 (K4). run-repin-ui2c.mjs: 560 → 557 różnic w grupie „panel” dzięki k4DomText (normalizacja `{" "}` w porcie). To zmiana komparatora, nie wpis w pliku oczekiwanych różnic; zgodna z B2. Zaakceptowana; dział powinien to zobaczyć w raporcie integracji.

N4 (K4). run-repin-ui3c: 40 → 0 różnic przez mechanizm odstępstw (webValue podstawiane tylko dla zadeklarowanych par dopasowanych po wartości). Mechanizm ścisły dla reszty; zaakceptowany.

N5 (proces). Odpowiedź 3 odwołuje się do „DECYZJE (a)”, którego nie było w materiale FC. Rozstrzygnięcie wynika z dispatchu; nie wpływa na werdykt.

## 5. Ocena zarzutów (podsumowanie)

- 1: NAPRAW. 2a: NAPRAW. 2b: NAPRAW. 2c: NAPRAW. 2d: NAPRAW (odstępstwo `hook\w*` uzasadnione). 3: NAPRAW.
- Nowe ustalenia FC: N1 (DO DECYZJI DZIAŁU), N2 (nit, poprawka opcjonalna).

## 6. Decyzje do podjęcia przez człowieka (D1, D2)

- D1 (N1): aria-label `visibleMapSvg.ts:23` — nowy klucz locales (wykracza poza listę 10b-k4) czy znany dług odnotowany w raporcie integracji.
- D2 (K6 / B1): dopisek działu zwalnia z zrzutów ekranów. Uwaga: CLAUDE.md i R-PROC-AUTOBOT §9 wymagają realnej weryfikacji w przeglądarce dla tematów wizualnych. Dział powinien potwierdzić, że dopisek B1 zastępuje ten wymóg dla tego tematu, albo zlecić zrzuty przed integracją.

## 7. Werdykt

PASS-WITH-NOTES. defenseNeeded=false: wszystkie sześć zarzutów zamknięte w kodzie i zweryfikowane; K2, K3 (strukturalnie), K4, K5 i B2/B3 spełnione; testy i harnessy zielone. Notatki N1–N5 nie wymagają poprawki przed integracją; D1 i D2 wymagają decyzji działu.
