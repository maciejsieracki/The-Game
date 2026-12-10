# R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1 — obrona Operatora (runda 4 -> obrona)

STATUS: BLOCK (pomiar niekompletny; wynik P1 z ziarnem 4242 nie spełnia kryteriów dispatchu; P2, P3 i liczniki handlu NIE ZMIERZONO)
DOMAIN: GAME (pomiar; gra/ nietknięta)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: porównać bazę 12af28608 z kandydatem łańcucha niebitewnego 26724737a (pełne partie AUTO 60 tur, handel, sojusze, wojny) oraz sprawdzić etykiety handlu na żywo.
ZMIANY/COMMIT: tylko `runs/R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1/**` (skrypty pomiarowe, raport). gra/ bez zmian.
SHA pomiaru: 9184d153c (commit pomiarowy r4, NIE jest kandydatem gry; 26724737a NIE jest ancestorem 9184d153c — sprawdzone `git merge-base --is-ancestor 26724737a 9184d153c` = fałsz). SHA kandydata gry: 26724737a. Czubek tej obrony: patrz pole sha w odpowiedzi orkiestratora (commit obrony).

## Odpowiedzi na zarzuty Evaluatora

1. **P2 (render live, ≤2 PNG) niewykonany — PRZYJMUJĘ.** Brak *.png w 9184d153c i w tej obronie. Nie zmierzone w tej rundzie; wymaga osobnego przebiegu headless po zbudowaniu bundla (patrz pkt 4 i stan hosta).
2. **P3 (zapis/wczytanie z ofertą rudy żelaza) niewykonany — PRZYJMUJĘ.** NIE ZMIERZONO.
3. **Brak liczników handlu i umów AI↔AI/AI↔gracz — PRZYJMUJĘ.** Potwierdzone: `summary.json` ma `aiOffersRejectAttempts: 0`, a `counters` nie zawiera żadnego licznika transakcji. Nagłówek „PASS-WITH-NOTES” w poprzedniej wersji raportu był zawyżony; obecny STATUS to BLOCK. Brak haka liczników w gra/ jest zakazany w tym temacie (decyzja B1), więc to jest luka wykonania, nie decyzja o wyniku.
4. **Ustawienia nie na maksimum — PRZYJMUJĘ (z dowodem na przyczynę).** Dowód w kodzie:
   - `gra/src/main.ts:35695-35730` (hook `__nnsMeasureDebug.startGame`) buduje obiekt `advanced` z hardcodowanymi polami i **nie przekazuje `diplomacyWarLevel`**; parametr `--diplo` z `run-alliances.cjs:331` jest więc ignorowany. Stąd readback `diplomacyWarLevel: "latwa"` (domyślne `gra/src/ui/newGameFlow.ts:311`, normalizacja `:415-416`).
   - Hook nie przekazuje też `mapSize` (domyślne `'Standardowy'`), a harness zapisuje `mapSizeArg: 'Standardowy'` na sztywno (`run-alliances.cjs:692`). Mapa „Duży” NIE ZMIERZONO.
   - Uwaga: `--diplo trudna` w pliku `lane-r4.sh` jest poprawny jako zamiar, ale nieskuteczny; poprawka wymaga zmiany hooka w `gra/src/main.ts` (poza zakresem tego tematu) albo patcha bundla na kopii obu wariantów identycznego. Nie wykonano — patrz „Stan hosta”.
   - Poziom maksymalny ustawiony w dispatchu, o ile hook go przyjmuje: trudność AI = Trudny (działa: readback `difficulty: hard`), koszt jednostek = Wysoki (działa: `kosztJednostekPace: wysoki`), dyplomacja = Trudna (NIE działa, patrz wyżej), suwak puli Pracy 100% (NIE ustawiony w hooku; NIE ZMIERZONO), mapa = Duży (NIE działa; NIE ZMIERZONO), 8 cywilizacji AI (działa: `civTypesArg: 8`).
5. **Jedno ziarno, jedna próba; ziarno 7 niezmierzone; wallSec 392 vs 353 s — PRZYJMUJĘ.** Dowód: `wyniki-*-summary.json` (`seed: 4242`, `wallSec`), brak wyników dla ziarna 7. Mediana czasu tury NIE ZMIERZONO. Różnice czasu nie są wnioskiem o wydajności.
6. **Bundle „nie da się zweryfikować” — CZĘŚCIOWO ODRZUCAM (z dowodem), a skrypty PRZYJMUJĘ.**
   - Odrzucam twierdzenie, że weryfikacja bundli była niewykonalna: w `/home/user/vb-base/index.html` jest `teren:"Wybrzeże lub morze"` (0 trafień dla literalnego UTF-8 „Wybrzeże”, bo bundle zapisuje znaki jako escape `\uXXXX`), a w `/home/user/vb-cand/index.html` jest `teren:"Płytkie morze lub morze"`. Różnica jest rozstrzygająca: baza ma „Wybrzeże”, kandydat „Płytkie morze”. Weryfikacja przez grep literalnego UTF-8 dała błędny wynik „0 trafień”, bo nie uwzględniła escape'ów.
   - Akceptuję: `lane-r4.sh` i `lanes-r4-seq.sh` miały na sztywno ścieżki do worktree `wf_651a8a3c-959-1` i `wf_9db7225a-7c4-1`, więc wynik nie był odtwarzalny bez przepięcia. **Naprawiono w tej obronie**: skrypty używają katalogu własnego (`dirname`) oraz zmiennych `GRA_DIR`, `PW`, `CHROME_PATH`, `BASE_GRA_DIR`, `CAND_GRA_DIR`, `OUT_ROOT`, `PROF_ROOT`. Brak wartości → skrypt kończy się czytelnym błędem.
   - Pozostaje: `summary.json` wskazuje `mapHash: null` i brak sumy kontrolnej bundla w raporcie; hash mapy nie był zbierany (`--hash 0`).
7. **Mylące SHA — PRZYJMUJĘ.** Dodano w nagłówku jednoznaczne rozdzielenie: SHA pomiaru 9184d153c (nie kandydat), SHA kandydata gry 26724737a (nie ancestor 9184d153c, sprawdzone `merge-base --is-ancestor`).

## Wyniki P1 (ziarno 4242) — bez zmian względem poprzedniej rundy, z jawnym zastrzeżeniem

Dane z `pomiary/wyniki-*-summary.json` i `*-analiza.json` nie uległy zmianie. Dla ziarna 4242 nie widać różnic w sojuszach i wojnach (1 sojusz AI↔AI para 4-7 t56; wojny AI↔AI 2/1 w t40/t60). Te liczby **nie rozstrzygają** kryterium „bez regresji” dla handlu, bo liczniki handlu nie istnieją, a ustawienia nie są na maksimum (dyplomacja „latwa”, mapa Standardowy). Werdykt: **NIE ROZSTRZYGNIĘTO** (nie „bez regresji”).

## Stan hosta (dlaczego nie przeprowadzono ponownego pomiaru w tej obronie)

- Średnie obciążenie hosta w chwili obrony: 11,35 (1 min), 9,68 (5 min) — inne procesy; poprzednie przebiegi kończyły się crashem Chromium przy przeciążeniu.
- Pomiar 60-turowy trwa ok. 6–7 min na parę (392 s / 353 s), a pełne maksimum wymaga zmiany hooka w `gra/` (poza tematem) lub patcha bundli.
- Wolne miejsce: 4,9 GB (`df -h /`).
Nie uruchomiono nowych przebiegów; poprzednie logi i wyniki są zachowane.

## Liczby z surowego wyjścia

- `summary.json` (cand, s4242): `wallSec 353`, `stop null`, `endTurn 60`, `counters.aiOffersRejectAttempts 0`, `readback.settings.diplomacyWarLevel "latwa"`, `difficulty "hard"`, `kosztJednostekPace "wysoki"`, `mapSizeArg "Standardowy"`.
- Bundle: `vb-base/index.html` 17 871 259 B, `vb-cand/index.html` 17 871 465 B; różnica treści w etykiecie morza (patrz pkt 6).

## BLOKADY

1. Liczniki handlu (łącznie i per surowiec), umowy AI↔AI i AI↔gracz: wymagają haka w `gra/` albo osobnego tematu pomiarowego (decyzja B1).
2. Ustawienia maksymalne: dyplomacja i mapa nie są przekazywane przez hook `__nnsMeasureDebug.startGame` (`gra/src/main.ts:35695`); suwak Pracy 100% nieustawiony.
3. Ziarno 7 i wielokrotne próby: brak czasu/zasobów hosta.
4. P2 (render live, ≤2 PNG) i P3 (zapis/wczytanie z ofertą rudy żelaza): NIE ZMIERZONO.
5. Mediana czasu tury: NIE ZMIERZONO.

## NASTĘPNY KROK

Osobny temat pomiarowy (nie w tym temacie, bo wymaga zmiany `gra/`): (a) hook `startGame` przyjmuje `diplomacyWarLevel`, `mapSize`, suwak puli Pracy; (b) hook liczników handlu; (c) po zbudowaniu bundla ponowny przebieg P1 na ziarnach 4242 i 7 przy maksimum, z sumą kontrolną bundla; (d) P2/P3 na tym samym bundlu. Do tego czasu wynik tematu pozostaje BLOCK.

DEPLOY/PUSH: NIE WYKONANO
