# 28-obrona-r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza pozycją 23 („stale”); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Ten raport odpowiada na zarzut 1 Evaluatora r5 (27-evaluator-r5.md) wraz z jego ośmioma notami. Baza kodu: commit 7b0a85c1ecab43e5f4d6373a6ff482dee160ca04.

ZMIANY/COMMIT:
- `runs/<ID>/28-obrona-r5.md` — nowy plik (ten raport).
- `runs/<ID>/11-inwentaryzacja-r4.tsv` — 3 wiersze tekstowe (k05a-fundament.ts:134, empireDetailPanel.ts:62, entityCards/buildingAdapter.ts:197). Pole uzasadnienia mówiło „brak sceny harnessu”, co było nieaktualne po r5 (F2). Zastąpione nazwami scen: `stock-resource-k05a`, `stock-resource-empire`, `stock-resource-building-card`. Klasy i liczby nie zmienione: a 488, a-nieosiagalne-harness 4, b 65, c 27; razem 584 wiersze danych.
- Kod `src/`, `tools/`, `locales/`, `gra/`, Rust — bez zmian w tej rundzie.
- Commit: pełny SHA jest w polu `commit` wyniku (ten plik nie zawiera własnego SHA).
- `27-evaluator-r5.md` zostaje nieśledzony; nie jest plikiem tej obrony i nie został dodany do commita.

TESTY:
- Kod nie zmienił się od 7b0a85c1e, więc bramki z 27-evaluator-r5.md (świeży worktree, ten sam kod) pozostają aktualnym dowodem: `npm run typecheck` rc 0; `npm run check` rc 0 (wyłączeń 948, niezgodnych 0); `npm run test:i18n` rc 0; `npm run harness:i18n` PASS, 22 sceny, wyjątki użyte 86 (stale 86, untranslated 0); `npm run harness:newgame` rc 0 (oczekiwane 124, known_bug 6, nieoczekiwane 0); `node --test` 283/283; `harness:i18n:mutate` 20/20 czerwone; `git diff --check` rc 0.
- Po zmianie TSV bramek nie powtarzałem. Sprawdzone: żaden plik w `src-tauri/frontend-v2/tools` ani `src` nie czyta `runs/` ani `11-inwentaryzacja-r4.tsv` (grep bez trafień). Zmiana jest tekstowa. `git diff --check` dla tej zmiany: rc 0. Liczba kolumn w zmienionych wierszach: 9, jak w reszcie pliku.
- Sprawdzenia obrony wykonane w tej rundzie:
  - osiągalność z `src/main.ts`: skrypt BFS po importach statycznych i dynamicznych (regex, poza repo: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r5/reach.mjs`): 76 plików osiągalnych; `ui/cityPanel/k05a-fundament.ts`, `ui/empireDetailPanel.ts`, `ui/entityCards/buildingAdapter.ts` — nieosiągalne;
  - rozkład klas inwentaryzacji: 488 a / 4 a-nieosiagalne-harness / 65 b / 27 c = 584;
  - `tools/dom-harness/i18n-panels.exceptions.json`: `stale` 86, `untranslated` 0;
  - obejrzane PNG (EN): `stock-resource-k05a-en.png` („Bronze · Iron · Gold (resource)”); `army-status-badges-en.png` („in garrisonfortified in the fieldasleepauto-exploring”); `diplomacy-placeholder-en.png` (EN, bez polskich napisów; czarny kwadrat 56×56 px w lewym górnym rogu, poza panelem).

BLOKADY:
- K7 (CI na gałęzi, push, rerun): NIE WYKONANO — wyłącznie dział.
- Konflikt trailera commita (nota 7): dispatch każe `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła atrybucji sesji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. DO DECYZJI CZŁOWIEKA.
- Pełny przegląd 191 z 203 pól DTO i zdarzeń silnika (`sidePanelEventTabs.ts`): poza tematem, pozycja D5-43.
- Pozycja 23 (86 wyjątków „stale”) i dowód PNG (DECYZJA-6): przekazane do Final Control r5 do samodzielnego obejrzenia.

RUNDY: 5/5 (ostatnia). Ten werdykt: Obrona r5. Jeśli Final Control r5 wystawi FAIL, status końcowy: LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Final Control r5 (ogląda PNG i powtarza co najmniej dwie sceny samodzielnie), potem integracja przez orkiestrator.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut stwierdza brak ustaleń FAIL do naprawy w kodzie tej rundy. Potwierdzam: w tej rundzie kod produkcyjny i harness nie zmieniły się (`git diff 7b0a85c1e -- src-tauri/frontend-v2/src src-tauri/frontend-v2/tools locales gra` po obronie: pusty). Odpowiedzi na noty 1–8:

1.1 PRZYJMUJĘ — nota trafna, bez zmiany kodu. Dowód: `army-status-badges-en.png` pokazuje „in garrisonfortified in the fieldasleepauto-exploring” (brak odstępów, brak CSS). Harness nie ładuje arkusza stylów (grep w `tools/dom-harness/*`: brak `<link>` i importu stylesheetu). Funkcja `armyStatusBadge` (`src/ui/sideListHud.css.ts:115–126`) nie ma wywołań produkcyjnych: grep daje tylko `tools/dom-harness/i18n-panels-entry.ts:331` i `tools/dom-harness/run-level1a.mjs:694`. Produkcyjna plakietka armii to `ARMY_STATUS_BADGE` w `src/ui/armyListHud.ts:29–33`, renderowana w CSS aplikacji. Odstępów z zrzutu nie należy oceniać jako wyglądu produkcyjnego.

1.2 PRZYJMUJĘ — nota trafna. Natywne tooltipy `title` nie są rysowane na zrzutach stron. Dowód tekstowy jest w DOM, nie na obrazie: np. `tools/dom-harness/i18n-panels-entry.ts:415–418` (`chip.title` w `k04b-stock.ts`). Bez zmiany kodu; nie twierdzę, że tooltip wygląda poprawnie.

1.3 PRZYJMUJĘ — wyjaśnienie zgodne z obrazem. `diplomacy-placeholder-en.png`: ciemny kwadrat 56×56 px w lewym górnym rogu, poza panelem Diplomacy (panel zaczyna się przy x≈838). Nie jest elementem UI aplikacji. Nie weryfikowałem DOM stage'a poza tymi obrazami.

1.4 PRZYJMUJĘ — potwierdzone skryptem `obrona-r5/reach.mjs` (76 plików osiągalnych z `src/main.ts`): `k05a-fundament.ts`, `empireDetailPanel.ts` i `entityCards/buildingAdapter.ts` są nieosiągalne. Scena harnessu dowodzi zachowania modułu, nie widoku w aplikacji; raport tak to opisuje. Ograniczenie skryptu: regex, nie kompilator TS; importy dynamiczne o zmiennej ścieżce nie są rozwiązywane. Dla tych trzech modułów nie zauważyłem takich importów.

1.5 PRZYJMUJĘ — nota trafna co do zachowania; kodu nie zmieniam. `k05a-fundament.ts:135`: `stockResourceText(key, { [key]: dtoOwn(...) ?? engRules.stockResourceLabel(key) })`. `k04-stock.ts` (`stockResourceText`): `const fromDto = stockLabels[key] ?? key;`. W PL dla wartości `undefined` wynik to teraz klucz, a przed zmianą (`k05a-fundament.ts:134` w `5c99618`) był `undefined`. Typ `stockResourceLabel(key: string): string` (`k05a-fundament.ts:70`) wyklucza `undefined` w kontrakcie, więc dla wartości z kontraktu PL pozostaje bajt w bajt. Zmiana wymagałaby poprawki helpera i ponownego przebiegu bramek w rundzie 5 bez wskazanego defektu. Ograniczenie: GOAL „bajt w bajt” nie jest spełniony literalnie dla wartości spoza typu.

1.6 PRZYJMUJĘ — zgodnie z dispatchem i DECYZJĄ-2/-5: pozycja 23 to 86 wyjątków `stale` (`i18n-panels.exceptions.json`, `stale.length` = 86; `untranslated` = 0); D5-43 to pełny przegląd pól DTO i zdarzeń silnika poza tematem; K7 NIE WYKONANO. Brak zmiany.

1.7 DO DECYZJI CZŁOWIEKA — trailer. Dispatch (sekcja „Commit”) podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Reguła atrybucji sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Historia tematu jest niejednolita: `2375a37bf` (r5 poprawki) i `ef01a2753` (obrona r4) mają wersję Haiku 5.5; `7662708d4` i `7b0a85c1e` (HEAD przed tą rundą) mają wersję dispatchu. Operator w `26-operator-r5.md` pisał, że użył wersji Haiku 5.5, co jest prawdziwe dla `2375a37bf`, ale nie dla `7b0a85c1e`. Ta obrona zapisuje commit z wersją sesji (zgodnie z regułą obowiązującą przy tworzeniu commita). Który trailer obowiązuje temat, rozstrzyga dział; wytwór tego nie rozstrzyga. Notę przyjmuję jako nieblokąjącą.

1.8 PRZYJMUJĘ — rozbieżność faktyczna. `dyspozycje/…/25-final-control-r4.md` jest śledzony w repo (`git ls-files` go wymienia; ostatnia zmiana w `7b0a85c1e`). Zapis w `26-operator-r5.md` „nieśledzony” był nieprawdziwy. Nie poprawiam pliku 26 (raport historyczny); korekta jest tutaj. Bez wpływu na kod.

## Uwaga dodatkowa (poza zarzutami)

- Trzy wiersze `11-inwentaryzacja-r4.tsv` (k05a-fundament.ts:134, empireDetailPanel.ts:62, buildingAdapter.ts:197) miały w uzasadnieniu „brak sceny harnessu; pokrycie: test jednostkowy…”, co było nieaktualne po F2 (r5). Poprawione tylko w tekście: nazwy scen r5 dopisane, pokrycie testem jednostkowym zostawione. Wartości klas bez zmian.
