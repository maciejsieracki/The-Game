STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Naprawić ustalenia Final Control z rundy 3 (pkt 1–4) bez zmiany zakresu: pkt 1 i 4 jako jawne decyzje właściciela, pkt 2 i 3 wykonane z dowodem.

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta. Bez push, bez merge, bez PR, bez zmian w gra/. Worktree nie usunięty.
- Commit tej rundy (SHA w polu `commit` wyniku), `git add` konkretnych plików:
  - `locales/en/ui-city.ftl:62` — `k01b-r-prod = Output:` (było `Prod.:`, identyczne z PL `locales/pl/ui-city.ftl:62`). Wartość „Output:” to propozycja tego tematu; właściciel może wybrać inną.
  - `src-tauri/frontend-v2/src/main.cityPanel.test.mjs` — (a) nowy test `dump: the open city panel texts per tab in PL and EN, to D5_DUMP_FILE` (pomijany bez zmiennej `D5_DUMP_FILE`), zapisuje teksty panelu per zakładka w PL i EN do pliku; (b) notatka o zakresie stanu (SCOPE NOTE) nad `ENGINE_NAMES`, z opisem, że `k01b-r-prod` nie jest w fixture; (c) komentarz do testu zrzutu ze wskazaniem komendy w tym raporcie.
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/21-sprawdz-en-pl.py` — skrypt sprawdzający klucze EN o wartości identycznej z PL i EN z polskimi znakami.
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/23-d5-dump-K1-PO.json` — zrzut PO (odtworzony komendą z testu, patrz niżej).
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/22-operator-r4.md` — ten raport.
- Nie dodano i nie zmieniono: `15-evaluator-r2.md` i `16-obrona-r2.md` (nieśledzone z wcześniejszych rund, poza zakresem tej rundy), `19-d5-dump-K1-PRZED.json` (już w gałęzi), kod paneli `src/ui/cityPanel/*`, `tools/`, `WERSJE.md`.

ODPOWIEDZI NA USTALENIA FINAL CONTROL (runda 3):

1. DO DECYZJI CZŁOWIEKA (bez zmiany kodu). Nazwy z danych silnika (Rzym, Wojownik, Zwiadowca, stolarnia) zostają po polsku w EN. Test `main.cityPanel.test.mjs` (ENGINE_NAMES) wiąże zbiór wyjątków z plik:linia. Decyzja, czy tłumaczyć dane silnika, należy do właściciela. Patrz BLOKADA 1.

2. NAPRAWIONE. Residuum `k01b-r-prod` (locales/en/ui-city.ftl:62, renderowane w src/ui/cityPanel/k01b-r.ts:301) ma teraz wartość EN `Output:`. Sprawdzenie, że żaden klucz EN nie ma wartości PL: `python3 dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/21-sprawdz-en-pl.py <worktree>/locales`:
   - klucze EN 5117, PL 4755, wspólne 4755;
   - EN z polskimi znakami: 0;
   - EN == PL (identyczna wartość): 77 wpisów. Ich wartości to słowa identyczne w obu językach lub anglojęzyczne skróty (np. `HP`, `ETA`, `Limit`, `Auto`, `Ranking`, `Menu`, `Partner:`, `Zoom`, `Civpedia`, `Top 3`, `THE GAME`) albo klucze wieloliniowe (skrypt bierze tylko pierwszą linię, np. `{ $count } { $countNum ->`). Żaden nie jest polskim zdaniem. Jedyny prawdziwy przypadek, `k01b-r-prod` (`Prod.:`), został naprawiony.
   - Przed poprawką `k01b-r-prod = Prod.:` był w tej liście; po poprawce nie ma w EN żadnego `Prod.`. Grep `Prod\.` w `locales/en` i `src-tauri/frontend-v2/src` (bez testów) nie daje już trafienia w wartości EN.
   - UWAGA (BLOKADA 3): test PL/EN nie widzi `k01b-r-prod`, bo ten klucz jest renderowany tylko przy budynku-konwerterze, którego fixture CITY_WITH_UNITS nie ma. Nie ma więc dowodu testowego na tę wartość. Dowodem jest tylko przegląd pliku i skryptu.

3. NAPRAWIONE. Zrzut K1 PRZED jest w runie (`19-d5-dump-K1-PRZED.json`). Dopisany jest sposób jego odtworzenia (komenda poniżej) i zrzut PO (`23-d5-dump-K1-PO.json`), zrobiony tą samą komendą na tym commicie.

   KOMENDA ODTWARZAJĄCA ZRZUT (z katalogu `src-tauri/frontend-v2` w worktree; ścieżka pliku wyjściowego absolutna):
   `D5_DUMP_FILE=<worktree>/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/23-d5-dump-K1-PO.json node --test --test-name-pattern="dump:" src/main.cityPanel.test.mjs`
   Wynik: `tests 1, pass 1`. Plik ma klucze `pl` i `en`, każdy lista 9 wpisów `{ tab, texts }`.

   Porównanie PRZED/PO (ten sam fixture CITY_WITH_UNITS, 9 zakładek w każdym języku):
   - PRZED: PL unikalnych tekstów 157, EN 155, część wspólna 12 (`2`, `4`, `×`, `‹`, `›`, `Prod.`, `Rzym`, `Wojownik`, `Zwiadowca`, `stolarnia`, `title: Wojownik · 22/22 HP`, `title: Zwiadowca · 10/10 HP`).
   - PO: PL 157, EN 154, część wspólna 11 (bez `Prod.`). Jedyna różnica w zrzucie (sprawdzona licznikiem): EN `Prod.` 9 wystąpień → `Production` 9 wystąpień; PL bez zmian (0 różnic). Pozostałe 11 to cyfry, znaki i nazwy z silnika (pkt 1 i BLOKADA 1).

4. PRZYJĘTE JAKO NOTATKA O ZAKRESIE (decyzja właściciela o zgodzie na zakres). Pomiar i testy dotyczą JEDNEGO stanu miasta: fixture CITY_WITH_UNITS (`src-tauri/frontend-v2/src/cityPanel.fixture.mjs:11`, dane `src/gpu3d/testdata/city-panel.json`), 9 zakładek, otwarta karta garnizonu. Brak budynków-konwerterów i kolejki produkcji. Ta notatka jest w tym raporcie (BLOKADA 2) i w komentarzu testu (SCOPE NOTE nad `ENGINE_NAMES`). Nowego fixture nie dodawano. Wybór między kolejną rundą z fixture a akceptacją zakresu należy do właściciela.

TESTY (w `src-tauri/frontend-v2`, po zmianach, wszystko zielone):
- `npm run typecheck`: exit 0.
- `npm run check`: exit 0.
- `npm run test:i18n`: exit 0.
- `npm run harness:i18n`: exit 0.
- `npm run harness:newgame`: exit 0, run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- `node --test src/main.cityPanel.test.mjs`: tests 28, pass 27, fail 0, skipped 1 (skipped = test `dump:`, bez `D5_DUMP_FILE`). W rundzie 3 było 27/27, bo nie było testu zrzutu.
- `node --test --test-name-pattern="dump:"` z `D5_DUMP_FILE`: pass 1 (zrzut PO).
- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs`: tests 280, pass 275, fail 0, skipped 5.
- KOD-EN (`tools/i18n/check-new-code-en.test.mjs`, z `tools/i18n`): pass 122, fail 0.
- `git diff --check`: exit 0.
- Mutacja czerwieni (tymczasowa, przywrócona, `git diff --stat` na pliku pusty): w `src/controller/cityPanelSections.ts:234` literał `t('k07b-p1-szczegoly')` zamieniony na `'ℹ Szczegóły'`. Test `the EN panel repeats no Polish text of the frontend, in every tab` → `not ok`, `Szczegóły` w wyjściu 18 razy; `# fail 1`.
- Nie uruchamiano natywnej aplikacji Tauri, `npm run build`/`dev`, cargo (zmiany tylko w tekście FTL, w teście JS i w runie). `CARGO_TARGET_DIR` nie był użyty, nic do usunięcia.

BLOKADY:
1. (pkt 1) Nazwy z danych silnika zostają po polsku w EN: Rzym (`rust-port/engine/data/city-names-pools.json:120`, także `civs.json:181`), Wojownik (`rust-port/engine/data/units.json:3`, title `· 22/22 HP`), Zwiadowca (`rust-port/engine/data/units.json:299`, title `· 10/10 HP`), stolarnia (`rust-port/engine/data/buildings.json:3`). Dane silnika są poza allowlistą tego tematu. Decyzja właściciela: tłumaczyć dane silnika czy zostawić. Cel „EN bez polskiego tekstu” dla tych czterech nazw NIE jest zamknięty.
2. (pkt 4) Zakres pomiaru: jeden stan miasta (CITY_WITH_UNITS), bez budynków-konwerterów i kolejki produkcji. Decyzja właściciela: kolejna runda z fixture (`src-tauri/frontend-v2/src/cityPanel.fixture.mjs`, dane z `src/gpu3d/testdata/city-panel.json`) albo jawna akceptacja zakresu jednego stanu.
3. (pkt 2, nowy) Klucz `k01b-r-prod` (EN `Output:`, PL `Prod.:`; k01b-r.ts:301) nie jest pokryty testem, bo nie występuje w fixture CITY_WITH_UNITS. Wartość EN jest sprawdzona przeglądem i skryptem, nie testem. Właściciel powinien zaakceptować wartość `Output:` albo wskazać inną.
4. Wartość EN `Output:` (pkt 2) to propozycja tego tematu. Właściciel może zmienić ją na inną.
5. Pomiar znacznikiem (`tools/dom-harness/i18n-dto-marker-entry.ts`) nie wykonany; pomiar to zrzut DOM z testu montażu.
6. Zakres K1 dla innych paneli (imperium, dyplomacja, nauka): spis zamontowanych paneli (plik:linia) z rundy 2 (main.ts:34, :161, :167, :168, :311, :319, :365) nie został tu poszerzony. Pozostaje otwarte.
7. Wizualna weryfikacja nowej wartości `Production` w zakładce produkcji EN (ewentualne przesunięcie układu) nie była wykonana w przeglądarce ani w natywnej aplikacji (zgodnie z dispatchem).

RUNDY: 4/10 (runda 4 wykonuje pkt 2 i 3, pkt 1 i 4 jako decyzje właściciela; limit nie osiągnięty).

NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza commit, komendę zrzutu, skrypt `21-sprawdz-en-pl.py` i mutację. Final Control zamyka pkt 1, 2, 4 jako decyzje właściciela (BLOKADY 1–4). Orkiestrator integruje tylko po decyzji właściciela. Ta runda nie integruje, nie pushuje, nie tworzy PR i nie merguje.

DEPLOY/PUSH: NIE WYKONANO
