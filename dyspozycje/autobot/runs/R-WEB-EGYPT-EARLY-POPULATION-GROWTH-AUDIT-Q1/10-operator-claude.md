# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — Operator (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src i gra/data)
TEMAT: R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1
GOAL: porownac Egipt z graczem Grekami przy symetrycznych ustawieniach w zywej grze (Chromium, tura po turze); ustalic, czy przewaga wzrostu Egiptu wykracza poza +1 p.p. i czy obserwacja „miasta Egiptu ~10 mieszkancow” wynika z asymetrii.
BAZA: origin/main 108246343613a9e4519b89226d21f4dd3304b286 (FALA 952). Worktree detached.

## Co zrobiono

1. Dispatch i DODATEK przeczytane (gałąź claude/sprawdzenie-funkcjonalnosci-ek4ra0). Materiał Codexa (gałąź codex/egypt-early-population-audit, 10-operator.md, evidence/live-browser-attempt.md) przeczytany: poprzednie próby żywe padły na generowaniu mapy (overlay „3/10”), bez JSON.
2. Harness z gałęzi dispatchów (`gra/tools/ai-growth-audit-run.cjs`) NIE działa na bieżącym main: wywołuje `startNewGame({seed,...})`, a hak ma sygnaturę pozycyjną `(csDifficulty, cityStatesCount, gameDifficulty, wzrostSurowcowZEpoka)`, oraz nie ma `window.__growthAudit`. Dlatego napisano nowy harness.
3. Nowe pliki w repo (allowlista `gra/tools/egypt-growth-audit-*.cjs` oraz `runs/…/**`):
   - `gra/tools/egypt-growth-audit-patch.cjs` — buduje KOPIĘ gra/ poza repo (`/tmp/egypt-audit-b1/gra`) z dwoma haczykami: (a) `startNewGame` czyta civId/civName/seed z `window.__growthCiv/__growthCivName/__growthSeed`; (b) `window.__growthAudit = { dump(), setOwnerRation(oid, lvl) }` (dump: wszystkie pola miast; setOwnerRation: ta sama ścieżka co `onOwnerDefaultPoziomRacjiChange`).
   - `gra/tools/egypt-growth-audit-run.cjs` — headless Chromium (`/usr/bin/google-chrome`), realny `doStartGame`, realne `__eraTestDebug.endTurn()`, 30 tur, checkpoint JSON co turę.
   - `gra/tools/egypt-growth-audit-compare.cjs` — tabela tura po turze dla miast gracza i sekcja wieku.
4. Build kopii: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/egypt-audit-b1/dist` (w kopii poza repo; `npm ci --ignore-scripts` w worktree). Brak `npm run build/dev` w gra/.
5. Cztery przebiegi, każdy 30 tur, bez błędów strony (`errors: []`):
   - egipt / seed 4242, grecy / seed 4242, egipt / seed 1337, grecy / seed 1337.
   - Pliki: `evidence/run-egipt-4242.json`, `evidence/run-grecy-4242.json`, `evidence/run-egipt-1337.json`, `evidence/run-grecy-1337.json`; tabela: `evidence/compare-output.txt`, `evidence/compare-summary.json`.

## Ustawienia (co faktycznie ustawiono)

- Trudność gry: `hard` (= „Trudny”, najwyższy poziom nazwany w grze). Trudność miast-państw: `hard`. Tempo wzrostu ludności: `wysoki` (stałe w hooku startNewGame).
- Suwak Żywności dla każdego właściciela: setOwnerRation(oid, 6) (WYZYWIENIE_MAX).
- Pula Pracy na ulepszenia: pracaAutoPercent = 100 dla każdego właściciela (potwierdzone `policyMe.pracaAutoPercent = 100`).
- Jedyna zmienna między wariantami: civId gracza (`egipt` vs `grecy`) i seed (4242 / 1337). Mapa i AI zależą od seeda; w wariancie grecy gracz i AI są inne niż w wariancie egipt (lista właścicieli ta sama: 0,1,3,4,5,7,8,9,10,11).

**NIE ZMIERZONO / odchylenia od „maksimum” z dispatchu:**
- Hook startNewGame na main HARDCODUJE: `kosztJednostekPace: 'niski'` (dispatch chciał „Wysoki x4”), `barbariansLevel: 'normalny'` (dispatch: Trudny), `mapSize: 'Maly'`, `rivals`/`cityLimitBase: 10`, `landFractionPercent: 30`. Nie zmieniano ich — wymagałoby to kolejnego haczyka w kopii. Te poziomy NIE są maksymalne; wpływ na wzrost ludności nie jest zmierzony.
- Kultura i religia: w obiekcie miasta na main nie ma pól kultury gracza ani dominującej religii w formie, której użyłem (pola `kulturaNaTure`, `religionDominujaca` są `undefined` w dumpie). Nie zmierzono ustawień kultury/religii obu stron; oba warianty startują z tymi samymi domyślnymi ustawieniami gracza (różni się wyłącznie civId).
- rivers=9 i civTypesCount=14: nie ustawiano (NIE ZMIERZONO).

## Wyniki (liczby z JSON; miasto gracza = jedyne miasto gracza przez całą grę)

Tabela z `evidence/compare-output.txt` (pop = ludność, racja = poziom racji po ograniczeniu maxSafe, wzr = wzrost % z panelu, nakarm = nakarmione):

seed 4242:
| tura | Egipt pop | Grecy pop | Egipt wzr % | Grecy wzr % | Egipt racja | Grecy racja |
|---|---:|---:|---:|---:|---:|---:|
| T1 | 1 | 1 | 21 | 19.5 | 6 | 6 |
| T5 | 1 | 1 | 18.75 | 17.25 | 2 | 2 |
| T10 | 2 | 2 | 13.5 | 12 | 1.5 | 1.5 |
| T15 | 4 | 3 | 9 | 9 | 1.5 | 1.5 |
| T20 | 4 | 4 | 4.5 | 3 | 1 | 1 |
| T25 | 5 | 4 | 0 | 3 | 1 | 1 |
| T30 | 5 | 4 | 0 | 1.5 | 1 | 1 |

seed 1337:
| tura | Egipt pop | Grecy pop | Egipt wzr % | Grecy wzr % |
|---|---:|---:|---:|---:|
| T5 | 1 | 1 | 18.75 | 17.25 |
| T10 | 2 | 2 | 13.5 | 12 |
| T15 | 4 | 3 | 9 | 9 |
| T20 | 4 | 4 | 4.5 | 3 |
| T25 | 5 | 4 | 3 | 3 |
| T30 | 5 | 4 | 3 | 1.5 |

Wnioski liczbowe:
- Różnica wzrostu % w tych samych turach wynosi około +1,5 p.p. (nie +3); w kilku turach 0 lub ujemna (T25 seed 4242: Egipt 0 vs Grecy 3, tu wpływ mają stany żywności i zaokrąglenia progów). Średnia przewaga wzrostu Egiptu w panelu nie przekracza ~+1,5 p.p.; zgodne z przewagą cywilizacji–epoki +1 p.p. ze źródła, z dodatkowym szumem zaokrągleń.
- Ludność: różnica +1 (Egipt wyżej) od T15 w obu ziarnach; na T30 5 vs 4. Nie ma efektu „10 vs 1–3”.
- Racje: wpisana 6 jest ograniczana do maxSafe miasta gracza (1–1,5) już od T10 — ten sam mechanizm w obu wariantach, nie różnicuje ich.
- Obserwacja „miasta Egiptu ~10” NIE ODTWORZONA w tej konfiguracji dla miasta gracza. Miasta AI o nazwach egipskich (pula: Memfis, Teby, Heliopolis, Abydos, Nekhen, Elefantyna, Sais, Bubastis) na T30: Abydos 10 (wariant egipt, seed 4242), Heliopolis 6, Teby 6. Te miasta istnieją od startu, więc wiek nieznany; NIE ZMIERZONO porównania miast tego samego wieku z AI (wymaga dłuższego przebiegu lub dokładnej daty założenia; dump nie zapisuje właściciela cywilizacji AI, tylko nazwę miasta).

## Odpowiedź na pytanie z dispatchu

- Czy Egipt ma w żywej grze realną przewagę wzrostu ponad +1 p.p. przy symetrii: NIE w pomiarze gracza (różnica ~+1,5 p.p. w panelu, na poziomie szumu i zgodna z +1 p.p. źródłowym; pop +1). Nie zaobserwowano przewagi rzędu 10 vs 1–3.
- Czy wcześniejsza obserwacja wynikała z asymetrii kultury/religii: NIE ROZSTRZYGNIĘTE — pomiar nie ustawia kultury/religii; obie strony mają te same ustawienia domyślne, więc asymetria w TYM pomiarze nie występuje, ale nie zmierzono, czy AI Egiptu w zgłoszonej grze miał asymetryczne ustawienia.
- Pierwszy odtwarzalny rozjazd: NIE ODTWORZONO rozjazdu 10 vs 1–3 dla miasta gracza ani dla miast egipskich o nieznanym wieku.

## Kandydaci poprawek (UWAGI-DLA-ORKIESTRATORA; bez naprawiania)

1. `__cityStateStartUnitsTestDebug.startNewGame` na main ma sztywne opcje zaawansowane (kosztJednostekPace 'niski', barbariansLevel 'normalny', mapSize 'Maly'), uniemożliwiające pomiar „maksimum” bez patchowania kopii. Kandydat: parametry w hooku testowym (tylko `?civTest=1`).
2. `NIE ZMIERZONO`: w dumpie miasta brak właściciela-cywilizacji i daty założenia dla miast AI; kandydat: hak zwracający `aiOwnerCivMap` i turę założenia.
3. Harness z gałęzi dispatchów (`gra/tools/ai-growth-audit-run.cjs`) jest nieaktualny względem main (sygnatura startNewGame); nie integrować bez aktualizacji.

## Testy i bramki

- `npm ci --ignore-scripts` w gra/: OK (71 pakietów).
- Build kopii (vite, poza repo): OK, `✓ built in 18–20s`.
- Smoke 2 tury: OK (T2 endTurnMs=1749). Pełne przebiegi 30 tur × 4: `DONE 30 snapshots` każdy, `error` nieobecny, `errors: []`.
- Nie uruchamiano testów jednostkowych (nie zmieniano gra/src).

## BLOKADY

- Brak kultury/religii w pomiarze (NIE ZMIERZONO).
- Brak poziomów maksymalnych: kosztJednostek, barbarzyńcy, rivers, civTypesCount (NIE ZMIERZONO).
- Brak wieku miast AI (porównanie wiekowe tylko dla miasta gracza).

## RUNDY

1/5. Ostatni werdykt: brak (operator). Decyzje wymagane od właściciela: nie.

## NASTĘPNY KROK

Evaluator (Sonnet): sprawdzić tabelę vs JSON w evidence/ oraz zgodność z allowlistą. Jeśli właściciel chce mierzyć kulturę/religię i maksymalne opcje startu — osobny temat z haczykiem w kopii (poza repo) lub w hooku testowym.

## DEPLOY/PUSH: NIE WYKONANO

Commit (tylko pliki allowlisty): `gra/tools/egypt-growth-audit-*.cjs` i `dyspozycje/autobot/runs/R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/**`. Brak zmian w gra/src i gra/data. Brak push na main.
