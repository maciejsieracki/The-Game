# 25-final-control-r4 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: FAIL
DOMAIN: INFRA (wg dispatchu)
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst bajt w bajt taki jak przed zmianą.
STAN BADANY: 7662708d413eebf2e654ec928653485b2bfb731a (claude-wip/d5-teksty-ui-b). Baza 5c99618085850e45c80cb586928b6dd54aaa44e0 = merge-base.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Diff względem bazy: 49 plików. Poza allowlistą 1 plik: `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs` (jedna asercja 946→948). Brak zmian w `gra/`, Rust, `WERSJE.md`. `git diff --check` rc=0. Worktree FC `fc-18N-TEKSTY-UI-B-20261223-r4` usunięty na końcu.
RUNDY: 4/5 (Final Control r4). Następna runda: 5/5, ostatnia.

## Zakres odczytu
- Odczytano: `00-dispatch.md` (git show), artefakty z runs/: `11-inwentaryzacja-r4.tsv`, `15-przeglad-dto-r3.tsv`, `24-proba-klasa-a-r4.tsv`.
- Nie odczytano raportów narracyjnych `.md` (operator, ewaluator, obrona). Osiągalność z `main.ts` policzono niezależnie, bez `22-osiagalnosc-r4.tsv`.

## Bramki (na 7662708d4, worktree FC)
- `npm run typecheck`: exit 0.
- `npm run check`: exit 0 (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions).
- `npm run test:i18n`: exit 0, 7/7.
- `npm run harness:i18n`: PASS, 19 scen, wyjątki użyte 83 (stale 83, untranslated 0).
- `npm run harness:newgame`: exit 0, nieoczekiwane=0.
- `node --test` (39 plików testowych w src i tools): 283/283 pass.
- `npm run harness:i18n:mutate`: 17/17 CZERWONY (M1–M17, w tym M8–M17 dla tekstów z tej rundy).
- Mutacja jednostkowa zarzutu 4: wyłączenie gałęzi PL w `stockResourceText` (`if (false)`) → test `PL: etykieta z DTO bez zmian…` czerwony; plik przywrócony, `git diff` względem HEAD pusty.
- `npm ci` w worktree FC: exit 0. Brak Playwright i Puppeteer w `node_modules`.

## Tabela kryteriów końca (K1–K7)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: inwentaryzacja kompletna dla obu źródeł, liczby per klasa | `awk` na `11-inwentaryzacja-r4.tsv`: 584 wiersze; a 488 (allow=nie 173, allow=tak 315) + a-nieosiagalne-harness 4; b 65; c 27. Skaner `tools/i18n-visible-text-scan.mjs` na HEAD: 464 pary plik:linia; 444 bezpośrednio w inwentaryzacji, 20 różni się o +1 (przesunięcie od dodanych importów w k05a-fundament, empireDetailPanel, buildingAdapter); wszystkie 20 dopasowane po przesunięciu -1. | spełnione z zawężeniem DECYZJI-1. Wiersze „NIE ZBADANA” w `15-przeglad-dto-r3.tsv`: 100+83+8 = 191 (jawna lista). Uwaga: plik z r3, brak wersji r4; 222 wiersze danych vs deklarowane 203 pola, nieuzgodnione. |
| K2: teksty klasy c przeniesione do Fluent (PL bez zmian, EN dodane), usunięte z allow.json; reszta z powodem a/b | `grep` wierszy klasy c z allow=tak: 0 (27 c, wszystkie allow=nie). W allow.json pozostałe wpisy: a 315, b 39, a-harness 4, c 0. Harness: PL po przełączeniu zgodny z plExpect we wszystkich 19 scenach. Nowe klucze EN: 12 (7 `stock-resource-*`, 4 `dpl-*`, 1 `alhd-auto-eksploracja`). Pisownia EN nowych napisów: przegląd ręczny, bez amerykanizmów. | spełnione |
| K3: teksty silnika tłumaczone po stronie UI, bez zmian DTO/silnika; pola niezbadane wypisane osobno | Helper `stockResourceText` (`src/ui/cityPanel/k04-stock.ts:80`): PL zwraca etykietę z DTO; EN najpierw klucz `stock-resource-<slug>`, potem `tile-resource-<slug>`, potem DTO. Wszystkie 15 etykiet magazynu ma klucz EN. Osobna pozycja dla pól silnika: TSV odwołuje się do „pozycji 24”, rejestr ma D5-43 (I18N-TEKSTY-SILNIK). Treści rejestru nie sprawdzono. | częściowo spełnione: kod spełnia; osobna lista niezbadanych pól jest tylko w TSV r3 |
| K4: teksty „stale” jako osobna pozycja 23, nie naprawiać, wymienić | Harness: stale = 83 (43 z bazy + 40 nowych), untranslated = 0. Dispatch podaje liczbę 43. Wszystkie 83 wpisy mają niepusty powód z przyczyną. | niespełnione wg liczby z dispatchu; spełnione wg DECYZJI-2 działu (zaakceptował 83) |
| K5: bramki bajtowe i liczniki zielone, bez podnoszenia liczb ponad import t/tryT; każde podniesienie z klasą i uzasadnieniem | `npm run check` exit 0; `verify-repin-r4-exclusions.test.mjs` pass (948). Podniesienia: importy `empireDetailPanel` 26→27, `buildingAdapter` 17→18 (import `stockResourceText`, nie t/tryT; zaakceptowane DECYZJĄ-3). | spełnione (z uzasadnieniem i klasą) |
| K6: harness z przypadkiem dla każdego ekranu z przeniesionym tekstem (EN bez PL, PL bez zmian) i mutacja (cofnięte tłumaczenie → czerwony) | Pokryte sceny: diplomacy-placeholder (diplomacyPanel), army-status-badges (sideListHud.css), army-list-autoexplore (armyListHud), stock-cost-chips (k04-stock), city-resource-strip i recruit-resource-strip (k04b-stock), queue-missing-stock-title (k04b-queue), stock-resource-labels. BRAK scen i mutacji dla: `cityPanel/k05a-fundament.ts:135` (`stockResourceLabel`), `empireDetailPanel.ts:62` (`stockResourceLabel`), `entityCards/buildingAdapter.ts:198` (`stockResourceLabel`). Osiągalność z `main.ts` (własny BFS po importach względnych i dynamicznych): wszystkie trzy nieosiągalne. Mutacje: 17/17 czerwone. | niespełnione: 3 ekrany ze zmienionym zachowaniem bez przypadku harnessu i mutacji |
| K7: przebieg CI na gałęzi | Nie uruchamiano. Dispatch: push przez dział. | NIE WYKONANO (nie mierzalne w tym przebiegu) |

## Ocena zarzutów (numer = numer zarzutu)

1. ODDAL (DECYZJA-1). Zawężenie K1 jest jawne w `15-przeglad-dto-r3.tsv` (191 wierszy NIE ZBADANA). Uwaga: plik r3, liczba 222 vs 203 nieuzgodniona.
2. ODDAL, naprawa zweryfikowana. 15/15 etykiet magazynu ma wiersz w `11-inwentaryzacja-r4.tsv` (linie 34–48, klasa c). 15/15 ma klucz EN.
3. ODDAL w części kodowej. `k05a-fundament.ts:135`, `empireDetailPanel.ts:62`, `entityCards/buildingAdapter.ts:198` używają `stockResourceText`. Zarzut o nieosiągalności z `main.ts` potwierdzony. Brak scen i mutacji dla tych trzech modułów: patrz ustalenie F2.
4. ODDAL. Gałąź PL zwraca DTO (`k04-stock.ts:80`). Test PL (`k04-stock.test.mjs:28`) czerwieni się po mutacji gałęzi PL.
5. ODDAL. `slh-*` w HEAD: 0 trafień. `sideListHud.css.ts:122–125` używa `alhd-*`. EN `alhd-uspiona` = „asleep” w obu plikach. `alhd-auto-eksploracja` dodany w `locales/{pl,en}/ui-panels3.ftl`.
6. ODDAL wg DECYZJI-2. Fakty: stale 83 = 43 bazowe + 40 nowych. Nowe 40 dotyczą tekstów przeniesionych w tej rundzie w scenach bez odświeżenia. Zmiana liczby 43→83 jest decyzją działu i jest zapisana w dispatchu; FC jej nie przelicza.
7. ODDAL. 83/83 powodów niepustych i opisuje przyczynę (brak wpięcia odświeżania lub subskrypcji `onLanguageChange`). Powody sceny `new-game-flow` deklarują „nie zweryfikowano w przeglądarce”.
8. NAPRAW (nie domknięte). Wiersze `sideListHud.css.ts` 122–125 w `11-inwentaryzacja-r4.tsv` (w garnizonie, ufortyfikowana w polu, uśpiona, auto-eksploracja) mają numery z HEAD (po dodaniu importu w linii 15). Stan PRZED (`git show 5c99618:…/sideListHud.css.ts`): literały w liniach 121–124. Dispatch wymaga stanu PRZED. Teza „naprawione w ef01a2753” nie zgadza się z plikiem.
9. ODDAL z uwagami. Próba istnieje (`24-proba-klasa-a-r4.tsv`, 20 wierszy + wiersz zarzutu 9). Sprawdzono 14 wierszy w kodzie: 11 zgodnych. Wiersz 16: linia 3981, właściwa to 3982 (`{ id: 'rekruci', … }`). Wiersze 4 i 9 (`perfReport.ts`): martwy kod, potwierdzone (importują go tylko `portLevel0.ts` i `sceneTimingReport.ts`, a te nie są osiągalne z `main.ts`). Klasyfikacja jako a z uzasadnieniem „importy” nie jest klasą a; poprawić na „martwy kod”.

## Ustalenia do naprawy (defenseNeeded=true)
- F1 (zarzut 8): w `11-inwentaryzacja-r4.tsv` zmienić numery sideListHud: 122→121, 123→122, 124→123, 125→124. Alternatywnie jawnie oznaczyć numeracją HEAD, ale wtedy tekst musi być po zmianie.
- F2 (K6): dodać przypadki harnessu i mutacje dla `k05a-fundament.ts` (`setK05aFromDto`, linia 135), `empireDetailPanel.ts:62` i `entityCards/buildingAdapter.ts:198`. Alternatywa: decyzja działu, że K6 obejmuje tylko ekrany osiągalne z `main.ts`. To zmiana kryterium, więc wymaga zapisu decyzji, nie cichej zmiany.
- F3 (próba klasy a, zarzut 9): wiersz 16 — linia 3982; wiersze 4 i 9 — uzasadnienie „martwy kod” zamiast klasy a. Podklasę `a-nieosiagalne-harness` (4 wiersze) opisać w K1 jako podklasę a.
- F4 (K1): uzgodnić liczbę 222 wierszy DTO z deklarowanymi 203 polami; r4 wersja przeglądu DTO nie istnieje.

## DO DECYZJI CZŁOWIEKA (nie rozstrzygam)
- D1 (§9 pozycja 6a `docs/decyzje/R-PROC-AUTOBOT.md`): czy temat tekstów widocznych w UI jest „wizualny/UX”. Jeśli tak, §9 wymaga zrzutu z żywego Chromium przez Playwright (harness jsdom deklaruje „wygląd nie jest przedmiotem”), a brak takiego dowodu jest FAIL. Zmiana klasyfikacji wymaga ECHO właściciela.
- D2 (allowlista): `tools/verify-repin-r4-exclusions.test.mjs` poza allowlistą dispatchu. Nie jest na liście natychmiastowych FAIL z §9. Dział powinien zapisać rozszerzenie allowlisty w dispatchu.

## Werdykt
FAIL: K6 niespełnione dla trzech modułów (F2) i zarzut 8 nie jest domknięty mimo tezy o naprawie (F1). Obie pozycje są małe i wykonalne w rundzie 5. Przed FC r5 potrzebna decyzja D1.

NASTĘPNY KROK: Obrona r5 (ostatnia runda) z F1–F4; D1 do decyzji właściciela przed FC r5. Bez zamknięcia po 5/5: LIMIT-5-EXCEEDED.
BLOKADY: K7 (CI) nie uruchomione, dział. D1 otwarte. Raporty narracyjne `.md` nie czytane zgodnie z zakresem FC.
DEPLOY/PUSH: NIE WYKONANO
