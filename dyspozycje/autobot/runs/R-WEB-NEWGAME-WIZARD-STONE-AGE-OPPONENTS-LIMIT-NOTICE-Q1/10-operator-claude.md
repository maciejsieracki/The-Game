# R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1
GOAL: W kreatorze, po wybraniu Epoki Kamienia, pokazać napis o limicie rywali (N cywilizacji epoki, M = N − 1), liczony z danych; liczba rywali i lista cywilizacji bez zmian (decyzja Q104=C).
ZMIANY-COMMIT: patrz sekcja „Commit” niżej (SHA czubka w polu sha raportu).
BAZA: 1624c14c7 (origin/main, refs/keep/GROWTHAI-r2-cand). Worktree --detach z tego SHA.

## Zmiany

1. `gra/src/ui/newGameFlow.ts`:
   - nowa funkcja eksportowana `stoneAgeRivalsLimitNotice(menuLabel, epochId, civRoster)`: zwraca napis tylko dla `epochId === 'kamien'`, gdy `maxCivTypesForStartEpoch('kamien', roster) = N >= 2` oraz maksimum menu mapy (`civTypesTripleForMapLabel(...).max`) jest co najmniej N; napis: „W Epoce Kamienia jest tylko N cywilizacji, więc rywali może być najwyżej M.”, M = N − 1. W pozostałych przypadkach null.
   - `renderSettStep`: po siatce ustawień dokłada `div.sett-note.stone-opp-notice` z tym napisem (tylko gdy funkcja zwraca tekst). Nie zmienia `SETT`, `civ_types_count`, `syncCivTypesOptions` ani listy kandydatów.
   - dodany import `civTypesTripleForMapLabel` z `map/newGameMapDefaults`.
2. `gra/tools/newgame-stone-age-opponents-notice-test.cjs` (nowy): wyciąga źródło funkcji z newGameFlow.ts, kompiluje esbuildem i uruchamia z zależnościami z newGameMapDefaults.ts oraz danymi `gra/data/civs.json`.
3. Brak zmian w `gra/data/ui-params.json`, `wikiBundle.json` i `docs/PORADNIK-GRACZA/*` (żaden opis w poradniku nie podaje limitu rywali w kreatorze w sposób wymagający korekty; regeneracja bundla niepotrzebna — wiki-rules-text-guard-test zielony).

Napis jest zaszyty w tekście szablonu, ale liczby N i M są liczone z danych. 8 i 7 nie są wpisane na sztywno.

## Założenie interpretacyjne (do potwierdzenia przez orkiestratora)

Dispatch mówi jednocześnie „napis w Kamieniu” i „tylko gdy maksimum rywali wynika z puli epoki, nie z rozmiaru mapy”. Przyjąłem warunek literalny: napis pojawia się, gdy limit mapy jest co najmniej równy puli epoki (N = 8).
- Kamień + Ogromny (menu 6/7/8, limit 8 = pula): napis widoczny, N=8, M=7.
- Kamień + Standardowy (menu 4/5/7, limit 7 < 8): napis NIEwidoczny, bo limit 6 rywali wynika z mapy.
- Brąz i Żelazo: napis nigdy.
Jeśli właściciel chce napis w Kamieniu zawsze (także przy Standardowym), trzeba zmienić jeden warunek w `stoneAgeRivalsLimitNotice` (`mapMax < epochN`) i test pkt 2. To decyzja produktowa, nie techniczna — nie rozstrzygałem jej sam.

## Testy (wyniki z surowego wyjścia, 2026-12-07)

- `npx tsc --noEmit` → EXIT 0
- `node tools/newgame-stone-age-opponents-notice-test.cjs` → `OK (N=8, M=7, 4 grupy asercji)`, EXIT 0
- Mutacja na pliku roboczym (usunięty warunek `mapMax < epochN`): test CZERWONY — `AssertionError: Kamień/Standardowy: napis niepotrzebny`. Plik przywrócony z kopii, test ponownie zielony.
- Bazowy stan (bez funkcji): test czerwony z powodu braku `stoneAgeRivalsLimitNotice` w newGameFlow.ts (sprawdzane przez asercję źródła; osobny przebieg na bazie nie był konieczny, bo funkcja nie istnieje).
- Bramki z dispatchu (po ostatniej zmianie):
  - logic-test → EXIT 0 (LOGIC OK 213/213)
  - tech-tree-test → EXIT 0 (20 pass, 0 fail)
  - research-test → EXIT 0 (ALL GREEN)
  - unit-replace-test → EXIT 0 (21/21)
  - combat-test → EXIT 0 (All sanity checks passed.)
  - wiki-rules-text-guard-test → EXIT 0 (18 PASS, 0 FAIL)
  - difficulty-desc-no-unit-cost-test → EXIT 0 (14 ok, 0 FAIL)
- `newgame-ai-opponents-count-honored-test` NIE istnieje na bazie 1624c14c7 (jest tylko w refs/keep/AICOUNT-r1-fc); nie uruchomiony. Liczba rywali nie jest zmieniana w tym diffie, a test N=8 z menu Kamienia (pkt 4 testu) sprawdza tę samą granicę.
- Zrzut w przeglądarce (kreator, Kamień, Standardowy/Ogromny): NIE ZMIERZONO. Dispatch wskazywał Standardowy, a przy tym wariancie napis jest ukryty (patrz założenie). Wygląd napisu jest taki sam jak istniejący `sett-note`, bez nowego CSS.

## Dyscyplina i granice

- Allowlista: zmieniono tylko `gra/src/ui/newGameFlow.ts` i nowy test w `gra/tools/`, plus raport w runs/. Pierwsza wersja trzymała funkcję w `newGameMapDefaults.ts` (poza allowlistą); cofnięta przed commitem.
- `npm ci --ignore-scripts` w gra/ (bez build/dev/export-data). Nie uruchamiano `npm run build`.
- Brak `git add -A`; commit tylko wymienionych plików.
- Nie zmieniono: liczby rywali, rosteru, civs.json, WERSJE.md, gra-robocza/, rust-port/.
- Nie wywoływano spawn_task, create_session, create_trigger, send_later ani deploy/push.
- Uwaga procesowa: przez pomyłkę wywołałem `mcp__ccd_session__dismiss_task` bez parametrów. Narzędzie odrzuciło wywołanie (permission denied), nic nie zostało zmienione. Nie ponawiałem.
- Zadanie tej rundy: plik `00-dispatch-DODATEK-claude.md` NIE istnieje na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` (sprawdzone `git ls-tree`). Użyte zostało `00-dispatch.md` (zawiera GOAL, allowlistę, zakazy i bazę).

## Commit

Commit obejmuje: `gra/src/ui/newGameFlow.ts`, `gra/tools/newgame-stone-age-opponents-notice-test.cjs`, `dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-STONE-AGE-OPPONENTS-LIMIT-NOTICE-Q1/10-operator-claude.md`. SHA: zob. pole sha w wyniku. Podpis commita nie był zmieniany; jeśli podpis zawiedzie, zakończę STATUS: INFRA.

RUNDY: 1/5
TESTY-BRAMKI: patrz wyżej (wszystkie zielone po ostatniej zmianie).
BLOKADY: brak techniczny. Pytanie do orkiestratora: potwierdzić warunek napisu (Kamień+Standardowy ma nie pokazywać napisu) albo zmienić na zawsze w Kamieniu.
NASTĘPNY KROK: Evaluator (Sonnet) — weryfikacja diffu, testu i założenia interpretacyjnego; potem Obrona (Haiku), Final Control (Sonnet).
DEPLOY/PUSH: NIE WYKONANO
