STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Final Control rundy 2 — rozstrzygnięcie zarzutów 1–4 i pomiar kryteriów K1–K3 na stanie f66d3f8bb20fd92c5a96254f1c1e1c2c9be827c0 (gałąź claude-wip/d5-panel-miasta).
ZMIANY/COMMIT: brak zmian w kodzie w tej roli. Zakres diffu od bazy 45642ad8c9acbe0afa4d58f06ee129507a2dde03 do f66d3f8bb2: 4 pliki — 00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md (katalog runu) oraz src-tauri/frontend-v2/src/main.cityPanel.test.mjs (80 linii w trzech commitach). Zakres mieści się w allowliście (src-tauri/frontend-v2, locales, katalog runu). Merge-base z bazą = baza. `git diff --check` exit 0. Worktree przeglądowy f66d3f8 utworzony w scratchpadzie, po raporcie usunięty; npm ci wykonane tylko w tym worktree. Nie zmieniono gra/, nie pushowano, nie mergowano. Mutacja wykonana tymczasowo i cofnięta (git status czysty).
TESTY:
Tabela K1–K3 (pomiar na f66d3f8):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: pomiar PRZED panelu miasta EN i PL (liczby i lista tekstów) | zrzut z testu montażu d5-dump.json (scratchpad, 02:06, przed c2c3a57223): ponowne policzenie — EN 155 unikalnych, PL 157, wspólne 12 (‹ › × 4 2 Rzym Zwiadowca Wojownik stolarnia Prod. + title-warianty), EN z polskimi znakami 0. Zgodne z raportem operatora. Zrzut nie jest w repo i nie da się go odtworzyć z commitów bez uruchomienia testu montażu. | spełnione dla jednego fixture (CITY_WITH_UNITS, 9 zakładek); zakres → zarzut 4 |
| K1b: pomiar ZNACZNIKIEM (scena w i18n-dto-marker-entry.ts) | nie wykonano; dopisek rundy 2 dopuszcza zrzut DOM z testu montażu jako alternatywę | spełnione alternatywnie (dopisek r2) |
| K1c: spis zamontowanych paneli (plik:linia) | src/main.ts:34 (import createCityPanelHost), :365 (createCityPanelHost), :168 (createCityListPanel, cityListMount.ts), :167 (createDiploListPanel, diploListMount.ts), :161 komentarz „Other panels stay unmounted”; brak importów paneli imperium, pełnej dyplomacji i nauki w main.ts | spełnione |
| K2a: teksty frontendu przeniesione na klucze (PL dosłownie z weba) | w zrzucie EN brak polskich tekstów frontendu poza „Prod.”; „Prod.” to klucz k01a-fundament-prod, locales/en/ui-city.ftl:11 = „Prod.” (angielski skrót, ten sam zapis w PL). Nic do przeniesienia dla zmierzonego fixture | spełnione dla jednego fixture |
| K2b: teksty z silnika spisane plik:linia | rust-port/engine/data/city-names-pools.json:120 „Rzym”; civs.json:181 „Rzym”; units.json:3 „Wojownik”; units.json:299 „Zwiadowca”; buildings.json:3 „stolarnia” — wszystkie pięć odnalezione pod wskazanymi liniami | spełnione |
| K3a: test PL/EN | node --test src/main.cityPanel.test.mjs: tests 27, pass 27, fail 0 | spełnione |
| K3b: mutacja czerwieni | tymczasowo cityPanelSections.ts:234 `t('k07b-p1-szczegoly')` → literał 'Szczegóły': not ok 19 („the EN panel repeats no Polish text…”) i not ok 20 („a new language changes every text…”); pass 25, fail 2; plik przywrócony z kopii, git status czysty | spełnione |
| K3c: npm run typecheck | exit 0 | spełnione |
| K3d: npm run check | exit 0 | spełnione |
| K3e: npm run harness:i18n | exit 0, WYNIK: PASS | spełnione |
| K3f: npm run harness:newgame | exit 0; oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0 | spełnione |
| K3g: node --test tools/*.test.mjs tools/dom-harness/*.test.mjs | tests 280, pass 275, fail 0, skipped 5 | spełnione |
| K3h: KOD-EN (tools/i18n/check-new-code-en.test.mjs, z katalogu głównego repo) | tests 122, pass 122, fail 0 (pierwsze uruchomienie z katalogu frontend-v2 nie znalazło ścieżki — błąd mojego wywołania, nie wynik bramki) | spełnione |
| K3i: git diff --check | exit 0 | spełnione |
| dodatkowo: npm run test:i18n | exit 0, tests 7, pass 7 | spełnione |
| dodatkowo: cargo | nie uruchamiano — zakres nie zawiera plików Rust (4 pliki TS/md) | nie dotyczy |
Kryteria niemierzalne: brak. Nie uruchamiano npm run build/dev ani natywnej aplikacji Tauri (zgodnie z dispatchem).

Orzeczenia per zarzut:
1. ENGINE_NAME (main.cityPanel.test.mjs:774–781): NAPRAW (wykonane w f66d3f8). Wyjątek zawężony do listy ENGINE_NAMES ze źródłami plik:linia (zweryfikowane, patrz K2b), a test asertuje dokładną równość zbioru wspólnych nazw z listą. Pozostaje jedna wada: komentarz w linii ~775 mówi „stay Polish in EN until the data is translated (owner decision, D5 round 2)”, czyli przedstawia decyzję właściciela jako podjętą. Raport operatora (BLOKADA 1, NASTĘPNY KROK) i sam dispatch mówią, że to decyzja OTWARTA. Poprawka: zmienić „owner decision, D5 round 2” na „owner decision pending, D5 round 2”. Wada komentarza, nie testu.
2. Liczba zakładek `i < 9` (:787, :808 w starej wersji): NAPRAW (wykonane). Nowe testy używają tabCount = tabs().length z asercją równą 9 (linie 793–794 i 827–828), pętle `i < tabCount`. Poza zakresem tej rundy zostają literały `i < 9` w testach z :309 i :332 — nie zmienione w c2c3a57223 ani f66d3f8, nie dotyczą zarzutu.
3. choose('pl') bez try/finally (:787–793): NAPRAW (wykonane). Oba nowe testy mają try/finally z choose('pl') w finally (:797–811, :829–845). Uwaga poza zakresem: test „Space switches no army…” (:737–752, commit a68812db10b z 2026-12-24) oraz test z :982–998 nadal mają choose('pl') bez finally — wzorzec istniał wcześniej, nie został wprowadzony tą rundą: ODDAL dla tej rundy, do rozważenia w osobnym temacie.
4. Pokrycie pomiaru (jeden fixture CITY_WITH_UNITS, K1 częściowo): DO DECYZJI CZŁOWIEKA. Luka jest wprost wypisana przez operatora (BLOKADA 2) i nie jest ukryta. Wybór: runda 3 z fixture budynków i kolejki albo jawna akceptacja właściciela, że zmierzony zakres wystarcza do domknięcia tematu.

Ustalenia spoza zarzutów:
- Otwarte decyzje właściciela (nie blokada techniczna): nazwy z silnika w EN (Rzym, stolarnia, Wojownik, Zwiadowca) oraz „Prod.” w EN (locales/en/ui-city.ftl:11, czy zmienić na „Production”). Do decyzji człowieka, nie do kolejnej rundy.
- Zrzut d5-dump.json leży poza repo (scratchpad); K1 w obecnej formie nie jest odtwarzalny z commitów. Jeśli właściciel przyjmie wynik, dobrze byłoby przenieść pomiar do runu (np. jako plik JSON w katalogu runu).

BLOKADY: brak blokad technicznych. Otwarte: decyzje właściciela z pkt 4 i „Prod.”/nazwy silnika (patrz wyżej).
RUNDY: 2/10
NASTĘPNY KROK: Obrona naprawia komentarz w main.cityPanel.test.mjs (zarzut 1, zdanie o decyzji właściciela) — jedna zmiana w allowliście, bez zmian kodu testu. Następnie orkiestrator przekazuje pkt 4 i decyzje właściciela (nazwy silnika, „Prod.”). Runda 3 tylko jeśli właściciel zdecyduje o pełnym pomiarze.
DEPLOY/PUSH: NIE WYKONANO
