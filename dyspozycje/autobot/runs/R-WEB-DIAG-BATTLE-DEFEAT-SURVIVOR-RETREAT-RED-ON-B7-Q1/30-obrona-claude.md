# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — obrona Operatora, runda 2/5 (odpowiedź na zarzuty Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w tescie)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: rozstrzygnąć, czy czerwień testu „przegrani odchodzą 2 heksy dalej" na B7 (ebfb05805) to zamierzony skutek Q107=A, czy regresja; zmierzyć skalę baza (886a4736a) vs B7.
ZMIANY/COMMIT: tylko katalog runs/R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1/ (ten raport + pomiary/). Brak zmian w gra/ i w tescie.
BAZA KODU: kandydat 980c882d6 (raport); pomiary na kopiach `git archive` poza repo: baza = 886a4736a gra/, B7 = ebfb05805 gra/ (node_modules z kopii vb-lakes-base, tylko zależności).

## Odpowiedzi na zarzuty Evaluatora

| nr | zarzut | decyzja | dowód |
|---|---|---|---|
| 1 | brak dwóch niezależnych przebiegów 10 ziaren i load average; rozbieżność 0/10 w obronie | PRZYJĘTE — wykonane ponownie | Dwa nowe, sekwencyjne, czyste przebiegi field/skip siege=false, ziarna 1–10, na obu wersjach: `pomiary/r3base-skip-s0-seed*.json` (baza) i `pomiary/r3b7-skip-s0-seed*.json` (B7). Load average (`uptime`) przed/po przebiegu: baza 3,99→4,97; B7 4,73→5,98 (1-min). Rozbieżność 0/10 NIE REPRODUKUJE SIĘ: obie moje serie zgadzają się z `pomiary/base3-*` i `pomiary/b7-*` co do ziarna (patrz tabela niżej). Źródło 0/10 z obrony NIE WYJAŚNIONE (nie mam jej surowych plików). |
| 2 | brak przyczyn zgonów (zwarcie/salwa/pościg) i morale; oblężenie w AUTO, cap, instant NIE ZMIERZONO | PRZYJĘTE — NIE ZMIERZONO w tej rundzie | Wymaga kopii entry z hookami w battleScene.ts; nie wykonane (zakres diagnozy 2/5). Przyczyna zastoju oblężenia nadal nieustalona (hipotezy B2/B4 bez dowodu). |
| 3 | base-auto bez pola `rounds` | PRZYJĘTE — częściowo naprawione | Kopia 886a4736a ma entry bez `rounds` (nowe serie r3base też nie mają pola). Liczba rund NIE jest porównywalna między wersjami; porównanie opiera się na zwycięzcy i liczbie ocalałych. |
| 4 | brak konkretnej nowej asercji | PRZYJĘTE — propozycja niżej | Zob. „Propozycja asercji”. Test NIE zmieniony (zakaz z dispatchu). |
| 5 | poziom maksymalny NIE ROZSTRZYGNIĘTY | PRZYJĘTE — wyjaśnienie niżej | Scenariusz field/skip nie ma suwaków; pomiar wykonany na jedynym wejściu testu. Oblężenie (atkhp=1, defhp=0.04) nie zmieniane. |

## Pomiar r3 — pole, skip, siege=false, ziarna 1–10 (sekwencyjnie, jeden Chromium)

Surowe dane: `pomiary/r3base-skip-s0-seed{1..10}.json`, `pomiary/r3b7-skip-s0-seed{1..10}.json`.

| ziarno | baza r3: zwycięzca / ocaleli przegranego (odległość) | B7 r3: zwycięzca / ocaleli przegranego (odległość) | zgodność z r1 (`base3`/`b7`) |
|---|---|---|---|
| 1 | obrońca / 0 | obrońca / 0 | tak |
| 2 | obrońca / 0 | obrońca / 3 (2,2,2) | tak |
| 3 | obrońca / 1 (2) | obrońca / 3 (2,2,2) | tak |
| 4 | obrońca / 0 | atakujący / 0 | tak |
| 5 | atakujący / 0 | obrońca / 0 | tak |
| 6 | atakujący / 0 | obrońca / 5 (2,2,2,2,2) | tak |
| 7 | atakujący / 0 | obrońca / 3 (2,2,2) | tak |
| 8 | obrońca / 1 (2) | obrońca / 0 | tak |
| 9 | obrońca / 1 (2) | atakujący / 0 | tak |
| 10 | atakujący / 0 | obrońca / 0 | tak |

Podsumowanie r3 (10 ziaren): baza — ocaleli łącznie 3, bitew z ocalałym 3/10, zwycięzca obrońca 6, atakujący 4. B7 — ocaleli łącznie 14, bitew z ocalałym 4/10, zwycięzca obrońca 8, atakujący 2. Wynik identyczny z r1, więc pomiar jest powtarzalny (harness deterministyczny per ziarno). Odległość odwrotu ocalałych zawsze 2 heksy.

Zastrzeżenie: w kopii bazy nie ma instrumentacji `rounds` (pkt 3 zarzutów), więc kolumn rund nie podaję dla bazy.

## Propozycja asercji (zarzut 4; do decyzji orkiestratora, NIE wpisana do testu)

Zmierzone na ziarnie 1: 0 ocalałych przegranego w bazie (r1 i r3) i na B7 (r1 i r3), przy zwycięstwie obrońcy. Komentarz testu („ziarno 1 → 1 ocalały po integracji PURSUIT_REPLAN”) NIE zgadza się z pomiarem na żadnej z wersji — komentarz jest nieaktualny.

Proponowana zmiana wyłącznie dla przypadku `{ siege: false, mode: 'skip', seed: 1 }`:

```
ok = r.loserSurvivorsExported === 0 && r.loserOnMap === 0 && r.loserDeadStillOnMap === 0
```

(zamiast `loserSurvivorsExported > 0`). Ziarna 2–10 bez zmian: tam asercja kierunku i odległości 2 jest ostra i zielona na B7 (4 bitwy z ocalałymi, wszystkie na odległości 2). Uwaga: taka asercja zachowuje sens tylko jako „spójność” (zero ocalałych jest oczekiwane na tym ziarnie), a nie dowód zachowania ocalałych.

## Odpowiedź na GOAL (zaktualizowana)

1. Pole (skip, siege=false): skala ocalałych przegranej armii rośnie z 3/280 (baza) do 14/280 (B7), czyli z ok. 1% do 5% przegranych. W B7 zginie 82–100% przegranych w każdej bitwie. Zgadza się to z Q107=A („zwykle ginie, bo zwycięzcy ją doganiają”) co do skali: „zwykle", nie „zawsze". Czerwień testu wynika z oczekiwania na ziarnie 1 (0 ocalałych na obu wersjach), a nie z zmiany zachowania na tym ziarnie.
2. Oblężenie (siege=1, skip, ziarna 1–10; r1, NIE powtórzone w r2): na B7 10/10 bitew kończy się w limicie 150 rund bez rozstrzygnięcia, w bazie 4/10 rozstrzyga się po 34 rundach z eliminacją przegranego. Nie objęte Q107=A i wygląda na regresję (błąd gry), przyczyna NIE ZMIERZONA (zob. zarzut 2).
3. Test nie łapie oblężniczego stallu: gałąź `isDraw` akceptuje remis jako zgodny.

## Rekomendacja

- (a) Pole: zmienić oczekiwanie przypadku ziarna 1 na zero ocalałych (propozycja wyżej) — tylko po zgodzie orkiestratora, w osobnej rundzie. Skala jest zgodna z Q107=A.
- (b) Oblężenie: traktować jako kandydat błędu gry; następna runda (3/5) z instrumentacją zgonów i rund (ziarna 1 i 5, baza vs B7) oraz bisect B2→B4. Nie zmieniać testu przed wskazaniem commita.
- (c) Pytanie ABC do właściciela: nie w tej rundzie.

## Czego NIE zmierzono

- Przyczyny zgonów i morale w chwili śmierci (zarzut 2) — NIE ZMIERZONO.
- Oblężenie w AUTO, cap, instant — NIE ZMIERZONO w tej rundzie.
- Oblężenie w r2 nie powtórzono (wynik r1 stoi jako dane historyczne).
- Źródło rozbieżności 0/10 z obrony r2 — NIE WYJAŚNIONE (nie reprodukuje się w moich dwóch seriach).
- Poziom maksymalny (zarzut 5): scenariusz field/skip nie ma suwaków trudności/kosztów; pomiar wykonany na jedynym wejściu testu (domyślne parametry). Oblężenie z atkhp=1 i defhp=0.04 jest parametrem testu, nie zmierzonym maksimum. NIE ROZSTRZYGNIĘTE — orkiestrator decyduje, czy poziom testu uznać za maksymalny.
- Dlaczego test na bazie (886a4736a) raportowano jako rc=0, skoro w obecnej kopii bazy ziarno 1 daje 0 ocalałych: prawdopodobnie przypadek ziarna 1 nie istniał w teście bazy (dopisany w kandydacie); NIE ZWERYFIKOWANO bezpośrednio (nie uruchamiano pełnego testu).

## BLOKADY

- Brak. Kopie gra/ poza repo usunąć po zakończeniu (katalogi /home/user/vb-r3-base, /home/user/vb-r3-b7; node_modules to dowiązanie do vb-lakes-base, nie kasować źródła).

## RUNDY

2/5 (obrona r2; po zarzutach Evaluatora).

## NASTĘPNY KROK

Orkiestrator: decyzja o rundzie 3 (zgony + oblężenie w AUTO/cap/instant + bisect B2→B4) albo o zmianie asercji ziarna 1 (propozycja wyżej) — wybór orkiestratora, nie Operatora.

DEPLOY/PUSH: NIE WYKONANO
