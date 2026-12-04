# R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1 — obrona Operatora (runda 1/5, odpowiedź na zarzuty Evaluatora z audytu)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/TEKST (zmiany tylko w tekstach poradnika i bundlu wiki; zero zmian w gra/src logiki i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: usunąć trzy rozbieżności tekstów dla gracza wskazane przez Evaluatora audytu (baza: origin/main f6ba2c06b, kandydat obrony ddcbf5391).
BAZA: ddcbf5391 (detach). Kod gry nie zmieniany.
ZMIANY-COMMIT: cztery pliki tekstowe (sekcja 3) plus ten raport; commit tylko tych ścieżek.
TESTY: patrz sekcja 4.
BLOKADY: brak. Pozycje NIE ZWERYFIKOWANO z audytu (R03, R16, R26, R29, R30) nie są przedmiotem tej rundy.
RUNDY: 1/5

## 1. Odpowiedź na zarzuty Evaluatora

| Nr | Decyzja | Dowód / uzasadnienie |
|---|---|---|
| 1 | PRZYJMUJĘ | `docs/PORADNIK-GRACZA/10-walka.md:416` miał nagłówek `## 61. Generał i pełne pole stolicy`, a istniejący `## 61. Macierz typów…` jest na l.195; ostatni istniejący numer to §65 (l.358). Wybrano `§65a` zamiast §66, bo l.34 tego pliku odwołuje się do „Część XI §66” (oblężanie), a `11-oblezanie.md` ma spis §66–73. Format `65a` jest już w repo (`§76.5a`). |
| 2 | PRZYJMUJĘ | `gra/src/ui/newGameFlow.ts:2157`: klucz `fog_reveal_key_f` jest w `renderSettingRows` głównej siatki kroku 4 (l.2153–2158). Komentarz l.2025 („Pozycje przeniesione do głównej siatki kroku 4 nie są już w tej liście”) potwierdza, że okno „Zaawansowane opcje” jej nie zawiera. Etykieta: `gra/data/ui-params.json:318`. |
| 3 | PRZYJMUJĘ | `gra/src/game/ai-ai-alliance-limit.ts:11-12` (`liczoneStrony` = główne AI ∪ {gracz}) i `:46-56` (`liczbaSojuszyCywilizacji`: sojusz liczy się po stronie AI, gdy druga strona jest w `liczoneStrony`); `:20` (miasta-państwa poza limitem). Dane: `gra/data/ai-ai-treaty-params.json:12` = 2. |

## 2. Weryfikacja zarzutów z kodu

- Zarzut 1: `grep -n '^## '` przed zmianą: 57…65, potem `61` (l.416). Po zmianie `65a` występuje raz w pliku i raz w bundlu.
- Zarzut 2: wyszukiwanie „klawisz F” w `docs/PORADNIK-GRACZA/` daje tylko §100.5; w `gra/src/data/wikiBundle.json` jedno hasło tej samej treści.
- Zarzut 3: `sojuszLimitPozwala` i `liczbaSojuszyCywilizacji` — komputer nie może mieć więcej niż `maxSojuszy` sojuszy z partnerami z `liczoneStrony`, a gracz jest w tej liście.

## 3. Zmiany (przed → po)

- `docs/PORADNIK-GRACZA/10-walka.md` l.416: `## 61. Generał i pełne pole stolicy` → `## 65a. Generał i pełne pole stolicy`.
- `docs/PORADNIK-GRACZA/17-zaawansowane.md` §100.5: „W zaawansowanych opcjach nowej gry jest opcja …” → „W kroku 4 nowej gry, w głównej siatce ustawień (obok trudności i miast-państw), jest opcja … Nie ma jej w oknie „Zaawansowane opcje”.”
- `docs/PORADNIK-GRACZA/12-dyplomacja.md` §81.2: „…najwyżej **2** sojusze z innymi komputerami naraz.” → „…najwyżej **2** sojusze naraz z innymi stronami liczonymi do limitu: z innymi komputerami **i z graczem**. Sojusz z graczem zajmuje miejsce w tym samym limicie co sojusz z komputerem. Miasta-państwa do limitu się nie liczą.”
- `gra/src/data/wikiBundle.json`: te same trzy podmiany (każda 1 trafienie). Bundle zmieniony ręcznie, bo w tej rundzie nie ustalono bezpiecznego skryptu regeneracji; treść identyczna ze źródłem.

## 4. Testy

- Parsowanie `gra/src/data/wikiBundle.json` (python json): OK.
- `git diff --check`: OK.
- Strażniki tekstu (`civpedia-glod-karencja-tekst-guard-test.cjs`, `civpedia-okno-laski-zapis-tekst-guard-test.cjs`) i `tsc` NIE uruchomiono: worktree nie ma `gra/node_modules` (brak esbuild, potwierdzone w audycie). Nie instalowano zależności. NIE ZMIERZONO, do uruchomienia przez FC po `npm ci --ignore-scripts` w gra/.
- Nowy test `gra/tools/wiki-rules-text-guard-test.cjs` NIE został napisany w tej rundzie (zakres obrony = trzy zarzuty audytu). Wymaga osobnej rundy operatora.

## 5. Uwagi dla orkiestratora

- Kolizja numeracji §61 w Części X została usunięta; Evaluator powinien przejrzeć §65a, §100.5 i §81.2 oraz bundle.
- P1 (R08, R19) i P2 (R01, R04, R07, R10, R14, R15, R17, R24, R27, R28) nie są objęte tą rundą.

NASTĘPNY KROK: Evaluator rundy 2 (przegląd zmian §65a/§100.5/§81.2 i bundla).
DEPLOY/PUSH: NIE WYKONANO
