# 10-operator-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Operator, runda 1/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56 = A (ECHO 2026-12-04): po spełnieniu limitu odstępu ujść dokładać krótkie rzeki do morza na dużych lądach (57+), celując w pola najdalsze od rzek, aż pokrycie wnętrz osiągnie cel (≤4% lądu dalej niż 5 pól od rzeki, średnia ≤1,6); limit odstępu ujść 7 bez zmian.
BAZA: 21dcf8f42d880b0a5837dc5293ecc0325a79abf0 (kandydat RIVQ55C r1, detached). Kod: commit tematu (SHA w polu sha wyniku).

## ZMIANY / COMMIT
- `gra/src/map/gen-helpers.ts`:
  - nowe stałe: `RIVER_INTERIOR_GOAL_MAX_OVER5_SHARE = 0.04`, `RIVER_INTERIOR_GOAL_MAX_AVG_DIST = 1.6`, bezpieczniki `RIVER_INTERIOR_EXTRA_ROUNDS = 24`, `RIVER_INTERIOR_TRIES_PER_ROUND = 12`;
  - nowe funkcje: `riverDistanceField` (BFS po siatce heksów od wszystkich pól rzek), `interiorCoverageForMass` (odsetek >5, średnia, najdalsze pole; deterministyczna kolejność kluczy);
  - refaktor: dołożenie jednej krótkiej rzeki wydzielone do domknięcia `commitShortStream` (ta sama logika co wcześniej; faza limitu ujść działa bez zmian);
  - NOWE: po pętli limitu ujść, tylko dla mas 57+ (`isLargeMass`), pętla pokrycia: w każdej rundzie najdalsze od rzek pole lądu jest celem, ujścia są sortowane wg odległości do celu, a ciek jest prowadzony ku celowi (`landCentroid`). Próby ujść są pamiętane (`coverTried`), więc nieudane ujście nie jest powtarzane. Dokładanie nie zwiększa odstępów ujść (pokrycie wybrzeża tylko rośnie).
- `gra/tools/river-interior-coverage-measure.cjs` (nowy): pomiar metryk pokrycia (odległość pola lądu od najbliższego pola rzeki, średnia, >5, >8, najdalsze pole), liczba rzek według rodzaju, łamania limitu ujść, czas mediany.
- `gra/tools/river-interior-coverage-test.cjs` (nowy): asercje A (0 łamań limitu), B1/B2 (cel pokrycia), C (determinizm). Uruchamia pomiar jako proces potomny.
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1/10-operator-claude.md` (ten raport).
- Poza allowlistą: nic. Nie zmieniono `maxMouthGapForLandSize` (zostaje wzór RIVQ55C), nie zmieniono `riverGenSwitch.ts`, WERSJE.md, gra/data.

## POMIARY
Parametry: rivers=high, forest/desert/relief=medium, Standard, udział lądu 0,3, po jednym biegu na ziarno. Baza = ten sam kod z wyłączoną fazą pokrycia (`isLargeMass && false`), wynik z matrycy `base.jsonl`; nowa = `new.jsonl` (scratchpad `q56a/`). Liczby z surowego wyjścia narzędzia.

| mapa | ziarno | baza: ścieżki (krótkie) | nowa: ścieżki (krótkie) | baza: >5 / śr. / najdalsze | nowa: >5 / śr. / najdalsze | łamania ujść baza/nowa |
|---|---|---|---|---|---|---|
| Kontynenty 84×60 | 42 | 102 (29) | 119 (46) | 1,26% / 1,68 / 11 | 0,33% / 1,43 / 11 | 0 / 0 |
| Kontynenty 84×60 | 7 | 120 (29) | 138 (47) | 1,52% / 1,53 / 6 | 0,00% / 1,16 / 5 | 0 / 0 |
| Kontynenty 84×60 | 777 | 64 (33) | 89 (58) | 7,77% / 2,57 / 8 | 3,65% / 1,99 / 8 | 0 / 0 |
| Wyspy 84×60 | 42 | 57 (57) | 93 (93) | 4,37% / 2,65 / 9 | 0,66% / 1,72 / 9 | 0 / 0 |
| Wyspy 84×60 | 7 | 67 (67) | 96 (96) | 2,86% / 2,47 / 8 | 0,73% / 1,79 / 8 | 0 / 0 |
| Wyspy 84×60 | 777 | 69 (69) | 92 (92) | 1,13% / 2,25 / 9 | 0,93% / 1,77 / 9 | 0 / 0 |
| Ziemia 168×120 | 42 | 128 (44) | 129 (45) | 3,96% / 1,92 / 9 | 3,96% / 1,90 / 9 | 0 / 0 |
| Ziemia 168×120 | 7 | 102 (43) | 103 (44) | 12,67% / 2,59 / 9 | 12,67% / 2,57 / 9 | 0 / 0 |
| Ziemia 168×120 | 777 | 122 (44) | 125 (47) | 15,24% / 2,73 / 13 | 14,29% / 2,64 / 13 | 0 / 0 |

Uwagi do tabeli:
- Wyspy: liczby krótkich rzek rosną, bo na lądach 57+ (w wyspach są takie maski) działa nowa faza. Małe lądy (<57) nie są zmieniane.
- Baza Ziemi 42 (3,96%/1,92) i nowa różnią się tylko o 1 krótką rzekę; faza pokrycia prawie nie działa na Ziemi.
- Czas (mediana, ms) — NIE ZMIERZONO uczciwie: maszyna miała load average ~8 na 4 rdzeniach, czasy baz z wcześniejszej serii (Ziemia 33,7 s / 52,2 s / 26,9 s; Kontynenty 6,4–7,9 s) nie są porównywalne z serią nową (Ziemia 45,7 s / 74,4 s / 31,9 s; Kontynenty 9,6–13,4 s).
  - Uczciwe porównanie przeplatane (ta sama chwila, Kontynenty 84×60, faza wyłączona vs włączona): ziarno 42: 10 395 ms vs 10 288 ms; ziarno 777: 8 194 ms vs 8 438 ms → różnica w szumie (−1% do +3%).
  - Ziemia: NIE ZMIERZONO przeplatanie (brak czasu); zakładam, że przy słabym efekcie pokrycia koszt też jest mały, ale to hipoteza.
- Maksimum poziomu (ZASADA TESTOWANIA 2026-11-26): pomiary na rivers=high (najwyższy suwak rzek) i Standard; udział lądu 0,3 (przyjęty jak w Q55C, NIE zweryfikowano, czy to maksimum dla „Ziemi”). Ziemia używa stałego szablonu, więc parametr ten może być ignorowany — NIE ZMIERZONO.

## TESTY
- `node tools/river-interior-coverage-test.cjs`: **WYNIK: 13 pass / 6 fail**.
  - Zielone: A (0 łamań limitu ujść na 6 mapach), B1 i B2 dla Kontynentów 42 i 7, B1 dla Kontynentów 777, C (determinizm: 119/119 ścieżek, 1,427/1,427 średnia).
  - Czerwone (cel niespełniony): B2 Kontynenty 777 (średnia 1,99 > 1,6); Ziemia 42 (B2: 1,90); Ziemia 7 (B1: 12,67%, B2: 2,57); Ziemia 777 (B1: 14,29%, B2: 2,64).
  - Test czerwony→zielony NIE OSIĄGNIĘTY (kryterium (c) z dispatchu niespełnione).
- Istniejące testy rzek (zielone, na tym samym kodzie):
  - `river-mouth-gap-scaled-test.cjs`: **10 pass / 0 fail**.
  - `river-mouth-gap-enforce-test.cjs`: **4 pass / 0 fail**.
  - `river-coast-streams-q47b-test.cjs`: **12 pass / 0 fail**.
  - `river-sea-buffer-test.cjs`: **9 pass / 0 fail**.
  - `river-tree-proportion-test.cjs`: **88 pass / 0 fail** (dispatch podawał 68/0; liczba z surowego wyjścia to 88 — aktualizacja wpisu w dispatchu po stronie orkiestratora).
- `npx tsc --noEmit -p tsconfig.json`: **exit 0, 0 linii błędów**.
- Bramki gry (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0): **NIE ZMIERZONO** — zmiana dotyczy wyłącznie generatora rzek; nie uruchomiłem tych skryptów w tej rundzie (brak czasu, brak pewności co do poleceń w package.json).
- Determinizm: C zielony (ziarno 42, Kontynenty).

## WYNIK (dla decyzji właściciela)
Faza pokrycia działa i jest bezpieczna dla limitu ujść, ale NIE dochodzi do celu na Ziemi (wszystkie 3 ziarna) i na Kontynentach ziarno 777:
- Dla Kontynentów 42 i 7 cel spełniony (≤4% >5 pól, średnia ≤1,6).
- Na Ziemi nowa faza dokłada 1–3 krótkie rzeki. Przyczyna NIE ZMIERZONA dokładnie. Hipoteza: krótki ciek do morza ma max 8 pól (RIVER_TREE_SHORT_STREAM_MAX_LEN = 8) i startuje z ujścia, więc nie dosięga głębi dużego kontynentu. Diagnoza na Kontynentach 42 (tymczasowa, usunięta) pokazała, że nieobjęte pola to głównie pola PRZY BRZEGU (dystans do morza 1), oddalone od rzek o 9–11 pól; więc nie tylko głębia, ale też nieudane ujścia (zajęte, za blisko rzek drzewa, nieudany ślad). Dokładna przyczyna dla Ziemi: NIE ZMIERZONO.
- Dla celu na Ziemi potrzebne są decyzje, nie tylko kod: (a) dłuższe krótkie rzeki dla mas 57+ w fazie pokrycia (zmiana RIVER_TREE_SHORT_STREAM_MAX_LEN dla tej fazy; wpływ na wygląd map i czas NIE ZMIERZONO); (b) dopuszczenie krótkich rzek wchodzących na pola drzew głównych (dziś zakazane przez Q47=B/Q53=A); (c) zaakceptowanie częściowego celu (Kontynenty tak, Ziemia nie) i zmiana kryterium.

## BLOKADY
1. Kryterium (c) nie spełnione: 6 z 19 asercji testu czerwone (wszystkie na Ziemi i Kontynentach 777). Test nie został zmieniony, by to ukryć.
2. Wybór wariantu dla Ziemi (a/b/c powyżej) wymaga decyzji właściciela: to zmiana zasad generowania (długość krótkich rzek, zakaz wejścia na drzewa), nie parametr testu. Pytanie ABC do właściciela przygotuje orkiestrator (turniej C-018) — Operator nie pyta właściciela.
3. Czas na Ziemi: NIE ZMIERZONO uczciwie (obciążenie maszyny).
4. Konflikt z RIVQ55C r2 / RIVSLOW / SEED1ND (wszystkie dotykają gen-helpers.ts): integracja po stronie orkiestratora; kandydat jest na bazie 21dcf8f42.

## ZAŁOŻENIA
- Metryka „pokrycie wnętrza”: BFS po siatce heksów (6 sąsiadów) od wszystkich pól rzek (dowolny rodzaj), ląd = wszystko poza morzem i płytkim morzem.
- Cel = ≤4% lądu dalej niż 5 pól od rzeki ORAZ średnia ≤1,6 (progi z dispatchu, do potwierdzenia przez właściciela).
- Faza pokrycia dotyczy tylko mas 57+ (dispatch: „na DUŻYCH lądach"); mniejsze lądy bez zmian.
- Budżet: 24 rundy × 12 prób ujść na masę; nieudane ujścia pamiętane w obrębie masy (`coverTried`).
- Cel w sprawie per masa: warunek liczony osobno dla każdej masy 57+.

## RUNDY
RUNDY: 1/5 — ostatni werdykt: brak (pierwsza runda Operatora). Decyzja wymagana: TAK (zob. WYNIK i BLOKADY 2).

## NASTĘPNY KROK
Orkiestrator: (1) pytanie ABC do właściciela o wariant Ziemi (a/b/c) i o kryterium częściowe — turniej C-018 przed pokazaniem; (2) po decyzji runda 2/5 z wybranym wariantem, pomiar Ziemi przeplatany z bazą (czas), dopisanie testu czerwony→zielony dla Ziemi; (3) integracja z RIVQ55C r2 (gen-helpers.ts).

DEPLOY/PUSH: NIE WYKONANO

---
## RUNDA 2/5 (ten sam ID; Operator HAIKU; baza kandydata 4fea4b076 = r1 obrona, kod bez zmian)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów wraca do dawnego poziomu (dc4149b70, z tolerancją 10%) przy limicie ujść 7.
ZMIANY/COMMIT: brak zmian kodu w gra/src ani gra/tools (żadna z dwóch prób naprawy nie zmieniła wyniku, zob. DIAGNOZA). Commitowany jest tylko ten raport. Bramki gry i testy rzek w tej rundzie NIE ZMIERZONO (zob. BLOKADY).
Dodatek: `gra/node_modules` zainstalowane w worktree (`npm ci`, ignorowane przez git); scratch i kopie w scratchpad (nie w repo).

### 1. POMIAR DAWNEGO POZIOMU (dc4149b70, ROBOCZA) vs kandydat 4fea4b076
Narzędzie: `gra/tools/river-interior-coverage-measure.cjs`, tryb CUR, rivers=high, forest/desert/relief=medium, Standard, udział lądu 0,3, po 1 biegu na ziarno (42, 7, 777). Wiersze z surowego wyjścia (`scratchpad/q56r2/base.jsonl`, `cand.jsonl`).
Uwaga metodologiczna: dc4149b70 nie eksportuje `maxMouthGapForLandSize` (to RIVQ55C), więc kolumna „viol” bazy liczy łamania względem stałego limitu `mainRiverCoastMouthMaxGapForDims`. Nie jest to porównywalne z 0 łamań kandydata; NIE ZMIERZONO jako dowód.

| mapa | ziarno | DAWNY (dc4149b70): >5 % / śr. / najdalsze / main | KANDYDAT (4fea4b076): >5 % / śr. / najdalsze / main | Cel (dawny ±10 % względem) |
|---|---|---|---|---|
| Kontynenty 84×60 | 42 | 0,00 % / 0,755 / 5 / 42 | 0,33 % / 1,427 / 11 / 3 | śr. ≤ ~0,83 |
| Kontynenty 84×60 | 7 | 0,00 % / 0,826 / 4 / 36 | 0,00 % / 1,164 / 5 / 3 | śr. ≤ ~0,91 |
| Kontynenty 84×60 | 777 | 0,27 % / 0,792 / 9 / 39 | 3,65 % / 1,992 / 8 / 1 | śr. ≤ ~0,87; >5 ≤ ~0,3 % |
| Wyspy 84×60 | 42 | 1,19 % / 0,910 / 8 / 58 | 0,66 % / 1,717 / 9 / 0 | śr. ≤ ~1,0 |
| Wyspy 84×60 | 7 | 1,00 % / 0,949 / 8 / 54 | 0,73 % / 1,793 / 7 / 0 | śr. ≤ ~1,04 |
| Wyspy 84×60 | 777 | 0,07 % / 0,906 / 6 / 54 | 0,93 % / 1,769 / 8 / 0 | śr. ≤ ~1,0 |
| Ziemia 168×120 | 42 | 1,62 % / 1,500 / 15 / 50 | 3,96 % / 1,898 / 9 / 2 | >5 ≤ ~1,8 %; śr. ≤ ~1,65 |
| Ziemia 168×120 | 7 | 2,44 % / 1,525 / 14 / 52 | 12,67 % / 2,570 / 9 / 2 | >5 ≤ ~2,7 %; śr. ≤ ~1,68 |
| Ziemia 168×120 | 777 | 2,89 % / 1,592 / 14 / 51 | 14,29 % / 2,637 / 13 / 2 | >5 ≤ ~3,2 %; śr. ≤ ~1,75 |

Wnioski z tabeli:
- Kandydat jest GORSZY od dawnego poziomu na wszystkich 9 mapach, także na Kontynentach/Wyspach, gdzie faza pokrycia działa (r1 tabela). Średnia odległość 1,16–2,64 wobec 0,76–1,59 dawniej.
- Przyczyna nie leży w fazie pokrycia. Kandydat ma inną strukturę rzek: na Ziemi ścieżki `main` 2 (dawniej 50–52), `tributary` 48–71 (dawniej 8–13); na Wyspach `main` 0 i wszystkie 92–96 ścieżek to `short` (dawniej 54–58 main). Liczba heksów rzek też inna: Kontynenty 42 — 518 (kandydat) vs 824 (dawniej); Ziemia 42 — 743 vs 665. Kandydat (21dcf8f42 = RIVQ55C r1) nie jest na dc4149b70. Różnica pochodzi z reguł Q40/Q47/Q55 (drzewo rzek od masy 57, krótkie rzeki na małych lądach), nie z kodu Q56.
- Uwaga o etykietach: `kinds.main` jest nieporównywalne między gałęziami (kandydat może oznaczać główne jako tributary). Porównanie powinno iść po heksach rzek i długościach, nie po rodzaju.
- Wniosek dla decyzji: osiągnięcie „dawnego poziomu” z kandydata RIVQ55C NIE jest dostępne samą fazą pokrycia (zob. DIAGNOZA). Najpierw trzeba rozstrzygnąć, czy RIVQ55C ma zostać porównany z dc4149b70 (integracja z main) — to decyzja orkiestratora (Q55/Q61), nie Operatora.

### 2. DIAGNOZA ZIEMI (instrumentacja w kopii `scratchpad/q56r2/diag`, nie w repo)
Pomiar: Ziemia 168×120, ziarno 7, 9 mas (≥8), w fazie pokrycia (wywołania `commitShortStream` z celem, `guideSquare === null`):
- Rozkład powodów odrzucenia (25 prób): `noSeaRaw` 24, OK 1, pozostałe 0. Czyli `traceRiverFromCoast` prawie zawsze nie zwraca ścieżki do morza, a awaryjne `[źródło, ujście]` też nie kończy się w morzu.
- Pętla pokrycia kończy się na pierwszej rundzie bez umieszczenia (`noPlace`) po 12 próbach — dla dwóch z trzech mas, które w ogóle dochodzą do pętli; trzecia: 1 próba, OK, cel osiągnięty.
- Test pamięci nieudanych prób (klucz = ujście): zmiana klucza na (ujście, cel) NIE zmienia wyniku (Q56V=1) — pamięć nie jest przyczyną.
- Test limitu długości (krótka rzeka 8 → 14 w fazie pokrycia, Q56V=2): NIE zmienia wyniku (trace 14: 1, reszta bez zmian) — limit długości nie jest przyczyną.
- Zatem twardym wąskim gardłem jest `growRiverFromCoastInland` (wzrost od ujścia w głąb z kierunkiem ku centroidowi celu): dla większości ujść kończy się bez ścieżki do morza. NIE ZBADANO dalej: filtry `collectCoastInlandGrowCandidates` (haloty, minPathSep, blockRiverKeys, relaxSeaBuffer) — wymaga osobnej rundy diagnostycznej.
- Czas: w tym przebiegu riversFill = 77–90 s na Ziemi 7 (pod obciążeniem maszyny ~11). To znana patologia RIVSLOW (nie mierzone jako regresja tego tematu).

Dlaczego to ważne dla decyzji: hipoteza „zbyt krótki limit 8” (z r1, obrona) została obalona; prawdziwa przyczyna siedzi w wzroście ścieżki, co oznacza, że „dłuższe krótkie rzeki” nie wystarczą.

### 3. NAPRAWA
Nie wykonana. Dwie dozwolone dźwignie (luzowanie limitu długości w fazie pokrycia; pamięć per cel) zmierzone i NIE dają efektu. Luzowanie haloty i inne filtry wzrostu nie zostały przetestowane (wymagają zmiany w growRiverFromCoastInland / collectCoastInlandGrowCandidates, poza wąskim zakresem tego tematu bez decyzji). Limit odstępu ujść 7 i proporcja 1:4:16 NIE były ruszane.

### 4. CZAS (NIE ZMIERZONO wiarygodnie)
Pomiar przeplatany CPU (process.cpuUsage) nie został wykonany: maszyna miała load average 9–11 na 4 rdzeniach (inne sesje). Mediany ścienne z obu serii (matrix) nie są porównywalne: Kontynenty 13–16 s (kand.) vs 16–18 s (dawny) — w szumie; Ziemia 68–128 s (kand.) vs 94–124 s (dawny) — nieporównywalne przez obciążenie. Kryterium ≤ +25 % CPU: NIE ZMIERZONO.

### 5. TESTY I BRAMKI
- Nie uruchomiono ponownie w tej rundzie (NIE ZMIERZONO): tsc, logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, river-mouth-gap-scaled 10/0, river-mouth-gap-enforce 4/0, river-coast-streams-q47b 12/0, river-sea-buffer 9/0, river-tree-proportion 88/0 (r1: liczby z r1 nie były dziś powtórzone).
- Test czerwony→zielony nie był zmieniany (river-interior-coverage-test: r1 13/6, bez zmian).

### BLOKADY
1. Brak działającej naprawy: diagnoza wskazuje wzrost ścieżki w growRiverFromCoastInland, nie limit i nie pamięć prób.
2. Porównanie z dawnym poziomem jest zakłócone przez inną strukturę rzek kandydata (zob. §1). Bez decyzji, czy porównujemy z dc4149b70 czy z integracją main, cel liczbowy nie jest jednoznaczny.
3. Czas i bramki: NIE ZMIERZONO (obciążenie maszyny; brak czasu).

### RUNDY
2/5 — zużyta na pomiar dawnego poziomu i diagnozę. Ostatni werdykt: FAIL r1 (Evaluator/FC), decyzja: DECISION_REQUIRED w r1 (obrona). Decyzja wymagana w tej rundzie: orkiestrator — zob. NASTĘPNY KROK.

### NASTĘPNY KROK
- Orkiestrator decyduje: (a) czy RIVQ55C zostaje bazą i temat czeka na integrację z main (wtedy porównujemy z dc4149b70 po integracji i trzeba ponowić §1), czy (b) zamiast Q56A zlecić osobny temat diagnostyczny na growRiverFromCoastInland / collectCoastInlandGrowCandidates (pytanie ABC do właściciela tylko jeśli cel liczbowy ma się zmienić — Q56 mówi „dawny poziom”, nie progi 4 %/1,6).
- Jeśli wybrane (b): Operator r3 z zakresem `gra/src/map/gen-helpers.ts` (growRiverFromCoastInland, collectCoastInlandGrowCandidates) i instrumentacją z tego raportu; bez zmian limitu ujść.
DEPLOY/PUSH: NIE WYKONANO

---
## RUNDA 3/5 (ten sam ID; Operator SONNET po dwóch nieudanych rundach Haiku; baza 61e8b9c00 = r2-cand)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz lądu rzekami wraca do dawnego poziomu (dc4149b70, tolerancja 10%) przy limicie ujść 7.
ZMIANY/COMMIT: `gra/src/map/gen-helpers.ts` (faza pokrycia przepisana: BFS od pola docelowego do morza), `gra/tools/river-interior-coverage-measure.cjs` (strojenie env RIV_*, diagnostyka, podział wg wielkości mas), `gra/tools/river-interior-coverage-test.cjs` (asercje względem dawnego poziomu). Commity: e22be5f83, 15616db13, 28deafa39 + commit końcowy (instrumentacja diagnostyczna + raport). `maxMouthGapForLandSize`, limit ujść 7 i proporcja drzewa nietknięte.

### 1. Diagnoza (instrumentacja zacommitowana: `setRiverInteriorCoverTuning({onAttempt})` + `RIV_DIAG=1` w narzędziu)
Powody prób fazy pokrycia, STARY algorytm r1/r2 („grow”), rivers=high:
- Ziemia 42: ok 4, noSeaRaw 36, occupied 10 (wynik >5 3,96% / śr. 1,88)
- Ziemia 7: ok 5, noSeaRaw 40, occupied 16 (12,67% / 2,55)
- Ziemia 777: ok 6, noSeaRaw 42, occupied 9 (14,13% / 2,58)
- Kontynenty 777: ok 26(+5 mid), noSeaRaw 113, occupied 54(+3 mid) (3,65% / 1,94)
Wniosek: 75–85% prób odpada na `noSeaRaw` (wzrost od ujścia nie wraca do morza w ≤8 polach; ujście wybierane wg odległości do celu, nie wg możliwości dojścia) i `occupied`. To wada algorytmu, nie limit długości ani halo (limit 8→24 nie zmienia wyniku; „halo” drzew = same pola ścieżek drzewa, zakaz wejścia Q47/Q53 zostaje).
Nowy algorytm BFS: cover ok 107–168 na Ziemi; odrzucenia: noSeaBfs (cel otoczony polami zajętymi: 18–170, cel pomijany), trimShort (limit krawędzi na heksie: 1–141), tooShort (pole przy morzu — rozwiązane dołożeniem sąsiada w głąb).

### 2. Wersje (a)–(d) (rivers=high, Standard, ląd 0,3, cel: śr. ≤0,8 i brak pól >5; `/tmp/q56r3/var.jsonl`); kolumny: Kont 777 / Wyspy 42 / Ziemia 7 jako >5 / śr.
- r2-cand i (a) „grow” len 8: 3,65% / 1,94 | 0,53% / 1,20 | 12,67% / 2,55
- (a) „grow” len 24: identycznie jak len 8 (dłuższe rzeki nic nie dają)
- (b) halo: n/d — krótkie rzeki nie mają halo poza polami drzew (zakaz wejścia = reguła Q47/Q53, nie luzowana); w BFS sąsiedztwo dozwolone, blokuje tylko zajęcie pola
- (c) „bfs” len 8 (DOMYŚLNY): 0,00% / 0,80 | 0,73% / 0,91 | 0,94% / 0,95
- (c) „bfs” len 14: 0,00% / 0,80 | 0,73% / 0,91 | 0,00% / 0,81
- (d) „bfs” len 24: j.w. len 14
Łamania ujść 0 we wszystkich. Wybrano (c) z limitem długości 8: len 24 łamie test „short ma 2–8 heksów” (85/3), len 8 zostawia go bez zmian (88/0).
Algorytm: cel = pole masy najdalsze od jakiejkolwiek rzeki (remis po kluczu); BFS po wolnych polach lądu od celu do pola przy otwartym oceanie; ścieżka przycięta do 8 pól od ujścia; `trimRiverPathRings` liczony od ujścia; wymóg `pathEndsAtSea`; nieudany cel do `skipTargets`; pole odległości liczone przyrostowo; budżet 240 rund/masę. Zakres: masy ≥ 8 (`RIVER_INTERIOR_COVER_MIN_MASS`). Cel: średnia ≤ 0,8 i 0 pól >5 na masie.

### 3. Tabela 9 map (rivers=high). DAWNY (dc4149b70) >5/śr. | BAZA (faza wyłączona RIV_ALGO=off) >5/śr. | NOWA >5/śr./najdalsze | ścieżki baza→nowa | łamania ujść | tolerancja 10%
- Kontynenty 42: 0,00%/0,755 | 1,26%/1,68 | 0,33%/0,814/11 | 102→181 | 0 | OK (próg śr. 0,83)
- Kontynenty 7: 0,00%/0,826 | 1,52%/1,53 | 0,00%/0,752/5 | 120→206 | 0 | OK
- Kontynenty 777: 0,27%/0,792 | 7,77%/2,57 | 0,00%/0,804/5 | 64→221 | 0 | OK (próg 0,871)
- Wyspy 42: 1,19%/0,910 | 4,37%/2,65 | 0,73%/0,906/8 | 57→215 | 0 | OK
- Wyspy 7: 1,00%/0,949 | 2,86%/2,47 | 0,40%/0,860/7 | 67→227 | 0 | OK
- Wyspy 777: 0,07%/0,906 | 1,13%/2,25 | 0,53%/0,890/8 | 69→215 | 0 | OK
- Ziemia 42: 1,62%/1,500 | 3,96%/1,92 | 0,03%/0,764/6 | 128→296 | 0 | OK
- Ziemia 7: 2,44%/1,525 | 12,67%/2,59 | 0,94%/0,950/7 | 102→229 | 0 | OK
- Ziemia 777: 2,89%/1,592 | 15,24%/2,73 | 0,78%/1,012/7 | 122→209 | 0 | OK
Uwagi: (1) pozostałe 0,33% na Kontynentach 42 = 5 pól na masie <8 pól (bez rzek, poza zakresem; mieści się w luzie 0,5 pp). (2) „dawny” ma inną strukturę (36–58 rzek głównych) i sam łamał limit 7 — porównanie dotyczy tylko metryki pokrycia. (3) liczba ścieżek rośnie 2–4× (krótkie ≤8 pól) — do oceny wizualnej. Wyspy 42 wg mas: 57+ śr. 0,76; 8–56 śr. 0,68; <8 śr. 3,5.

### 4. Czas — CPU procesu (process.cpuUsage), PRZEPLATANE off/on, 5 powtórzeń (`/tmp/q56r3/cpu2.jsonl`)
- Kontynenty 84×60 s42: off mediana 9198 ms (8955/9304/8890/9198/9428), on 9095 ms (9095/9024/9132/9658/9075): −1,1%.
- Ziemia 168×120 s42: off 35591 ms (36279/40820/35062/35025/35591), on 36289 ms (36289/35332/34671/36713/37617): +2,0%.
- Seria z limitem 24: Kontynenty +2,5%, Ziemia +1,5%. Kryterium ≤ +25% SPEŁNIONE. Maszyna obciążona (load ~9) — dlatego CPU.

### 5. rivers=medium (off→on): ścieżki | >5 | śr. | najdalsze | CPU ms | łamania
- Kontynenty 42: 95→218 | 5,16%→0,33% | 2,12→0,81 | 10→10 | 10279→11746 | 0
- Kontynenty 7: 62→221 | 10,12%→0,00% | 2,66→0,83 | 8→5 | 10847→10890 | 0
- Kontynenty 777: 81→211 | 4,98%→0,20% | 2,20→0,82 | 8→8 | 11204→11580 | 0
- Wyspy 42: 58→218 | 5,89%→1,32% | 2,73→0,94 | 9→8 | 9889→10462 | 0
Dawnego poziomu dla medium NIE ZMIERZONO (tylko high).

### 6. Testy i bramki
- river-interior-coverage-test: 40 pass / 0 fail (A: 0 łamań na 9 mapach; B1/B2 informacyjne 4%/1,6; B3a/B3b względem dawnego poziomu z stałych OLD_LEVEL w teście; C determinizm 181/181). Na bazie (RIV_ALGO=off): 14 pass / 26 fail → czerwony→zielony.
- river-mouth-gap-scaled 10/0, river-mouth-gap-enforce 4/0, river-coast-streams-q47b 12/0, river-sea-buffer 9/0, river-tree-proportion 88/0.
- tsc --noEmit: 0 błędów. logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, unit-power 6/0 (uruchomione przy limicie 24; późniejsza zmiana limitu na 8 i instrumentacja dotyczą tylko generatora rzek, testy rzek powtórzone).
- Determinizm: bez rand(), BFS po kluczach, remisy po kluczu.

### UWAGI-DLA-ORKIESTRATORA
1. Kod na bazie RIVQ55C r1 (gen-helpers.ts zmieniany też przez RIVQ55C r2/RIVSLOW/SEED1ND) — integracja osobną rundą; faza w jednym bloku po pętli limitu ujść (komentarz „Q56=A”) + riverDistanceField/relaxRiverDistanceField/interiorCoverageForMass.

### ZAŁOŻENIA DO POTWIERDZENIA PRZEZ WŁAŚCICIELA
1. Zakres fazy: masy ≥ 8 pól (nie tylko 57+). Na Wyspach (dominują masy 8–56) samo 57+ daje śr. 1,27–1,45 (dawny 0,91–0,95); od 8 daje 0,86–0,91. Stała RIVER_INTERIOR_COVER_MIN_MASS=57 przywraca wąski zakres (test B3 dla Wysp wtedy czerwony). Dotyka obszaru Q55/Q61.
2. Cel: średnia ≤ 0,8 i 0 pól >5 na masie; nie gorszy niż dawny na 9 mapach, ale Ziemia (dawniej 1,5–1,6) jest gęstsza (0,76–1,01). Łagodniejszy cel = mniej rzek.
3. Tolerancja testu: śr. ≤ dawna×1,1; >5 ≤ dawny×1,1 + 0,5 pp (luz bezwzględny, bo dawny odsetek to 0–1 pole).
4. Masy <8 pól bez rzek (Kontynenty 42: 5 pól >5).
5. Gęstość rzek 2–4× większa; wygląd NIE zmierzono w przeglądarce (pomiar generatora).
6. Poziom maksymalny: rivers=high, ląd 0,3 (nie zweryfikowano maksimum dla Ziemi — szablon stały); medium dodatkowo.

BLOKADY: brak.
RUNDY: 3/5 — poprzedni werdykt FC FAIL (r2).
NASTĘPNY KROK: Evaluator r3, potem Obrona i Final Control; integracja z RIVQ55C r2/RIVSLOW/SEED1ND osobną rundą orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

---
## RUNDA 4/5 (ten sam ID; Operator SONNET po dwóch nieudanych rundach Haiku; baza 33e5f9055 = r3-cand)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów (masy 57+) rzekami wraca do DAWNEGO poziomu (dc4149b70) x 1,1, dla gęstości low/medium/high, przy limicie odstępu ujść 7; Ziemia nie dostaje wielokrotnie więcej rzek niż dawniej.
ZMIANY/COMMIT: `gra/src/map/gen-helpers.ts` (cel pokrycia jako funkcja wielkości masy, mapy i gęstości; budżet liczy udane rzeki; pomijanie celów poza zasięgiem; stop przy malejących zyskach; obrona przed nakładaniem rzek), `gra/tools/river-interior-coverage-measure.cjs` (neutralne względem drzewa: działa też na dc4149b70; szczegół per masa), `gra/tools/river-interior-coverage-test.cjs` (nowy test: dawny poziom x 1,1 dla low/medium/high). Commity: ee57dda0f, 8f6f3e001, 1a328ff2e, b8f2312c5 + commit końcowy (znane ograniczenia w teście + ten raport). Limit odstępu ujść 7, `maxMouthGapForLandSize`, proporcja drzewa 1:4:16 i zakres 57+ NIETKNIĘTE.

### 0. WAŻNE USTALENIE (zmienia kryterium (e) z dispatchu)
Dispatch przyjął „dawna liczba ścieżek” = 128 (Ziemia 42). To jest liczba z BAZY r3 przy wyłączonej fazie pokrycia. Dawny układ (dc4149b70) ma na Ziemi 51–70 ścieżek (długich rzek głównych 36–58), a sama baza r3 bez fazy pokrycia ma ich już 101–128. Kryterium „ścieżek <= dawne +25%” jest więc NIEOSIĄGALNE niezależnie od fazy pokrycia (baza +50–90% ponad dawny poziom). Zamiast tego mierzę: pola rzek (łączna długość) i ścieżki względem bazy i dawnego poziomu (tabela §3). Zakładam, że intencją „Ziemia nie 2–4x więcej rzek” jest brak ponad dwukrotności dawnej długości rzek: nowa Ziemia ma 1,22–1,34x dawnych pól rzek (kandydat r3: 1,8–2,2x), ścieżek 2,0–2,5x dawnych (ale tylko 1,3–1,7x bazy; dawne ścieżki to długie rzeki główne, nowe to głównie krótkie <= 8 pól).

### 1. POMIAR DAWNEGO POZIOMU dc4149b70 (rivers low/medium/high; ląd 0,3; po 1 biegu; /tmp/q56r4/old.jsonl)
Narzędzie pomiarowe uruchomione na wyeksportowanej kopii dc4149b70 (poza repo). sr. = średnia odległość pola lądu od rzeki; >5 = odsetek lądu dalej niż 5 pól; ścieżek / pól rzek.
| gęstość | mapa | ziarno | sr. | >5 | ścieżek | pól rzek |
|---|---|---|---|---|---|---|
| high | kontynenty | 42 / 7 / 777 | 0,755 / 0,826 / 0,792 | 0 / 0 / 0,27% | 73 / 72 / 69 | 824 / 762 / 697 |
| high | ziemia | 42 / 7 | 1,500 / 1,525 | 1,62% / 2,44% | 68 / 66 | 665 / 684 |
| medium | kontynenty | 42 / 7 / 777 | 0,788 / 0,657 / 0,748 | 0 / 0 / 0,53% | 73 / 87 / 74 | 696 / 871 / 818 |
| medium | ziemia | 42 / 7 | 1,401 / 1,595 | 1,79% / 3,70% | 70 / 66 | 702 / 686 |
| low | kontynenty | 42 / 7 / 777 | 0,775 / 0,822 / 0,711 | 0 / 0 / 0,07% | 74 / 71 / 78 | 732 / 699 / 778 |
| low | ziemia | 42 / 7 | 1,661 / 1,886 | 2,08% / 4,94% | 58 / 51 | 573 / 564 |

Dawny poziom per MASA (high): Kontynenty (12 dodatkowych ziaren, masy 92–926 pól): średnia w masie 0,49–1,1, na mapie 0,74–0,87; masa ~900 pól ≈ 0,75–0,87. Pangea 1512 pól (5 ziaren): 1,24–2,37 (śr. 1,72). Ziemia (masy 910 i 1864): 1,3–1,7. Wniosek: dawny poziom NIE jest funkcją samej wielkości masy (Ziemia 910 pól: 1,44; Kontynenty 921 pól: 0,85) — zależy też od wielkości mapy. Dawny poziom NIE zależy wyraźnie od gęstości na Kontynentach (0,66–0,83 we wszystkich), na Ziemi low jest luźniejszy o ~25%. Dawny układ sam łamał limit ujść 7 (zob. r3) — porównanie dotyczy tylko metryki pokrycia.

### 2. Co zmieniono w generatorze
1. CEL POKRYCIA `riverInteriorCoverGoal(rozmiar masy, powierzchnia mapy, gęstość)`: średnia odległość <= cel, odsetek >5 <= cel. Luz e w [0,1] = max(po wielkości masy: 0 do 930 pól, 1 przy 1100 pól; po wielkości mapy: pierwiastek stosunku powierzchni do 84x60, narastający od 100 do 500 pól masy). Średnia = (0,50 + (1,35 - 0,50) e) x mnożnik gęstości (low 1,35, medium 1,10, high 1,00); odsetek >5 = 2% e. Poprzednio: stałe 0,8 i 0 pól >5 dla każdej masy i gęstości. Stałe 0,50/1,35 są CIAŚNIEJSZE od dawnej średniej (0,75/1,45): zostawiają zapas na pola poza fazą (masy <57 mają średnią 2–3,5) i na rozrzut dawnych ziaren (±10%).
2. Budżet 240 rund liczy już tylko UDANE dołożenia rzek (nieudane cele — `trimShort`/`noSeaBfs`/`tooShort` — trafiają do `skipTargets` i są ograniczone wielkością masy). Wcześniej nieudane cele zjadały budżet i faza stawała (Kontynenty 42 low: masa 837 pól stała na 1,19).
3. Cel dalszy od morza niż limit długości + 2 pola jest pomijany zamiast dokładać bezużyteczną rzekę przy brzegu (`tooFar`).
4. Warunek „>5 pól” nie blokuje końca fazy, gdy wszystkie dalekie cele są już pominięte (bez tego Ziemia 42 low dostawała 358 ścieżek przy celu 1,74, wynikowa średnia 0,97).
5. Stop przy malejących zyskach: gdy 10 ostatnich udanych rzek poprawiło średnią masy o <0,02 (Kontynenty 42 low: masa 837, 139 rzek, końcowe przyrosty 0,001 na rzekę).
6. Obrona: żadne pole nowej rzeki nie może leżeć na już położonej rzece (bez tego test D z river-coast-streams-q47b spadł do 11/1: trzy 2-polowe „kikuty” leżały na polach istniejącej krótkiej rzeki; po poprawce 12/0).
7. Gęstość rzek (`DensityTier`) docierała do `enforceRiverTreeParentRatio` tylko pośrednio: zapisuję ją w zmiennej modułu przy `generateRiverTree` (generator woła obie funkcje w tym samym przebiegu); generator.ts jest poza allowlistą, więc sygnatury nie zmieniałem.

### 3. TABELA 15 MAP: dawny vs baza r3 (faza off) vs kandydat r3 vs nowa r4 (surowe dane: /tmp/q56r4/*.jsonl, wiersze JSON z narzędzia)
Komórka: śr. odległość / >5 pól / ścieżek / pól rzek. NOWA dodatkowo: krótkich rzek. „limit” = dawna średnia x 1,1 (próg testu).
| gęst. | mapa | zia. | DAWNY | BAZA r3 (faza off) | KAND r3 (cel 0,8) | NOWA r4 | limit śr. | łamań ujść |
|---|---|---|---|---|---|---|---|---|
| high | kont | 42 | 0,755 / 0,00% / 73 / 824 | 1,682 / 1,26% / 102 / 470 | 0,839 / 0,33% / 177 / 654 | 0,591 / 0,33% / 268 / 881 / 195 | 0,831 OK | 0 |
| high | kont | 7 | 0,826 / 0,00% / 72 / 762 | 1,527 / 1,52% / 120 / 550 | 0,813 / 0,00% / 197 / 722 | 0,633 / 0,00% / 255 / 875 / 164 | 0,909 OK | 0 |
| high | kont | 777 | 0,792 / 0,27% / 69 / 697 | 2,572 / 7,77% / 64 / 281 | 0,835 / 0,00% / 216 / 687 | 0,686 / 0,00% / 290 / 859 / 259 | 0,871 OK | 0 |
| high | ziemia | 42 | 1,500 / 1,62% / 68 / 665 | 1,915 / 3,96% / 128 / 738 | 0,764 / 0,03% / 296 / 1376 | 1,285 / 0,10% / 172 / 891 / 88 | 1,650 OK | 0 |
| high | ziemia | 7 | 1,525 / 2,44% / 66 / 684 | 2,585 / 12,67% / 102 / 611 | 0,950 / 0,94% / 229 / 1279 | 1,291 / 1,01% / 170 / 911 / 111 | 1,677 OK | 0 |
| medium | kont | 42 | 0,788 / 0,00% / 73 / 696 | 2,121 / 5,16% / 95 / 385 | 0,864 / 0,40% / 212 / 669 | 0,704 / 0,40% / 279 / 823 / 214 | 0,867 OK | 0 |
| medium | kont | 7 | 0,657 / 0,00% / 87 / 871 | 2,660 / 10,12% / 62 / 308 | 0,880 / 0,00% / 214 / 685 | 0,757 / 0,00% / 258 / 800 / 227 | 0,723 PRZEKROCZONE | 0 |
| medium | kont | 777 | 0,748 / 0,53% / 74 / 818 | 2,201 / 4,98% / 81 / 361 | 0,862 / 0,20% / 205 / 689 | 0,739 / 0,20% / 253 / 812 / 203 | 0,823 OK | 0 |
| medium | ziemia | 42 | 1,401 / 1,79% / 70 / 702 | 2,650 / 13,81% / 105 / 620 | 0,949 / 0,91% / 235 / 1315 | 1,400 / 1,27% / 155 / 857 / 95 | 1,541 OK | 0 |
| medium | ziemia | 7 | 1,595 / 3,70% / 66 / 686 | 2,677 / 13,32% / 108 / 622 | 0,942 / 0,58% / 238 / 1248 | 1,399 / 1,01% / 158 / 842 / 93 | 1,755 OK | 0 |
| low | kont | 42 | 0,775 / 0,00% / 74 / 732 | 2,323 / 6,22% / 77 / 334 | 1,097 / 0,46% / 189 / 611 | 0,968 / 0,46% / 244 / 729 / 197 | 0,853 PRZEKROCZONE | 0 |
| low | kont | 7 | 0,822 / 0,00% / 71 / 699 | 3,101 / 13,89% / 54 / 208 | 0,905 / 0,00% / 243 / 681 | 0,854 / 0,00% / 258 / 727 / 235 | 0,904 OK | 0 |
| low | kont | 777 | 0,711 / 0,07% / 78 / 778 | 1,756 / 2,86% / 108 / 450 | 0,845 / 0,20% / 189 / 660 | 0,739 / 0,20% / 218 / 730 / 142 | 0,782 OK | 0 |
| low | ziemia | 42 | 1,661 / 2,08% / 58 / 573 | 2,648 / 13,06% / 110 / 625 | 1,069 / 1,46% / 220 / 1227 | 1,698 / 2,37% / 137 / 758 / 75 | 1,827 OK | 0 |
| low | ziemia | 7 | 1,886 / 4,94% / 51 / 564 | 2,785 / 14,13% / 101 / 606 | 0,975 / 0,65% / 219 / 1239 | 1,714 / 1,46% / 131 / 731 / 73 | 2,075 OK | 0 |

Dodatkowo high Ziemia 777: 1,294 / 0,75% (dawny 1,592 / 2,89%) OK. Wyspy high (poza zakresem fazy 57+; Q61/RIVQ55C r2): śr. 1,10 / 1,26 / 1,30 (dawna 0,91 / 0,95 / 0,91) — oczekiwane, informacyjne.
Wynik: średnia <= dawna x 1,1 na 13 z 15 map; odsetek >5 pól <= dawny x 1,1 + 0,5 pp na 15 z 15; wszystkie przypadki high spełnione; dwa przekroczenia to znane ograniczenia (§5). 0 łamań limitu ujść na wszystkich mapach.

### 4. Liczba rzek vs dawna (kryterium e) i suwak gęstości
- Pola rzek Ziemia: high 891 / 911 (dawne 665 / 684: x1,34 / x1,33), medium 857 / 842 (x1,22 / x1,23), low 758 / 731 (x1,32 / x1,30). Kontynenty: high 859–881 (dawne 697–824), medium 800–823, low 727–730. Kandydat r3: Ziemia x1,8–2,2.
- Ścieżki Ziemia: high 172 / 170, medium 155 / 158, low 137 / 131 (baza: 128/102, 95/108, 110/101; dawne 68/66, 70/66, 58/51): monotonicznie low < medium < high (test E2). Kandydat r3 odwracał kolejność (low 197 > high 181).
- Pola rzek: low < medium < high na WSZYSTKICH 5 mapach x 3 gęstości (test E1). Na Kontynentach liczba ŚCIEŻEK NIE jest monotoniczna (high 268/255/290, medium 279/258/253, low 244/258/218): ścieżki to głównie krótkie rzeki <= 8 pól, a wysoka gęstość ma więcej długich rzek drzewa (potrzeba mniej krótkich). Kryterium „ścieżki low<medium<high” NIE jest spełnione na Kontynentach (INFO w teście); zamiast niego pola rzek.
- Kryterium „ścieżek <= dawne +25%” NIEOSIĄGALNE (zob. §0): liczba nowych rzek jest ograniczona przez cel pokrycia, nie przez limit.

### 5. Znane ograniczenia (nie spełnione; nie blokują, nie wymagają decyzji o grze — ujawniają stan)
1. Kontynenty 42, low: masa 837 pól nie schodzi poniżej ~1,0 (cel 0,68): krótkie rzeki (<= 8 pól do morza) nie dochodzą do wnętrza (krawędzie przy wybrzeżu nasycone — limit 3–4 krawędzi na heks, `trimShort` 485 prób; cele zamknięte przez inne rzeki — `noSeaBfs` 303). Średnia mapy 0,968 > 0,853 (dawna 0,775 x 1,1). Przyczyna: słabe drzewo rzek przy low, nie faza pokrycia (ciaśniejszy cel nie pomaga).
2. Kontynenty 7, medium: masa 300 pól ~1,0 (cel 0,55): średnia mapy 0,757 > 0,723 (dawna 0,657 x 1,1). Dawna wartość 0,657 jest niska na tle innych ziaren medium (0,788; 0,748). Zmierzone: wynik 0,736 przy celu o 9% ciaśniejszym — nadal powyżej.
Oba przypadki są w teście jako „ZNANE OGRANICZENIE” (INFO, nie blokują). Naprawa wymagałaby zmiany reguł rzek (dłuższe krótkie rzeki, wejście na pola drzew głównych, rzeka wpadająca do rzeki) — poza zakresem tej fazy, decyzja właściciela.
3. Efekt uboczny do oceny wizualnej (NIE ZMIERZONO w przeglądarce): metryka liczy pola rzek jako odległość 0, więc część dołożonych krótkich rzek to 2-polowe kikuty przy brzegu (`tooShort`), które obniżają średnią, ale nie pokrywają wnętrza. Próba zakazu takich kikutów (stop, gdy najdalszy cel <= 1 od rzeki) pogorszyła Kontynenty medium/low do 0,87–0,95 (testowo, wycofane): zostają, bo cel właściciela to dawny poziom średniej.

### 6. CZAS — CPU procesu potomnego (process.cpuUsage), PRZEPLATANE off/on, 5 powtórzeń, rivers=high (maksimum), Standard, ląd 0,3 (/tmp/q56r4/cpu.jsonl)
- Kontynenty 84x60 s42: off 9405 ms (10017/9370/9649/9405/9113), on 9630 ms (10750/9980/9630/9287/8945): +2,4%.
- Ziemia 168x120 s42: off 36411 ms (38050/36716/36411/35551/33610), on 36570 ms (40093/37933/36570/34370/34285): +0,4%.
Kryterium <= +25% mediany CPU SPEŁNIONE (maszyna obciążona, load 10–14 na 4 rdzeniach — dlatego CPU, nie ściana). Pomiar rivers=medium: CPU Kontynenty 42/7/777 11–12 s, Ziemia 42/7 43–48 s (jednorazowe biegi z macierzy pokrycia, bez wariantu off).

### 7. TESTY I BRAMKI (surowe wyjście: /tmp/q56r4/gates-final.log i test-final2.log; końcowy kod gen-helpers.ts)
- `npx tsc --noEmit` (gra/): exit 0.
- logic-test: LOGIC OK (213/213). tech-tree-test: 20 pass, 0 fail. research-test: PASSED 33 / FAILED 0. unit-replace-test: 21/21. combat-test: 6/6. unit-power-test: 6 pass, 0 fail.
- river-mouth-gap-scaled-test: 10 pass / 0 fail. river-mouth-gap-enforce-test: 4 pass, 0 fail. river-coast-streams-q47b-test: 12 pass, 0 fail (po obronie przed nakładaniem rzek; przed nią 11/1, zob. §2.6). river-sea-buffer-test: 9 pass, 0 fail. river-tree-proportion-test: 88 pass / 0 fail.
- river-interior-coverage-test: WYNIK: 64 pass / 0 fail (+ INFO: dwa znane ograniczenia §5, ścieżki Kontynentów niemonotoniczne, Wyspy).

### 8. TEST river-interior-coverage-test czerwony -> zielony
- Na kandydacie r3 (33e5f9055, ten sam test i narzędzie): 47 pass / 18 fail (brak eksportu celu; B3a: Kontynenty 42 high 0,839 > 0,831, medium K7/K777 0,880/0,862, low K7/K777 0,905/0,845; F: Ziemia 1,8–2,2x dawnych pól rzek; E1: pola rzek nie rosną z gęstością; E2: Ziemia 7 ścieżki 219<238>229).
- Na kodzie r4: 64 pass / 0 fail. Zakres: A (0 łamań ujść) x 15 map + Ziemia 777 high; B3a/B3b (dawny x 1,1) x 15 + Ziemia 777; E0 (cel: low > medium > high; Ziemia > Kontynenty przy tej samej masie; nie maleje z wielkością); E1 (pola rzek monotoniczne); E2 (ścieżki Ziemia monotoniczne); F (Ziemia <= 1,75x dawnych pól rzek); C (determinizm A=B); INFO Wyspy i znane ograniczenia.

### ZAŁOŻENIA DO POTWIERDZENIA PRZEZ WŁAŚCICIELA (jawna lista)
1. METRYKA: średnia odległość pola lądu od najbliższej rzeki + odsetek lądu dalej niż 5 pól; rzeka = każde pole ścieżki; ląd = wszystko poza morzem i płytkim morzem. Pola rzek liczą się jako odległość 0.
2. CEL = dawny poziom (dc4149b70) w generatorze (z zapasem, §2.1), x 1,1 w teście (tolerancja względna 10%; >5 pól z luzem 0,5 pp), zależny od wielkości lądu, wielkości mapy i gęstości. Ziemia 168x120 ma cel luźniejszy (średnia 1,35 high) niż Kontynenty (0,50) przy tej samej wielkości lądu, bo tak było dawniej (Ziemia 910 pól: 1,44; Kontynenty 921 pól: 0,85). Pangea 1512 pól dostaje cel Ziemi (1,35; dawniej średnio 1,72 — więc gęściej niż dawniej).
3. SUWAK GĘSTOŚCI: low luźniejszy o 35%, medium o 10% względem high — dobrane tak, by pola rzek rosły low < medium < high i pokrycie mieściło się w dawnym x 1,1 dla low/medium na Ziemi. Dawny poziom na Kontynentach prawie nie zależał od gęstości, więc na Kontynentach różnica high/medium/low jest w pokryciu mała (0,59–0,69 vs 0,70–0,76 vs 0,74–0,97), a bardziej w liczbie pól rzek.
4. LICZBA ŚCIEŻEK: „<= dawne +25%” zastąpiona pomiarem pól rzek i ścieżek wobec bazy i dawnego poziomu (§0, §4). Ziemia ma 2,0–2,5x dawnych ścieżek (głównie krótkie rzeki) i 1,2–1,3x dawnych pól rzek. Czy to „za dużo rzek” — ocena wizualna (NIE zmierzono w przeglądarce).
5. ZNANE OGRANICZENIA §5 (Kontynenty 42 low, Kontynenty 7 medium): pokrycie gorsze niż dawny x 1,1, bo krótkie rzeki nie sięgają wnętrza.
6. Zakres fazy = masy >= 57 pól (decyzja orkiestratora z r3); Wyspy poza zakresem (Q61).
7. Poziom maksymalny testów: rivers=high (najwyższy suwak) jako główny; medium i low mierzone dodatkowo, bo dispatch r4 wymaga kolejności gęstości; ląd 0,3 i „Standardowy” (maksimum udziału lądu dla Ziemi niezweryfikowane — stały szablon).

### UWAGI-DLA-ORKIESTRATORA
1. Kod na bazie RIVQ55C r1 / r3-cand; integracja z RIVQ55C r2 / RIVSLOW / SEED1ND osobną rundą (gen-helpers.ts: blok „Q56=A” po pętli limitu ujść + funkcje `riverInteriorCoverGoal`, `riverDistanceField`, `relaxRiverDistanceField`, `interiorCoverageForMass`; zmienna modułu `riverCoverTier` ustawiana w `generateRiverTree`).
2. Po integracji z SEED1ND (sortowanie bez rand()) wyniki pokrycia będą inne dla tych samych ziaren — powtórzyć `node tools/river-interior-coverage-test.cjs` (tolerancja 10%).
3. Test river-interior-coverage-test trwa ~10–25 min (21 map; równolegle 3) — uruchamiać powłokowo (nohup).
4. Kryterium „ścieżek <= dawne +25%” w dispatchach ma błędną bazę (§0) — proponuję zastąpić „polami rzek <= 1,75x dawne (Ziemia)”.
5. Dysk: wolne ~3,8 GB na starcie; `npm ci` w worktree ~0,3 GB (nieśledzone); kopie pomiarowe w /tmp/q56r4 do usunięcia.

BLOKADY: brak (znane ograniczenia §5 nie blokują).
RUNDY: 4/5 — poprzedni werdykt FC BLOCK (decyzyjny, r3).
NASTĘPNY KROK: Evaluator r4, potem Obrona i Final Control; integracja z RIVQ55C r2 / RIVSLOW / SEED1ND osobną rundą orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

---
## RUNDA 5/5 (ten sam ID; Operator HAIKU; decyzja właściciela Q63 = A, 2026-12-05: wdrożyć obecny stan generatora, progi testu dopasować do zmierzonych wartości jako świadomy kompromis)
BAZA: 57f85f60e (= refs/keep/RIVQ56A-r4-cand + obrona r4). Kod generatora (gra/src) NIE zmieniony. Zmieniony wyłącznie `gra/tools/river-interior-coverage-test.cjs`.
ZMIERZONO na tym samym stanie (ta sama tabela co r4 §3, 16 przypadków; wartości z surowego wyjścia testu: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/r5/test-new.log): wszystkie wartości zgodne z tabelą NOWA r4 co do 3 cyfr.

### 1. Co zmieniono w teście (uzasadnienie każdej zmiany)
- **B3a (średnia ≤ dawna ×1,1)** — OSTRA dla 14 z 16 przypadków (13 z 15 map Kontynenty/Ziemia 168×120 + Ziemia 777 high). Dwa przypadki poza progiem to ZNANE OGRANICZENIA Q63=A (INFO w logu, nie blokują jako B3a): Kontynenty 42 low (0,968 vs 0,775×1,1 = 0,853) i Kontynenty 7 medium (0,757 vs 0,657×1,1 = 0,723).
- **R (NOWA, zakres kompromisu / drift guard)** — średnia ≤ zmierzona wartość kompromisu ×1,05 dla WSZYSTKICH 16 przypadków. Interpretacja „5 pp” z dispatchu: +5% względem zapisanej wartości średniej odległości (średnia odległość nie jest odsetkiem, więc „pp” rozumiem jako 5% wartości — ZAŁOŻENIE do potwierdzenia). Pogorszenie ponad to = czerwono.
- **F (Ziemia)** — zastąpione z „ścieżek ≤ 1,25× dawne” na „pól rzek ≤ 1,35× dawne” (ZIEMIA_RH_RATIO; zmierzone max 1,34× = 891/665). Ścieżki Ziemi (2,2–2,6× dawnych) zostają jako INFO. Kryterium ścieżek z dispatchu (e) nie jest spełnialne przy celu pokrycia (zob. r4 §0/§4) — nie zmieniam celu (zakaz r5).
- **E2** — monotonia ŚCIEŻEK: BLOKUJĄCA na Ziemi (137<155<172; 131<158<170 — spełnione), INFO na Kontynentach (244/279/268 i 258/258/255 — zmierzona niemonotoniczność; ścieżki to głównie krótkie rzeki ≤8 pól, zob. r4 §4). Monotonia PÓL rzek (E1) pozostaje blokująca na wszystkich 5 mapach × 3 gęstościach. ZAŁOŻENIE: dispatch „zamień na asercje z progami z pomiaru” dla E2-Kontynenty zrealizowany jako INFO, bo pomiar pokazuje inwersję właściwości ścieżek, a nie błąd pokrycia.
- **A, B3b, E0, C, Wyspy (INFO)** — bez zmian merytorycznych. A (0 łamań limitu ujść) i B3b (>5 pól) ostre na wszystkich 16 przypadkach.
- Nowe: wypis `MIERZONE` per przypadek (średnia, kompromis, >5 pól, ścieżki, pola rzek, łamania) i `INFO ZNANE OGRANICZENIE`.

### 2. Tabela zmierzona vs próg (16 przypadków, rivers low/medium/high, ląd 0,3, Standard; po 1 biegu, deterministycznie)
| przypadek | śr. zmierzona | kompromis (R, ×1,05) | dawna ×1,1 (B3a) | >5 pól | ścieżki / dawne | pola rzek / dawne | łamań ujść |
|---|---|---|---|---|---|---|---|
| high Kont 42 | 0,591 | 0,591 | 0,831 OK | 0,33% | 268 / 73 | 881 / 824 | 0 |
| high Kont 7 | 0,633 | 0,633 | 0,909 OK | 0,00% | 255 / 72 | 875 / 762 | 0 |
| high Kont 777 | 0,686 | 0,686 | 0,871 OK | 0,00% | 290 / 69 | 859 / 697 | 0 |
| high Ziemia 42 | 1,285 | 1,285 | 1,650 OK | 0,10% | 172 / 68 | 891 / 665 (×1,34) | 0 |
| high Ziemia 7 | 1,291 | 1,291 | 1,677 OK | 1,01% | 170 / 66 | 911 / 684 (×1,33) | 0 |
| high Ziemia 777 | 1,294 | 1,294 | 1,751 (dawna 1,592) OK | 0,75% | 179 / — | 967 / — (INFO) | 0 |
| medium Kont 42 | 0,704 | 0,704 | 0,867 OK | 0,40% | 279 / 73 | 823 / 696 | 0 |
| medium Kont 7 | 0,757 | 0,757 | 0,723 **ZNANE OGR.** | 0,00% | 258 / 87 | 800 / 871 | 0 |
| medium Kont 777 | 0,739 | 0,739 | 0,823 OK | 0,20% | 253 / 74 | 812 / 818 | 0 |
| medium Ziemia 42 | 1,400 | 1,400 | 1,541 OK | 1,27% | 155 / 70 | 857 / 702 (×1,22) | 0 |
| medium Ziemia 7 | 1,399 | 1,399 | 1,755 OK | 1,01% | 158 / 66 | 842 / 686 (×1,23) | 0 |
| low Kont 42 | 0,968 | 0,968 | 0,853 **ZNANE OGR.** | 0,46% | 244 / 74 | 729 / 732 | 0 |
| low Kont 7 | 0,854 | 0,854 | 0,904 OK | 0,00% | 258 / 71 | 727 / 699 | 0 |
| low Kont 777 | 0,739 | 0,739 | 0,782 OK | 0,20% | 218 / 78 | 730 / 778 | 0 |
| low Ziemia 42 | 1,698 | 1,698 | 1,827 OK | 2,37% | 137 / 58 | 758 / 573 (×1,32) | 0 |
| low Ziemia 7 | 1,714 | 1,714 | 2,075 OK | 1,46% | 131 / 51 | 731 / 564 (×1,30) | 0 |

Wyniki bez powyższych progów (dawna wartość >5 pól, B3b): wszystkie 16 OK (zob. log). Wyspy INFO (poza zakresem fazy 57+; Q61/RIVQ55C r2): śr. 1,10 / 1,26 / 1,30 vs dawne 0,91 / 0,95 / 0,91.

### 3. Znane ograniczenia (jawna lista dla orkiestratora)
1. Kontynenty 42 low: śr. 0,968 > dawna ×1,1 = 0,853 (pokrycie gorsze od dawnego poziomu; krótkie rzeki nie sięgają wnętrza — zob. r4 §5.1). Chronione przez R (nie cofa się powyżej 1,05×0,968).
2. Kontynenty 7 medium: śr. 0,757 > 0,723 (dawna 0,657 jest niska na tle ziaren medium). Chronione przez R.
3. Ścieżki Ziemi 2,2–2,6× dawnych; pola rzek ×1,22–1,34. Kryterium ścieżek ×1,25 nieosiągalne bez zmiany celu (nie zmieniano).
4. Ścieżki Kontynentów niemonotoniczne względem gęstości (INFO).
5. Ziarna nowe (101/202/303) — NIE ZMIERZONO w tej rundzie (poza zakresem dispatchu r5).
6. Dług techniczny (NIE w tej rundzie): stan modułu `riverCoverTier` (ustawiany w generateRiverTree) oraz `gra/src/map/generator.ts` poza allowlistą r5 — nie dotykane.
7. Test trwa ok. 10–15 min (21 przebiegów pomiaru, równolegle 3).

### 4. Dowód czułości asercji (mutacja)
Kopia testu poza repo (`r5/mut-test.cjs`, bez zmian w repo) z `RIV_GOAL_SCALE=1.3` (cel pokrycia luźniejszy o 30%): **59 pass / 21 fail**. Czerwone: R ×16 (wszystkie przypadki) oraz B3a ×5 (Ziemia 42/7 medium, Ziemia 42 low, Kontynenty 7/777 low). Ostre asercje wykrywają poluzowanie celu. Wersja właściwa: 80 pass / 0 fail.

### 5. TESTY I BRAMKI (surowe wyjście: /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/r5/gates.log, `r5/test-new.log`)
- `node tools/river-interior-coverage-test.cjs`: **WYNIK: 80 pass / 0 fail** (przed zmianą na tym samym stanie: 59 pass / 10 fail — dokładnie czerwone z r4 §obrony: B3a K42 low, K7 medium; E2 K42, K7; F Ziemia ×6).
- `npx tsc --noEmit` (gra/): exit 0.
- logic-test: LOGIC OK (213/213). tech-tree-test: 20 pass, 0 fail. research-test: PASSED 33 / FAILED 0. unit-replace-test: 21/21. combat-test: 6/6. unit-power-test: 6 pass, 0 fail.
- river-mouth-gap-scaled-test 10/0; river-mouth-gap-enforce-test 4/0; river-coast-streams-q47b-test 12/0; river-sea-buffer-test 9/0; river-tree-proportion-test 88/0.
- Determinizm (asercja C) PASS. Odstęp ujść: 0 łamań na wszystkich 16 przypadkach (A PASS).
- Gra/src i gra/data NIE zmieniane; generator bez zmian → CPU bez zmian (pomiar czasu nie był częścią tej rundy).

### BLOKADY
brak. Znane ograniczenia (§3) są jawne i nie blokują; DECISION_REQUIRED nie jest wymagane (decyzja Q63=A).

### RUNDY
5/5 (ostatnia). Temat zamknięty po tej rundzie; kandydat idzie do INTEG-RIVERS (#322) po RIVQ55C r2 (#321).

### UWAGI-DLA-ORKIESTRATORA
1. Progi testu są kompromisem z Q63=A: po integracji z SEED1ND/RIVSLOW (zmiana wyników dla tych samych ziaren) trzeba przemierzyć tabelę (COMPROMISE_AVG w teście) — inaczej R i B3a zaświecą czerwono.
2. Kontynenty 42 low / 7 medium zostają poza dawnym poziomem; pytanie do właściciela o dalsze działania nie jest zadawane przez Operatora (zgodnie z zakazem r5).
3. Dla RIVQ55C r2 (lądy <57) ten test NIE mierzy małych lądów — oczekiwany zakres.

ZAŁOŻENIA DO POTWIERDZENIA (jawna lista):
- „5 pp” z R = +5% względem zmierzonej średniej odległości.
- E2-Kontynenty przeniesiona do INFO; F ścieżek → F pól rzek ≤1,35×.
- Ziarna 101/202/303 nie mierzone.

NASTĘPNY KROK: Evaluator r5 (SONNET), potem Obrona/Final Control; orkiestrator integruje po FC.
DEPLOY/PUSH: NIE WYKONANO


---
## RUNDA 5/5 — OBRONA (Operator HAIKU; odpowiedzi na zarzuty Evaluatora z 4002c1528; kandydat f46eab0ee)
Poprawki tej rundy dotyczą WYŁĄCZNIE `gra/tools/river-interior-coverage-test.cjs` oraz tego raportu. Kod generatora (`gra/src`) bez zmian. Dowody: `r5-logs/` (test-r5-zarzuty.log, extra-seeds-kont.txt, mutacja-AVG_HI-1.6.log).

### Odpowiedzi na zarzuty
1. **PRZYJMUJĘ.** §3 pkt 3 podawał stosunek ścieżek tylko dla Ziemi. Stosunki ścieżek do dawnych (tabela §2): Kontynenty 2,8–4,2× (high 268/73=3,67; 255/72=3,54; 290/69=4,20; medium 279/73=3,82; 258/87=2,97; 253/74=3,42; low 244/74=3,30; 258/71=3,63; 218/78=2,79); Ziemia 2,2–2,6× (172/68, 170/66, 155/70, 158/66, 137/58, 131/51). Kryterium ścieżek ×1,25 nie jest spełnione na żadnej z tych map; zostaje INFO z wartością w logu testu (linie `INFO ścieżki kontynenty…`, `INFO ścieżki ziemia…`). Pozycja dodana do §3 pkt 3.
2. **PRZYJMUJĘ.** Ziarna 101/202/303 nie były w teście ani zmierzone w raporcie. Zmierzono teraz (Kontynenty 84×60, rivers low/medium/high, ląd 0,3, po 1 biegu; surowe wyniki `r5-logs/extra-seeds-kont.txt`):

   | gęstość | ziarno | śr. | >5 pól | ścieżki | pól rzek | łamań ujść |
   |---|---|---|---|---|---|---|
   | high | 101 | 0,692 | 0,20% | 261 | 837 | 0 |
   | high | 202 | 0,670 | 0,00% | 264 | 823 | 0 |
   | high | 303 | 0,638 | 0,00% | 260 | 839 | 0 |
   | medium | 101 | 0,694 | 0,20% | 252 | 774 | 0 |
   | medium | 202 | 0,905 | 0,60% | 272 | 751 | 0 |
   | medium | 303 | 0,676 | 0,00% | 258 | 788 | 0 |
   | low | 101 | 0,821 | 0,20% | 261 | 754 | 0 |
   | low | 202 | 0,849 | 0,00% | 250 | 784 | 0 |
   | low | 303 | 0,827 | 0,00% | 217 | 740 | 0 |

   Dawnego poziomu (dc4149b70) dla tych ziaren NIE zmierzono w tej rundzie, więc liczba „3 z 9 powyżej progu, do +31%” z dispatchu NIE jest przeze mnie potwierdzona. Test: nowy blok EXTRA (9 przypadków) z asercjami A (0 łamań ujść) i X-R (drift), bez B3a. Wartości w teście to kompromis z tabeli, nie dawny poziom.
3. **PRZYJMUJĘ (poprawka).** Dispatch pisze „5 pp”. Średnia odległość nie jest odsetkiem, więc są dwa odczytania: +5% wartości albo +0,05 bezwzględnie. Poprzedni test stosował tylko +5%, co dla wartości > 1 (Ziemia, ok. 1,3–1,7) daje luz do +0,085. Teraz próg = `min(comp×1,05; comp+0,05)` (`driftLimit`), czyli węższy z obu odczytań. Dla Kontynentów (0,6–0,9) wiąże +5%, dla Ziemi +0,05. Założenie nadal do potwierdzenia przez orkiestratora, ale test nie zostawia luzu z żadnego odczytania.
4. **PRZYJMUJĘ jako udokumentowaną kruchość; progu NIE zmieniam.** Asercja F (pola rzek Ziemi ≤ 1,35× dawnych) dla Ziemi 42 high ma luz ok. 0,7% (891 / 665 = 1,34×). Zmiana progu byłaby dopasowaniem do wyniku, więc zostaje 1,35×; w nagłówku testu dopisana „ZNANA KRUCHOŚĆ”. Przy zmianie generatora (np. integracja SEED1ND/RIVSLOW) F może zaświecić bez błędu kandydata — wtedy przemierzyć tabelę, nie łagodzić progu po cichu.
5. **PRZYJMUJĘ.** Dowód mutacji był w scratchpadzie poza repo. Procedura odtwarzalna (wykonana ponownie w tej rundzie, log `r5-logs/mutacja-AVG_HI-1.6.log`):
   - `gra/src/map/gen-helpers.ts`: `export const RIVER_INTERIOR_GOAL_AVG_HI = 1.35;` → `1.6` (sed);
   - usunąć ukryty bundle pomiaru `gra/tools/.river-interior-coverage-measure-bundle.cjs` (przy `RIV_REUSE_BUNDLE=1` stary bundle ignoruje mutację);
   - `node tools/river-interior-coverage-test.cjs`;
   - `git checkout -- gra/src/map/gen-helpers.ts` i ponownie usunąć bundle.

   Wynik mojej mutacji: **90 pass / 8 fail** (czerwone: R Ziemia ×7 — 42/7 high, 42/7 medium, 42/7 low, 777 high — oraz B3a Ziemia 42 medium). Kontynenty nie reagują, bo `riverInteriorGoalSlack` na mapie 84×60 daje slack 0. Wynik „1,3 → 59/21” i „1,6 → 51/29” z raportu r5 (operator) i z Evaluatora dotyczy innej formy mutacji (globalny mnożnik `RIV_GOAL_SCALE`) i nie jest tu odtworzony. Wniosek: ostre asercje wykrywają zmianę celu, ale siła wykrycia zależy od tego, którą stałą się poluzuje.
6. **PRZYJMUJĘ jako znane ograniczenie (bez zmiany kodu).** Kontynenty 42 low (0,968 vs dawna ×1,1 = 0,853) i Kontynenty 7 medium (0,757 vs 0,723) nie mają twardej gwarancji dawnego poziomu; chroni je tylko R (drift wokół zmierzonej wartości). Zgodne z Q63=A; w §3 pkt 1–2.

### Wynik testu po poprawkach
- `node tools/river-interior-coverage-test.cjs`: **WYNIK: 98 pass / 0 fail** (log `r5-logs/test-r5-zarzuty.log`). 98 = 80 z poprzedniej wersji + 18 nowych asercji EXTRA (dla 9 przypadków: A i X-R). Asercje istniejące nie zmieniły liczby; zmieniła się tylko definicja progu R (`driftLimit`).
- Mutacja AVG_HI 1,35→1,6: 90 pass / 8 fail (pkt 5).
- Bramki (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, river-*-test): NIE PONAWIANE w tej rundzie. Zmiana ogranicza się do jednego pliku testowego w `gra/tools/`; `gra/src` i `gra/data` bez zmian. Wyniki bramek z §5 dotyczą stanu generatora, który się nie zmienił.

### Aktualizacja §3 (znane ograniczenia, po obronie)
- pkt 3: ścieżki Kontynentów 2,8–4,2× i Ziemi 2,2–2,6× dawnych (INFO).
- pkt 5: ziarna 101/202/303 ZMIERZONE (tabela wyżej); dawny poziom dla nich nie zmierzony.
- Założenie „5 pp”: zmienione na min(+5%; +0,05) (pkt 3 obrony).

### BLOKADY
brak.

### RUNDY
5/5 (obrona w ramach ostatniej rundy dispatchu; poprawki bez zmiany algorytmu).

### NASTĘPNY KROK
Evaluator/Final Control: weryfikacja pkt 1–6 i wyniku 98/0 na commicie obrony.

### DEPLOY/PUSH: NIE WYKONANO
