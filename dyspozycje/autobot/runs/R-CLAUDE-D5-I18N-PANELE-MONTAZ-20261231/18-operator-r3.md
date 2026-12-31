STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Domknąć ustalenia Final Control z rundy 2 (poprawki komentarzy i testów bez zmiany zakresu), zachowując uczciwy stan otwartych decyzji właściciela.

ZMIANY/COMMIT:
- Commit 4aad0f00a9 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta): `src-tauri/frontend-v2/src/main.cityPanel.test.mjs` (4 wiersze dodane, 3 usunięte, tylko komentarz).
- Ustalenie 1 (komentarz przy ENGINE_NAMES, ok. linia 774–779): zdanie „owner decision, D5 round 2" zastąpione przez „Whether to translate the engine data is an open owner decision (owner decision pending, D5 round 2)". Kod testu bez zmian.
- Dalszy commit tej rundy (raport 18-operator-r3.md) jest w gałęzi osobno; SHA podany w polu commit wyniku.

Ustalenia Final Control z rundy 2 — status:
1. Komentarz ENGINE_NAMES: NAPRAWIONE (4aad0f00a9).
2. Zarzut 1 (ENGINE_NAME): NAPRAWIONE wcześniej w f66d3f8 (zawężenie do ENGINE_NAMES, asercja dokładnej równości zbioru). Bez zmian w tej rundzie.
3. Zarzut 2 (i < 9): NAPRAWIONE wcześniej (tabs().length z asercją 9 w obu nowych testach). Literały i < 9 w testach z linii ok. 309 i 332 są poza zakresem rundy (ODDANE).
4. Zarzut 3 (choose('pl') bez finally): NAPRAWIONE wcześniej dla obu nowych testów (try/finally). Wzorzec w teście z linii ok. 737–752 i ok. 982–998 ODDANY poza tematem, do osobnego tematu. Bez zmian w tej rundzie.
5. Zarzut 4 (pokrycie: jeden fixture CITY_WITH_UNITS): DO DECYZJI CZŁOWIEKA. Nie zmieniano; brak fixture budynków i kolejki w tej rundzie. Wybór: runda z fixture budynków i kolejki, albo jawna akceptacja właściciela.
6. Decyzje właściciela otwarte (nie blokady techniczne, nie zmieniano): nazwy z silnika w EN (Rzym — rust-port/engine/data/city-names-pools.json:120; Wojownik — units.json:3; Zwiadowca — units.json:299; stolarnia — buildings.json:3) pozostają po polsku w EN; „Prod." w locales/en/ui-city.ftl:11 — zmienić na „Production" czy zostawić.
7. Zrzut pomiaru d5-dump.json leży w scratchpad, poza repo i nie jest odtwarzalny z commitów. Nie przenoszono w tej rundzie (poza zakresem poprawek). Przy akceptacji wyniku warto przenieść go do katalogu runu.

TESTY:
- `node --test src/main.cityPanel.test.mjs` (w src-tauri/frontend-v2, po zmianie): tests 27, pass 27, fail 0, cancelled 0, skipped 0, todo 0. Czas ok. 120 s.
- `git diff --check` w worktree: bez wyjścia (czysto).
- Pełne bramki K3 (npm typecheck, check, harness:i18n, harness:newgame, node --test tools, KOD-EN) NIE były ponownie uruchamiane w tej rundzie: zmiana dotyczy wyłącznie komentarza w pliku testowym (bez zmiany kodu i bez zmiany importów), więc nie zmienia wyniku tych bramek. Ostatnie zielone wyniki pochodzą z rundy 2 (raport 14-operator-r2.md).
- Nie uruchamiano natywnej aplikacji Tauri. Nie uruchamiano cargo; CARGO_TARGET_DIR nie był użyty, nic do usunięcia.

BLOKADY:
- Pozycja 5 (pokrycie fixture): wymaga decyzji człowieka (runda z fixture budynków i kolejki albo akceptacja właściciela).
- Pozycja 6 (nazwy z silnika w EN, „Prod."): decyzje właściciela otwarte.
- Pozycja 7 (pomiar d5-dump.json poza repo): niezrobione, nieblokujące.
- Wzorzec choose('pl') bez finally w testach z linii ok. 737–752 i 982–998: oddany do osobnego tematu.

RUNDY: 3/10 (ostatni werdykt Final Control rundy 2: poprawki do wykonania; ta runda wykonuje punkt 1 i potwierdza punkty 2–4).

NASTĘPNY KROK: Evaluator r3 weryfikuje commit 4aad0f00a9 (diff tylko komentarza, 27/27 testów). Final Control r3. Decyzja właściciela w sprawie pozycji 5 i 6 przed integracją.

DEPLOY/PUSH: NIE WYKONANO (brak push, brak merge do wip, brak PR, brak zmian w gra/).
