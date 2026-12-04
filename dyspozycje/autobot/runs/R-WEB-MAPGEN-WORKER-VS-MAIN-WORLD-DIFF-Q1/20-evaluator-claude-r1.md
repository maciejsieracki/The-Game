# R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1
GOAL: ustalić, dlaczego to samo ziarno daje różny świat w Workerze i w wątku głównym; którą ścieżką gra generuje świat graczowi; czy po poprawce determinizmu (kandydat 227ffc9e1) ziarno daje ten sam świat niezależnie od ścieżki (Q59).
KANDYDAT OCENIANY: 2dbd66494 (baza 227ffc9e1c8de8cec8ff3a8dd4273893a4ba0689)

ZMIANY/COMMIT: allowlista OK — `git diff --name-only 227ffc9e1..2dbd66494` = tylko `10-operator-claude.md` i `dowod-kopia-przed-poprawka-sort.diff` w `runs/R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1/`. Zero zmian w `gra/` (diff `-- gra` pusty), brak osłabionych testów, brak zmian logiki gry. Ten raport: jedyny dodany plik.

## Niezależne odtworzenie (moje, własny build z 2dbd66494 = src 227ffc9e1)

Narzędzie: `seed-world-probe.cjs` z gałęzi dispatchów (kopia tymczasowa, usunięta), Chromium headless, worker vs `FORCE_MAIN=1`, 2 przebiegi na tryb, gęstość domyślna (patrz uwaga 4).

| ziarno | worker 1 / 2 | main 1 / 2 |
|---|---|---|
| 123 | 0bcd203d / 0bcd203d | 0bcd203d / 0bcd203d |
| 42 | 49bf74cd / 49bf74cd | 49bf74cd / 49bf74cd |
| 777 | b855333d / b855333d | b855333d / b855333d |

Wszystkie 12 przebiegów zgodne i równe wartościom raportowanym przez Operatora (0bcd203d, 49bf74cd, b855333d) — odtworzone.

## Własna mutacja (inna niż Operatora)

Cofnąłem WYŁĄCZNIE dwa miejsca w `gen-helpers.ts` (`sortByKeyWithRandomTiebreak` → `mouths.sort(... rand() ...)` w tryPlaceMainRiverFromCoast i bootstrapMainRiversFromCoast; clusters.ts bez zmian), build do /tmp, 1 przebieg na tryb:

| ziarno | worker | main | wynik |
|---|---|---|---|
| 123 | a34fa6f1 | 9b838b41 | RÓŻNE |
| 42 | d7e195f6 | fd3c7c89 | RÓŻNE |

Mutacja daje różnicę Worker vs main (czerwone), a kandydat — zgodność (zielone). Mechanizm „rand() w komparatorze sort" potwierdzony niezależnie, już dla samych dwóch miejsc gen-helpers (Operator cofał cztery). Worktree po mutacji przywrócony (`git checkout`).

## Bramki

- `npx tsc --noEmit` (TS projektu): 0 błędów (puste wyjście).
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6 — zgodne z punktami odniesienia.
- Testy tematu: brak (zero zmian kodu, Operator słusznie nie dodał testu). map-gen-regression-test i unit-power-test nie uruchamiane (kod gry nieruszony; NIE ZMIERZONO).

## ZARZUTY

1. (kryterium binarne, krok 2, `10-operator-claude.md` §Warstwy) Rozbicie na warstwy jest niepełne: brak „pierwszego różniącego się pola/heksa" z porównania JSON-ów map. Operator sam pisze „terren vs rzeki vs nakładki NIE ZMIERZONO"; podał tylko hashe zbiorcze (hexes/rivers/starts) i to tylko na kopii z kopią-instrumentacją. Dispatch wymagał porównania JSON-ów po generacji. Waga: średnia (mechanizm i tak udowodniony mutacją).
2. (krok 2/3, reprodukowalność) Instrumentacja `[WVM-HASH]` i wynikowe JSON-y hashy mapy nie zostały zacommitowane (raport: „tylko w kopii roboczej, usunięta"); allowlista przewidywała `gra/tools/worker-vs-main-*.cjs`, nic nie dodano. Tabele hashy mapy/rzek/startów (6fc0b5d1 itd.) są dla recenzenta nieweryfikowalne z artefaktów. Zweryfikowałem tylko md5 świata (zgodne). Waga: niska–średnia.
3. (krok 1, odtworzenie różnicy z r4) Raport przyznaje, że md5 kopii przed poprawką NIE są równe wartościom r4 (199a912c/7f854b50 itd.), tylko „wzorzec"; baza r4 była starsza, więc dokładne odtworzenie liczb r4 nie nastąpiło. Moja mutacja również nie odtwarza liczb r4 (inne hashe). Waga: niska; wniosek jakościowy poparty.
4. (krok 3, zakres dowodu) Wiązanie z JIT/liczbą wywołań komparatora (16 vs 17) jest tylko cytowane z SEED1ND r3, nie powtórzone; dowód to wyłącznie przełączenie kodu. Dodatkowo kopia przed poprawką przy MAX/123 NIE dała różnicy (1 para) — Operator to zapisał. Moje zgodności 12/12 mierzyłem tylko przy gęstości domyślnej, nie MAX (Operator ma 123/42 MAX zgodne); wobec ZASADY TESTOWANIA (maksimum) moja własna weryfikacja na MAX NIE ZMIERZONO. Waga: niska.
5. (krok 5 / Q59) Odpowiedź „TAK" opiera się na 3 ziarnach (123, 42, 777; 777 tylko w 1 przebiegu u Operatora) i jednej maszynie/Chromium; zastrzeżenie jest uczciwie zapisane w raporcie, ale „TAK" nie obejmuje innych ziaren ani silników — orkiestrator nie powinien przedstawiać go właścicielowi jako gwarancji. Waga: informacyjna.

Brak zarzutów o: wykroczenie poza allowlistę, zmianę testów/progów, zmianę gra/data, nazwanie wyniku „artefaktem sondy", użycie zakazanych narzędzi.

## BLOKADY
Brak.

## RUNDY
Evaluator, runda 1/5. Nie wydaję werdyktu końcowego (zarzuty idą do obrony/FC).

## NASTĘPNY KROK
Obrona (Haiku) odpowiada per zarzut; Final Control rozstrzyga. Zarzuty 1–2 można zamknąć dopisaniem rozbicia warstw (porównanie JSON-ów map) i zacommitowaniem narzędzia/instrumentacji.

DEPLOY/PUSH: NIE WYKONANO
