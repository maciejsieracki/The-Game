# 26-operator-r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza jawną listą wyjątków „stale” (pozycja 23); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Zakres bez zmian względem decyzji działu (DECYZJA-1, DECYZJA-2, DECYZJA-3 w dispatchu).

BAZA: HEAD gałęzi `claude-wip/d5-teksty-ui-b` przed rundą = `7662708d413eebf2e654ec928653485b2bfb731a` (FC r4). Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`. Pełny SHA commita tej rundy: pole `commit` wyniku. Ten plik jest w tym commicie, więc nie zawiera własnego SHA.

## Ustalenia Final Control r4 (25-final-control-r4.md) — odpowiedzi

**F1 (zarzut 8, sideListHud) — NAPRAWIONE.** W `11-inwentaryzacja-r4.tsv` wiersze `src/ui/sideListHud.css.ts` przestawione na stan PRZED (`git show 5c99618`): „w garnizonie” 122→121, „ufortyfikowana w polu” 123→122, „uśpiona” 124→123, „auto-eksploracja” 125→124. Sprawdzone: PRZED linie 121–124 zawierają te literały.

**F1a (dodatkowe, znalezione przy sprawdzeniu całego pliku) — NAPRAWIONE.** Porównanie wszystkich 584 wierszy inwentaryzacji z `5c99618` (klucz tekstu w linii wskazanej w wierszu):
- `src/ui/perfReport.ts:275` → 276 (plik niezmieniony w bazie i HEAD; literał „<div class=\"civ-perf-modal\" …” jest w linii 276);
- `src/ui/cityPanel/k05a-fundament.ts:135` → 134 (PRZED: `stockResourceLabel: (key) => dtoOwn…`, HEAD +1 po imporcie); w `miejsce_uzycia` dopisano „linia PRZED 134; HEAD :135”;
- `src/ui/entityCards/buildingAdapter.ts:198` → 197 (PRZED: `const stockResourceLabel = …rules.resourceLabels[k] ?? k`, HEAD +1); dopisano adnotację jak wyżej.
- `src/ui/empireDetailPanel.ts:62` — bez zmian (linia 62 w PRZED i w HEAD).
- Pozostałe 7 niedopasowań tekstowych to wiersze `newGameFlow.ts:2335–2340` (emoji zapisane jako escape `\u{…}` w pliku; numery linii zgodne) — bez zmian.
- 15 wierszy dotyczy plików nieobecnych w `5c99618` (nowe moduły); ich numery są w numeracji HEAD i nie da się ich porównać z PRZED.

**F2 (K6, trzy moduły bez przypadku harnessu) — NAPRAWIONE: dodano sceny i mutacje.**
- `i18n-panels-entry.ts`: 3 nowe sceny (na końcu tablicy `scenes`, żeby stan modułu `setK05aFromDto` i provider karty budynku nie wpływały na sceny wcześniejsze):
  - `stock-resource-k05a` — `k05a-fundament.ts` przez `setK05aFromDto` (PL „Brąz · Żelazo · Złoto (surowiec)”, EN „Bronze · Iron · Gold (resource)”);
  - `stock-resource-empire` — `empireDetailPanel.ts` przez `renderMassRecruitmentSection` (wycinek `<b>` z magazynem państwa; PL „2 Brąz · 1 Żelazo”, EN „2 Bronze · 1 Iron”);
  - `stock-resource-building-card` — `buildingAdapter.ts` przez `buildingAdapter` (wiersz „Koszt budowy”, PL „1 Brąz + 2 Żelazo — z magazynu państwa”, EN „1 Bronze + 2 Iron — from state storage”).
- `i18n-panels-catalog.ts`: w katalogu harnessu `labels.stockResourceLabels` = `{braz: 'Brąz', zelazo: 'Żelazo'}` (wartości jak w DTO; sekcja MOCK bez zmian poza tym kluczem). Potrzebne do sceny `stock-resource-empire`.
- `mutate-i18n-panels.mjs`: M18 (k05a, cofnięte `stockResourceText`), M19 (empireDetailPanel:62), M20 (buildingAdapter:197). Każda czerwona.
- Uwaga: wszystkie trzy moduły są nieosiągalne z `src/main.ts` (FC r4). Sceny dowodzą zachowania modułu w harnessie, nie widoku w aplikacji. Literalnie K6 jest spełnione; zakres widoków aplikacji nie rośnie.

**F3 (próba klasy a, zarzut 9) — NAPRAWIONE.**
- `24-proba-klasa-a-r4.tsv`, wiersz 16: linia 3981 → 3982 (HEAD 3982 = `{ id: 'rekruci', … }`).
- Wiersze 4 i 9 (`perfReport.ts`): uzasadnienie zmienione na „martwy kod” (import tylko z `portLevel0.ts` i `portHudEmpire.ts`, które nie mają importerów). Klasa pozostaje `a` (wzorzec: martwy kod nie jest rysowany).
- Podklasa `a-nieosiagalne-harness` (4 wiersze inwentaryzacji: `k05b-karty.ts:203, :620`; `k06b-kolejki.ts:439, :447`) jest zaliczana do klasy `a` i opisana tutaj: literał rysowany w funkcji, której łańcuch wywołań kończy się w delegacie bez implementacji produkcyjnej. Wszystkie 4 wiersze leżą w plikach nieosiągalnych z `src/main.ts`.

**F4 (K1, liczba 222 vs 203) — UZGODNIONE, bez zmiany danych.** `15-przeglad-dto-r3.tsv` pozostaje w stanie r3 (bez wersji r4). Blok A = dokładnie 203 wiersze (wiersze pliku 3–205) = 191 NIE ZBADANA (100 + 83 + 8) + 11 klasa a + 1 klasa b (`powerHudLabelPl`, ZAMKNIĘTE). Blok B = 13 wierszy, blok C = 3 wiersze. Wierszy danych łącznie 219; liczba 222 z poprzedniego opisu to 219 wierszy danych plus 3 znaczniki sekcji. Dopisano na końcu pliku wiersz `== UZGODNIENIE …` z tym rozliczeniem.

**Zarzuty bez zmian (zgodnie z ocenami FC):** zarzut 1 (zawężenie K1), zarzut 2 (etykiety magazynu), zarzut 3 w części kodowej, zarzut 4, zarzut 5, zarzut 6 (DECYZJA-2), zarzut 7.

## Zmiany w tej rundzie

- `dyspozycje/…/11-inwentaryzacja-r4.tsv`: 7 linii (F1: 4 wiersze; F1a: 3 wiersze).
- `dyspozycje/…/24-proba-klasa-a-r4.tsv`: wiersz 16 (linia), wiersze 4 i 9 (uzasadnienie).
- `dyspozycje/…/15-przeglad-dto-r3.tsv`: dopisany wiersz uzgodnienia (F4).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts`: 3 sceny i 5 importów (F2).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-catalog.ts`: etykiety magazynu w katalogu harnessu (F2).
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`: M18–M20 (F2).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: 3 nowe wpisy „stale” z uzasadnieniem (patrz K4 poniżej).
- `dyspozycje/…/26-operator-r5.md`: ten plik.

Nie dotykano: `src/` (kod produkcyjny), `locales/`, `gra/`, Rust, `WERSJE.md`, `tools/pin-manifest.json`, `tools/repin-*.json`, `tools/verify-repin-r4-exclusions.test.mjs` (D2, patrz niżej).

## Bramki (worktree po zmianach)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0 (`verify-repin-r4-exclusions`: wyłączeń=948, niezgodnych=0) |
| `npm run test:i18n` | rc 0 |
| `npm run harness:i18n` | PASS; scen 22 (było 19); wyjątki użyte 86 (stale 86, untranslated 0); PL→EN→PL zgodne we wszystkich scenach |
| `npm run harness:newgame` | rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0 |
| `node --test` (39 plików w src i tools) | 283/283 pass, fail 0 |
| `npm run harness:i18n:mutate` | 20/20 CZERWONE (M1–M20) |
| `git diff --check` | rc 0 |
| cargo | nie dotyczy (brak zmian w Rust); katalog `.target` nie powstał, nic do usunięcia |

Uwaga do czasu: bramki uruchamiano równolegle z innymi tematami na 4 rdzeniach; czasy nie są porównywalne (harness:i18n wall 2679 ms, CPU 1770 ms).

## Kryteria końca (stan po r5)

- K1: spełnione w zawężeniu DECYZJA-1 (blok A kompletny: 203 pola; 191 NIE ZBADANA jawnie wymienione; bloki B i C opisane). Pełny przegląd 191 pól: osobna pozycja I18N-TEKSTY-SILNIK (D5-43), nie w tym temacie.
- K2: spełnione (bez zmian w r5).
- K3: spełnione w zakresie kodu (etykiety magazynu tłumaczone po stronie UI); treść silnika poza zakresem (pozycja D5-43).
- K4: lista wyjątków „stale” = 86 (było 83 zaakceptowane w DECYZJI-2). Trzy nowe wpisy (sceny `stock-resource-*` z F2) mają reason i klasę pozycji 23, ale NIE są objęte DECYZJĄ-2. Wymagają akceptacji działu.
- K5: bramki zielone. Podniesienia licznika wyłączeń: bez nowych od r4 (948). Podniesienia allow/stale z klasą i uzasadnieniem: stale +3 (r5).
- K6: spełnione literalnie dla wszystkich zmienionych wywołań `stockResourceLabel`/`stockResourceText`: 7 scen z r2–r4 + 3 sceny r5, mutacje M8–M20 czerwone. Moduły z r5 nieosiągalne z `main.ts` (patrz F2).
- K7: NIE WYKONANO (push i CI wyłącznie przez dział).

## Decyzje, których operator nie rozstrzyga

1. **D1 (§9 pozycja 6a R-PROC-AUTOBOT.md): czy temat tekstów widocznych w UI jest wizualny/UX.** Jeśli tak, §9 wymaga zrzutu z żywego Chromium przez Playwright. Harness jsdom deklaruje „wygląd nie jest przedmiotem”, a Playwright nie jest w `node_modules` (FC r4). Brak takiego dowodu przy klasyfikacji „wizualny” oznacza FAIL. Zmiana klasyfikacji wymaga ECHO właściciela.
2. **D2 (allowlista dispatchu): `tools/verify-repin-r4-exclusions.test.mjs` jest poza allowlistą.** Zmiana 946→948 weszła w r4 (w HEAD) i jest jedyną zmianą poza allowlistą. Operator nie zmienia tego pliku w r5. Dział powinien zapisać rozszerzenie allowlisty w dispatchu (nie jest na liście natychmiastowych FAIL z §9).
3. **K4: akceptacja 86 wyjątków „stale” (pozycja 23).** DECYZJA-2 zaakceptowała 83; r5 dodaje 3 (sceny `stock-resource-k05a`, `stock-resource-empire`, `stock-resource-building-card`), każdy z uzasadnieniem.

## Uwagi procesowe

- Trailer commita: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` zgodnie z regułą atrybucji sesji. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`. Ta sama decyzja jak w r2–r4. Rozstrzyga orkiestrator.
- `dyspozycje/…/25-final-control-r4.md` jest nieśledzony w worktree (artefakt FC r4). Nie został dodany do commita; decyzja o jego włączeniu należy do orkiestratora.
- Worktree tematu nie został usunięty (zgodnie z dispatchem).

## Werdykt i następny krok

STATUS: DECISION_REQUIRED. Wszystkie defekty FC r4 (F1, F1a, F2, F3, F4) są naprawione i bramki są zielone. Otwarte są wyłącznie decyzje właściciela/działu: D1, D2, akceptacja K4 (86). Bez nich Final Control nie może zamknąć tematu.

NASTĘPNY KROK: decyzje D1, D2, K4 → Evaluator r5 → Final Control r5 (ostatnia runda). Jeśli FC r5 wystawi FAIL, status końcowy: LIMIT-5-EXCEEDED (bez dalszych rund). Integracja i deploy wymagają osobnej autoryzacji po READY_FOR_DEPLOY.

RUNDY: 5/5 (ostatnia). Ostatni werdykt: Final Control r4 = FAIL (F1–F4, K6). Decyzja wymagana: D1, D2, akceptacja K4 (86).
BLOKADY: K7 (CI na gałęzi, dział); D1 (klasyfikacja wizualna, właściciel); D2 (allowlista, dział); K1 pełny przegląd 191 pól (pozycja D5-43, poza tym tematem).
DEPLOY/PUSH: NIE WYKONANO
