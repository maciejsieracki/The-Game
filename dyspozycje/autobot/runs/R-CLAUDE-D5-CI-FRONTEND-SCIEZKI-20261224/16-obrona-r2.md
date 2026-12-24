# 16-obrona-r2 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: Zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość.
ZMIANY/COMMIT: Obrona r2 na gałęzi claude-wip/d5-frontend-sciezki (baza: 2886ad4c8, r2 Operatora). SHA końcowy commita obrony: pole commit odpowiedzi StructuredOutput. Allowlista zmian (tylko te pliki):
  - .github/workflows/frontend-v2.yml (paths push i pull_request: dodany `gra/**`, 25 → 26 wpisów; kroki bez zmian)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs (skaner: literał tylko bez `${}` pomijany; nazwy, wywołania, szablony i konkatenacje bez znanej wartości = unresolved; `pathToFileURL` i `.href`; referencje gra/ z JSON i skryptów = odczyty, pin tylko w argumentach wywołań git)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs (40 testów, było 35: 3 fixtury F2, 1 wpis z celem, 1 fixtura gra/ w JSON, 1 mutacja usunięcia gra/**)
  - src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json (414 wpisów w 79 plikach; było 291 w 78; +123 nowe, bez zmiany istniejących)
  - tools/bramki-przed-push.map.json (bramka `frontend-ci-sciezki-testy`: `node --test tools/check-frontend-ci-paths.test.mjs` w src-tauri/frontend-v2; reguła dla paths frontend-v2.yml i dla plików strażnika; `lokalne` w sekcji frontend-v2.yml)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/16-obrona-r2.md (ten raport)
  Nie zmieniono: gra/, piny weba, kroki workflow, package.json, WERSJE.md, kod gry, Cargo. Nie pushowano, nie tworzono PR, nie mergowano. 15-evaluator-r2.md (untracked, plik Evaluatora) nie wchodzi do commita.

## Odpowiedzi na zarzuty Evaluatora r2

1. PRZYJMUJĘ — argument pliku API będący nazwą, wywołaniem albo szablonem bez znanej wartości nie jest już pomijany. Dowody:
   - skaner, src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs:549: `if (PLAIN_LITERAL_RE.test(arg)) continue;` zastępuje poprzednie `if (!isTemplate && splitConcat(arg).length === 1) continue;`; literał bez `${}` nadal obsługuje pętla literałów, każdy inny argument idzie do `evaluateExpression`, a nierozstrzygnięty trafia do `unresolved` (fail closed).
   - repro Evaluatora: `const target = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); readFileSync(target, 'utf8')` daje teraz błąd „path not resolved by the scanner” (test „objection 1 (r2): a file API argument that is a name…”, plik testu, pierwszy test nowej serii po linii 489); wariant `` `${base}/tools/cargo-locked-check.mjs` `` i parametr `function f(p) { return readFileSync(p); }` też są czerwone bez wpisu.
   - test „objection 1 (r2): an unresolved name is green when it is listed…” (linia 505): z wpisem i celem w paths — zielono, z celem `docs` spoza paths — czerwono „unresolved call reads outside paths”.
   - test „objection 1 (r2): a name with a known value is still resolved…” (linia 518): `const p = join(ROOT, 'docs/x.md'); readFileSync(p)` nadal czerwieni odczyt spoza paths.
   - pathToFileURL i `.href` (scanner, linie 296-298 i 322) — 35 wywołań `pathToFileURL(join(...)).href` jest teraz rozstrzygniętych albo ma wpis.
   - Pomiar po poprawce (statyczny, `node tools/check-frontend-ci-paths.mjs`): files scanned 450; reads outside frontend-v2: 153; unresolved sites 531 (wszystkie z wpisem); exit 0 „ok”.
   - Liczba: przed poprawką pkt 1 (samo skanowanie r2) było 132 nowe pary (plik, wywołanie) w 64 plikach z nierozstrzygniętymi argumentami API; po obsłudze pathToFileURL 123 pary w 54 plikach. Wszystkie 123 mają wpis z celem i powodem (123 wpisy dodane skryptem r3/merge.mjs w scratchpad z ręcznej mapy; każdy cel sprawdzony względem wywołania i callerów w kodzie). Liczby 114 z r2 nie odtworzono dokładnie: r2 liczył w kopii przed obsługą `pathToFileURL` i `.href`; w tym pomiarze liczy się każda para (plik, wywołanie) bez wpisu, także parametry pomocników i wartości z `process.argv`.
   - Cele wpisów: pliki/katalogi repo (src-tauri/frontend-v2/**, locales/, src-tauri/src/gpu3d/testdata/, dyspozycje/…/wybrane.json i pomiar-r2.json, odroczone.json — wszystkie w paths) albo markery: `tmp` (katalog mkdtemp w teście), `pin` (katalog z git archive, podawany argumentem), `outside` (przeglądarka, argument CLI), `none` (sprawdzenie ścieżki bez odczytu). Strażnik sprawdza istnienie i pokrycie celu w paths (celProblems); prawdziwość deklaracji celu jest przeglądowa (jak w r1, BLOKADY 1).

2. PRZYJMUJĘ — sondy istnienia gra/ są odczytami w sensie strażnika, a nie pinami. Zmiana:
   - skaner, src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs:490 i pozostałe wywołania `classify(..., false)` (JSON, skrypty npm, tsconfig): referencja gra/ z manifestu nie jest już pinem; pin zostaje tylko wewnątrz listy argumentów wywołania git (`gitCallSpans`). Komentarz przy `classify`, linie 445-449, opisuje powód (zmierzone 65 sond access(F_OK) z weryfikatorów manifestów).
   - `.github/workflows/frontend-v2.yml`: `- "gra/**"` w obu listach (linie 9 i 37). Sondy istnienia gra/ są więc pokryte przez paths, a nie tylko zadeklarowane.
   - Asercja testowa, o którą prosił Evaluator: test „objection 2 (r3): a gra/ name in a JSON manifest… red unless gra/** is in paths” (linia 525) — czerwień bez gra/**, zielono z gra/**; test mutacyjny „mutation (objection 2 r3): removing gra/** …” (linia 547) — usunięcie gra/** z workflow daje błąd „read outside the paths … gra/”.
   - Pomiar: `reads outside frontend-v2: 153` (88 + 65 gra/), `gra/ pin references: 0`, guard ok.
   - Dynamicznie (strace, patrz sekcja Pomiar): 65 plików gra/ tylko access/stat, 0 otwarć treści; wszystkie w paths.

3. PRZYJMUJĘ — metoda kosztu jest podana, a wynik powtórzony. Metoda: `git rev-list --first-parent -n 100 FETCH_HEAD` (FETCH_HEAD = origin/rust-port-wip/civ3-claude-20261220, pobrany w tej rundzie); zmienione pliki commita = `git diff --name-only --no-renames <pierwszy rodzic> <commit>` (commit główny bez rodzica: `git show --name-only`); commit uruchamia workflow, gdy co najmniej jeden zmieniony plik pasuje do globu z `paths` (dopasowanie: `globToRegExp` ze skanera, `**` i `*` jak w GitHub). Skrypt: scratchpad r3/cost.mjs.
   - Stare paths (290eb9f81, 8 globów): 24 z 100 commitów.
   - Obecne paths (26 globów, z gra/**): 38 z 100 commitów. Różnica: +14, jak w pomiarze Evaluatora (24 → 38).
   - Samo gra/**: +0 (żaden z 100 commitów nie dotyka gra/; `commitsTouchingGra: 0`).
   - Dodatkowe commity (skrót SHA): db1b72243345 0120eb318a53 63f633d5bd24 cd9674686c75 cdc84f39c377 fd0740bcd4c8 3264ae0c5183 96355669ad5c d001530e916b 1fcfbac51667 686fe3107505 6893740900a7 b31bb02942cb 426836fa988e.
   - Wynik r2 Operatora (23 → 36, +13) pochodzi z innej metody (nie wiadomo, jakie wykrywanie zmian/rename) i nie został odtworzony; w tym raporcie obowiązuje metoda powyżej.

4. PRZYJMUJĘ — bramka lokalna dla strażnika dodana. Dowody:
   - tools/bramki-przed-push.map.json: nowa bramka `frontend-ci-sciezki-testy` (`polecenia`: `node --test tools/check-frontend-ci-paths.test.mjs`, katalog src-tauri/frontend-v2, szybka, bez npm ci); reguła dla 26 wzorców paths frontend-v2.yml ma `bramki: ["frontend-v2-typecheck", "frontend-ci-sciezki-testy"]`; osobna reguła `src-tauri/frontend-v2/tools/check-frontend-ci-paths*`; `workflowy.frontend-v2.yml.lokalne` zawiera bramkę.
   - `planGates` (sprawdzone w tej rundzie): zmiana `src-tauri/src/gpu3d/testdata/map-click.json`, `rust-port/engine/data/units.json`, `gra/src/ui/cityPanel.ts`, `dyspozycje/…/K08A-Q1/r1-logi/wybrane.json`, pliku wyjątków i skanera wybiera `frontend-ci-sciezki-testy`.
   - Testy mapy: `node --test tools/bramki-przed-push.test.mjs` 44/44.

## Zmiany względem r2 — skrót
- Testy strażnika: 40/40 (`node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`).
- Pełny krok CI „Testy frontend-v2” odtworzony: `find src tools -name '*.test.mjs' | sort | xargs node --test` — 693 testów, 692 zielonych, 0 czerwonych, 1 pominięty (r2: 688/687/0/1; +5 nowych testów).

## Pomiar po poprawce

Statyczny (`node tools/check-frontend-ci-paths.mjs`): files scanned 450; reads outside frontend-v2: 153; gra/ pin references: 0; unresolved sites 531 → 414 wpisów w 79 plikach; exit 0.

Dynamiczny (strace -f nad pełnym krokiem testów frontend-v2 z powyższego polecenia; zapisy openat/openat2/statx/newfstatat/access/faccessat/faccessat2/readlink, pary unfinished/resumed; skrypt scratchpad r3/dyn.mjs):
- Pliki zwykłe otwarte do odczytu treści poza src-tauri/frontend-v2: 59. Wszystkie 59 są w zbiorze odczytów statycznych (brak różnicy „otwarte, a nieskanowane”).
- Sondy stat/access bez odczytu treści: 65 plików gra/, 0 otwarć treści gra/. Wszystkie w paths (gra/**).
- Odczyty katalogów: 7 pozycji (src-tauri, rust-port, rust-port/engine — przodkowie frontendu, bazy ścieżek jak w skanerze; locales, .github/workflows, src-tauri/src/gpu3d/testdata, rust-port/engine/data — listowanie, których wszystkie pliki są w paths).
- Pliki nieobjęte paths przy rozwinięciu katalogów odczytanych: 0.
- Uwaga metodologiczna: statyczny zbiór (153) obejmuje pliki listowanych katalogów w całości (tak jak skaner), dynamiczny zbiór plików z samych dostępów (254) zawiera też pliki, których katalog został tylko otwarty; dlatego porównuję treść (59) osobno od sond.

Mutacje paths (w pamięci, bez zmian plików; `runCheck` z zmodyfikowanym tekstem workflow):
- usunięcie `src-tauri/src/gpu3d/testdata/**` z obu triggerów: czerwień, 49 naruszeń (np. arrival.json, czytany przez cityAttack).
- usunięcie tylko z push: czerwień, 50 naruszeń plus „paths of push and pull_request differ”.
- usunięcie `gra/**` z obu triggerów: czerwień (test mutacyjny, linia 547).

## Lokalne bramki (wynik tej rundy)
- `node --test tools/check-frontend-ci-paths.test.mjs` (w src-tauri/frontend-v2): 40/40.
- `node --test tools/bramki-przed-push.test.mjs` (root): 44/44.
- `actionlint .github/workflows/*.yml`: exit 0.
- `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `git diff --check`: OK.
- `node tools/i18n/check-new-code-en.mjs --base 290eb9f81`: 0 trafień (1250 dodanych linii w 3 plikach, tryb warn).
- `npm run typecheck` (src-tauri/frontend-v2): exit 0.
- `npm run check`: exit 0 (verify-pin-copies, verify-repin-ui2/ui3/r4-exclusions, verify-port-completeness 285/123/0, check-no-logic-imports self-test i pliki).
- Cargo: nie używany w tej rundzie; nie utworzono CARGO_TARGET_DIR, nic do usunięcia. Harnessy Playwright nie uruchamiane (Chromium, poza bramkami dispatchu).

## BLOKADY / ograniczenia (jawnie)
1. Cele 123 nowych wpisów są deklaracjami z przeglądu wywołań i callerów (sprawdzone ręcznie, plik po pliku). Strażnik weryfikuje istnienie i pokrycie celu w paths, nie prawdziwość deklaracji. Przepisanie części wywołań na jawne ścieżki zmniejszyłoby liczbę wpisów; to decyzja zakresu (Final Control / właściciel), nie wykonano.
2. Zakres `gra/**` w paths: koszt 0 dodatkowych uruchomień w ostatnich 100 commitach, ale każda przyszła zmiana w gra/ uruchomi frontend-v2.yml. Decyzja o zakresie należy do właściciela; alternatywa to zmiana weryfikatorów, żeby nie sondowały gra/ z katalogu roboczego.
3. Atrybucja commita: dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>`, instrukcja systemowa tej sesji żąda `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję systemową (jak w r1 i r2) plus `Claude-Session`. DO DECYZJI CZŁOWIEKA.
4. F6 (przebieg CI po pushu przez dział): NIE WYKONANO; agent nie pushuje, nie uruchamia reruns. Nie jest to powód DECISION_REQUIRED.
5. Nie zmieniono pinów, gra/, kroków workflow ani `WERSJE.md`.
6. Plik 15-evaluator-r2.md pozostaje untracked (plik Evaluatora, poza allowlistą obrony).

## RUNDY
2/5 (Obrona r2). Ostatni werdykt: FAIL (Evaluator r2, pkt 1-4). Pkt 1 i 2 to zarzuty ważne/nit, które zamknięto kodem i testami; pkt 3 i 4 zamknięto pomiarem i bramką.

## NASTĘPNY KROK
Evaluator r3 na nowym SHA (ten sam ID i gałąź claude-wip/d5-frontend-sciezki), potem Final Control. Bez push, merge, PR i deployu bez osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
