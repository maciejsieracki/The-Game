# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — Final Control (runda 4, po obronie r3)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w `gra/` i w testach gry)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (remis po 150 rundach) i rozstrzygnąć (a) zamierzone wg M1/M2, (b) błąd, (c) pułapka dla gracza.
ZMIANY/COMMIT: kandydat `d9b203f6ad25433b1b5ba4bfc94e4954c3fccefa`. Względem `origin/main` (8490ea96e, merge-base kandydata) zmienia WYŁĄCZNIE pliki pod `dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/` (0 plików poza allowlistą; `gra/` identyczne z main). Ten raport: jedyny plik tego commitu FC.

## 1. Weryfikacja kandydata

- `git merge-base --is-ancestor ebfb05805 d9b203f6a` = NIE (kod 1). To oczekiwane, nie wada: ebfb05805 to B7 (gałąź `autobot-wip/INTEG-B7-r1`), osobna linia od `origin/main` (merge-base ebfb05805..main = 886a4736a). Kandydat wyrasta z main 8490ea96e. Pomiary dotyczą B7, więc `gra/` kandydata (= main) NIE jest drzewem pomiarowym — obrona to jawnie odnotowuje (pkt „Uwaga o bazie pomiaru”). Wniosek dla orkiestratora: poprawka z tej diagnozy (jeśli zatwierdzona) musi być robiona na B7 / po integracji B7, nie na dzisiejszym main.
- `git diff --name-only origin/main d9b203f6a`: tylko `runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-.../**`. `git diff --check` zgłasza wyłącznie końcowe spacje wewnątrz plików `.diff` (treść diffów, bez znaczenia).
- Granice §9: brak `npm run build/dev`, brak zmian w `WERSJE.md`, brak push/deploy, brak sekretów w zmienionych plikach (przejrzane nazwy i raporty).

## 2. Własne bramki (kopia `gra/` z ebfb05805 poza repo, `/home/user/vb-siege-fc`, node_modules z kopii, Node z środowiska)

| bramka | wynik (surowe) | punkt odniesienia |
|---|---|---|
| `tsc --noEmit` na B7 (ebfb05805) | 1 błąd: `src/ui/eventViewport.ts(38,24) TS2488` | przedistniejący na B7; naprawiony w main (bb13156cf, `eventViewport.ts` różni się o 1 linię) |
| `tsc --noEmit` na `gra/` kandydata (= main) | exit 0, 0 błędów | 0 |
| `logic-test` | 213/213 | 213/213 |
| `tech-tree-test` | 20 pass, 0 fail | 20/20 |
| `research-test` | 33/33 | 33/33 |
| `unit-replace-test` | 21/21 | 21/21 |
| `combat-test` | 6/6 | 6/6 |
| `unit-power-test` | 6 pass, 0 fail | 6/0 |

Bramki gry dotyczą B7, bo tam leży badany kod; błąd tsc na B7 nie ma związku z tematem.

## 3. Test czerwony → zielony — uruchomiony niezależnie

`bash pomiary/r3/src/r3-p1-red-green.sh <kopia gra B7> <out>` (poziom maksymalny wg zasady: atkhp=1, defhp=0.04, siege=1, preset oblezenie_duze, tryb skip). Surowe wyjście:

```
RED   A1 base seed3: remis, 150 rund, 28/27      GREEN A1 p1 seed3: atakujacy, 27 rund, 28/0
RED   A1 base seed5: remis, 150 rund, 28/27      GREEN A1 p1 seed5: atakujacy, 27 rund, 28/0
RED   A2 base seed1: 1 strzelec, 4 strzaly       GREEN A2 p1 seed1: 8 strzelcow, 33 strzaly
RED   A2 base seed3: 1 strzelec, 4 strzaly       GREEN A2 p1 seed3: 6 strzelcow, 13 strzalow
RED   A2 base seed5: 1 strzelec, 2 strzaly       GREEN A2 p1 seed5: 8 strzelcow, 18 strzalow
WYNIK: 5 asercji czerwonych   (wszystkie 5 to warianty `base`; wszystkie 5 `p1` zielone)
```

Zgodne 1:1 z deklaracją obrony. Uwagi: (i) skrypt kończy się kodem 1 z założenia (baza ma być czerwona) — to artefakt diagnozy w `runs/`, nie bramka w `gra/tools`; (ii) przy poprawce trzeba będzie napisać właściwy test w repo (zielony dopiero po poprawce).

Kod: sprawdziłem w `battleScene.ts` @ ebfb05805 ścieżkę z raportu: `_rangedForwardStep` l. 7172, `stepAllowed` l. 7185–7187, `if (!stepKey) { done(); return; }` l. 7197, `_siegeApproachRestricted` l. 8369–8378 (strzelec pominięty, piechota wręcz i konnica blokowane), `_rangedFiringStepStaysBehindMelee` l. 8722–8736 (kandydat 37 > najmniej zaawansowana Hastati w kolumnie 36 → false). Mechanizm opisany przez Operatora zgadza się z kodem.

Surowe pliki K4 i kontroli zgodne z tabelami raportu 10: B7 z machinami 62/62/62 rund (34/0), baza 48/46/59 (32–33/0); kontrola B7 remis 150 (28/27) ×3, baza 34 rundy (28/0) ×3. K4 sam NIE powtórzony przeze mnie (wymaga edycji presetu) — przyjęty z surowych plików.

## 4. Werdykt per zarzut

| nr | zarzut | obrona | werdykt FC |
|---|---|---|---|
| 1 | brak testu czerwony→zielony dla P1 | przyjęty, dodany `r3-p1-red-green` | ODDAL — zamknięty; wynik odtworzony przeze mnie 5 RED / 5 GREEN |
| 2 | szkic ABC nie spełnia zasad | przepisany | ODDAL z uwagą — struktura zgodna z pkt 3 zasad (ID, sytuacja, cel, powód, A/B/C po 2 za i 2 przeciw, konsekwencja implementacyjna i testowa, rekomendacja). Wymaga turnieju C-018 PRZED pokazaniem właścicielowi, oraz poprawki liczby (pkt 5) |
| 3 | luki pomiarowe | przyjęty jako luki | ODDAL (uwaga) — AUTO, kampania AI, `rounds` dla commitów pośrednich, K4 powtórzony: NIE ZMIERZONO; K5/„brak zawieszenia kampanii AI” to wniosek z kodu, nie pomiar. Raport to jawnie oznacza |
| 4 | ryzyko P1 na ziarnie 1 nieważone | przyjęty, dopisane do pytania | NAPRAW w tekście pytania (nie FAIL): podane liczby strat są błędne, patrz pkt 5 |
| 5 | nieścisłość „połowa armii” | poprawiona na 12/28 (+8 konnicy) | ODDAL — zamknięty |

## 5. NOWE znalezisko FC: liczba „8 z 10 łuczników atakującego ginie” jest nieprawdziwa

Obrona opiera się na polu `dead` (sama zaznacza, że „NIE WYJAŚNIONE”, a mimo to wpisuje „8 z 10” jako fakt do pytania do właściciela, wariant A). Sprawdziłem na surowych `p1-seed*.json` zestawienie pól `dead`/`routed` z listą `exportedIds` (jednostki faktycznie na mapie po bitwie):

| ziarno | wariant | łucznicy atakującego: na mapie / z flagą dead | łucznicy obrońcy: na mapie / z flagą dead |
|---|---|---|---|
| 1 | P1 | **5 z 10 na mapie**, flaga dead = 8 (3 z nich nadal na mapie, rozbici) | 9 z 10 na mapie, flaga dead = 3 |
| 3 | P1 | 10 / flaga dead = 10 | 0 / 10 |
| 5 | P1 | 10 / flaga dead = 10 | 0 / 10 |
| 1,3,5 | baza | 10 / 0 | 10 / 0 |

Wniosek: pole `dead` w eksporcie oznacza „martwy lub rozbity” (zbiega się z `routed`), a nie „poległ”; to rozwiązuje zagadkę „dead nie zgadza się z atkOnMap” z obrony. Prawdziwy skutek P1 na ziarnie 1: atakujący traci 5 z 10 łuczników (zejście z mapy) plus 3 kolejnych rozbitych, obrońca traci ~1 łucznika (9 z 10 na mapie, 2 rozbitych), remis nadal. Zdanie „giną 8 z 10 łuczników” i „3 z 10 obrońcy” w pytaniu ABC trzeba zastąpić liczbami z mapy („5 z 10 opuszcza pole, 3 kolejnych rozbitych; obrońcom ubywa 1 z 10”). To zmienia siłę argumentu „przeciw” w wariancie A (strata jest mniejsza niż podano, ale nadal realna). Nie zmienia klasyfikacji ani wyników A1/A2 (oparte na `winner/rounds/attacks`).

## 6. Ocena klasyfikacji

Klasyfikacja (a)+(b) poparta: (a) piechota wręcz (Hastati po B3+zasięg 1) bez machin nie bije obrońców na murze — zamierzone M1/M2, z machinami szturm rozstrzyga się (K4: 62 rundy, B7); (b) bramka „strzelec czeka za linią piechoty” liczy za linię piechotę zamrożoną przez M2 — skutek uboczny dwóch reguł, nie decyzja właściciela; zmierzone: 12 z 28 jednostek atakującego (5 Hastati + 7 łuczników) nie rusza się od rundy 1, 4 strzały w 150 rundach; (c) pułapka dla gracza częściowa (150 rund bez wskazówki).

Poprawkę P1 oceniam jako dowód mechanizmu, nie gotową poprawkę: usuwa zastój na ziarnach 3 i 5 (27 rund, 28/0), na ziarnie 1 remis ze stratami.

## 7. UWAGI-DLA-ORKIESTRATORA

1. Przed turniejem C-018 poprawić liczby strat w pytaniu (pkt 5) — to jedyna rzecz blokująca wystawienie pytania.
2. Poprawka P1 dotyczy kodu B7 (`ebfb05805`), nie dzisiejszego main: nowy temat naprawczy (GAME) startować po integracji B7 (#405) albo na gałęzi B7; numery linii z raportu 10 dotyczą ebfb05805.
3. `tsc` na B7 ma 1 przedistniejący błąd TS2488 (`eventViewport.ts`), naprawiony na main (bb13156cf) — zniknie po integracji.
4. Nieprzydatne do bramek: pole `dead` w eksportach harnessu `r3-siege-entry` oznacza „martwy/rozbity”; nie używać go do liczenia strat.
5. Kopie robocze FC poza repo: `/home/user/vb-siege-fc` (usunięte po raporcie). Kopie operatora (`scratchpad/gra`, `scratchpad/rg-out`, `/home/user/vb-siege-r3`, `/home/user/vb-siege-base`) do sprzątnięcia przez orkiestratora.

BLOKADY: brak technicznych
RUNDY: 4/5 (zostaje 1)
NASTĘPNY KROK: integracja dokumentacji diagnozy (orkiestrator); korekta liczb strat w pytaniu ABC → turniej C-018 → pytanie do właściciela; po decyzji temat naprawczy P1 na B7 (test czerwony→zielony w repo).
DEPLOY/PUSH: NIE WYKONANO
